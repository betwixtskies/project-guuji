
const DETAIL_INFO_LABELS = {
    codec: "Codec", codec_profile: "Codec profile", encoding: "Encoding", bitrate: "Bitrate (kbps)", bitrate_dynamic: "Bitrate, dynamic (kbps)",
    samplerate: "Sample rate (Hz)", channels: "Channels", bitspersample: "Bit depth", tagtype: "Tag type(s)", flags: "Flags",
    referenced_file: "Referenced file", cue_embedded: "Embedded cue sheet", extrainfo: "Extra info"
};
const DETAIL_INFO_ORDER = ["codec", "codec_profile", "encoding", "bitrate", "bitrate_dynamic", "samplerate", "channels", "bitspersample", "tagtype", "flags", "referenced_file", "cue_embedded"];
const DETAIL_RG_ORDER = ["replaygain_track_gain", "replaygain_track_peak", "replaygain_album_gain", "replaygain_album_peak"];
const DETAIL_SECTIONS = {
    all:       ["Technical", "ReplayGain", "Tags", "File", "Lyrics"],
    tags:      ["Tags"],
    technical: ["Technical", "ReplayGain"],
    file:      ["File", "Lyrics"]
};
function detailClock(s) {
    s = Math.max(0, Math.round(Number(s) || 0));
    let h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60;
    return (h ? h + ":" + (m < 10 ? "0" : "") + m : String(m)) + ":" + (x < 10 ? "0" : "") + x;
}
function detailSize(b) {
    b = Number(b) || 0;
    let u = ["B", "KB", "MB", "GB"], i = 0, v = b;
    while (v >= 1024 && i < 3) { v /= 1024; i++; }
    return (i ? v.toFixed(2) + " " + u[i] + "  (" : "") + String(b).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + " bytes" + (i ? ")" : "");
}

class DetailsPanel {
    constructor() {
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
        this.pills = [];
        this.dataKey = ""; this.data = null; this.copyText = "";
        this.lineKey = ""; this.lines = [];
        this.copyNote = 0;
    }
    invalidate() { this.dataKey = ""; this.lineKey = ""; this.repaint(); }
    repaint() { if (LayoutMgr.isVisible("details")) { let b = LayoutMgr.box("details"); Paint.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); } }
    tick() { if (fb.IsPlaying && LayoutMgr.isVisible("details") && !AppState.terminalOpen) this.repaint(); }
    source() {
        let h = null, playing = false;
        try { if (fb.IsPlaying) { h = fb.GetNowPlaying(); playing = !!h; } } catch (e) { ErrLog.note("DetailsPanel.source:7982", e); }
        if (!h) { try { h = fb.GetFocusItem(); } catch (e) { ErrLog.note("DetailsPanel.source:7983", e); } }
        return { h: h, playing: playing };
    }
    collect(h, playing) {
        let tf = expr => { try { return String(fb.TitleFormat(expr).EvalWithMetadb(h) || "").trim(); } catch (e) { ErrLog.note("DetailsPanel.tf:7987", e); return ""; } };
        let tech = { title: "Technical", rows: [] }, rg = { title: "ReplayGain", rows: [] }, tags = { title: "Tags", rows: [] };
        let file = { title: "File", rows: [] }, lyr = { title: "Lyrics", rows: [] };
        let info = {}, infoKeys = [], fi = null;
        try { fi = h.GetFileInfo(); } catch (e) { ErrLog.note("DetailsPanel.collect:7991", e); }
        if (fi) {
            for (let i = 0; i < fi.InfoCount; i++) {
                try { let k = String(fi.InfoName(i)).toLowerCase(); info[k] = String(fi.InfoValue(i)); infoKeys.push(k); } catch (e) { ErrLog.note("DetailsPanel.collect:7994", e); }
            }
            for (let i = 0; i < fi.MetaCount; i++) {
                try {
                    let k = String(fi.MetaName(i)), cnt = fi.MetaValueCount(i), vals = [];
                    for (let j = 0; j < cnt; j++) vals.push(String(fi.MetaValue(i, j)));
                    tags.rows.push([k, vals.join("  ;  ")]);
                } catch (e) { ErrLog.note("DetailsPanel.collect:8001", e); }
            }
        }
        if (!tags.rows.length) tags.rows.push(["", "no tags in this file"]);

        let len = 0, size = 0, sub = 0, path = "", raw = "";
        try { len = h.Length; } catch (e) { ErrLog.note("DetailsPanel.collect:8007", e); }
        try { size = h.FileSize; } catch (e) { ErrLog.note("DetailsPanel.collect:8008", e); }
        try { sub = h.SubSong; } catch (e) { ErrLog.note("DetailsPanel.collect:8009", e); }
        try { path = String(h.Path || ""); raw = String(h.RawPath || ""); } catch (e) { ErrLog.note("DetailsPanel.collect:8010", e); }
        tech.rows.push(["Duration", len > 0 ? detailClock(len) + "  (" + len.toFixed(3) + " s)" : "unknown"]);
        DETAIL_INFO_ORDER.forEach(k => { if (info[k] !== undefined) tech.rows.push([DETAIL_INFO_LABELS[k] || k, info[k]]); });
        infoKeys.forEach(k => {
            if (DETAIL_INFO_ORDER.indexOf(k) >= 0) return;
            if (/^replaygain_/.test(k)) return;
            tech.rows.push([DETAIL_INFO_LABELS[k] || k, info[k]]);
        });
        if (sub) tech.rows.push(["Sub-song", String(sub)]);

        let rgKeys = DETAIL_RG_ORDER.filter(k => info[k] !== undefined).concat(infoKeys.filter(k => /^replaygain_/.test(k) && DETAIL_RG_ORDER.indexOf(k) < 0));
        rgKeys.forEach(k => rg.rows.push([k.replace(/^replaygain_/, "").replace(/_/g, " "), info[k]]));
        if (!rg.rows.length) {
            let tg = tf("[%replaygain_track_gain%]"), ag = tf("[%replaygain_album_gain%]");
            if (tg) rg.rows.push(["track gain", tg]);
            if (ag) rg.rows.push(["album gain", ag]);
        }
        if (!rg.rows.length) rg.rows.push(["", "no ReplayGain info"]);

        file.rows.push(["Path", path || raw || "unknown"]);
        if (raw && raw !== path) file.rows.push(["Raw path", raw]);
        let pr = /^([A-Za-z][A-Za-z0-9+.\-]*):\/\//.exec(path || raw);
        if (pr) file.rows.push(["Protocol", pr[1]]);
        [["Folder", "$directory_path(%path%)"], ["File name", "%filename_ext%"], ["Extension", "$ext(%filename_ext%)"], ["Last modified", "[%last_modified%]"],
         ["Added", "[%added%]"], ["First played", "[%first_played%]"], ["Last played", "[%last_played%]"], ["Play count", "[%play_count%]"], ["Rating", "[%rating%]"]]
            .forEach(p => { let v = tf(p[1]); if (v && v !== "?") file.rows.push([p[0], v]); });
        if (size > 0) file.rows.push(["Size", detailSize(size)]);

        if (playing) {
            let L = Lyrics;
            if (L.lines.length || L.plain.length) {
                lyr.rows.push(["Source", L.source || "unknown"]);
                lyr.rows.push(["Type", L.synced ? "synced (timed)" : "plain (untimed)"]);
                lyr.rows.push(["Lines", String(L.synced ? L.lines.length : L.plain.length)]);
                if (L.synced) lyr.rows.push(["Offset", (L.offset + L.adj) + " ms"]);
            } else lyr.rows.push(["", "none found (lrc fetch / lrc import)"]);
        } else lyr.rows.push(["", "lyrics are only loaded for the playing track"]);

        let sections = { Technical: tech, ReplayGain: rg, Tags: tags, File: file, Lyrics: lyr };
        return sections;
    }
    live(h, playing) {
        let rows = [];
        if (playing) {
            let pos = fb.PlaybackTime || 0, len = fb.PlaybackLength || 0;
            rows.push(["State", fb.IsPaused ? "paused" : "playing"]);
            rows.push(["Position", detailClock(pos) + " / " + (len > 0 ? detailClock(len) + "  (" + Math.round(pos / len * 100) + "%)" : "unknown length")]);
            if (len > 0) rows.push(["Remaining", "-" + detailClock(Math.max(0, len - pos))]);
            try { rows.push(["Volume", Number(fb.Volume).toFixed(1) + " dB"]); } catch (e) { ErrLog.note("DetailsPanel.live:8058", e); }
            rows.push(["Order", ORDER_MENU_NAMES[getPlaybackOrder()] || "?"]);
            try {
                let loc = plman.GetPlayingItemLocation();
                if (loc && loc.IsValid) rows.push(["Playlist", plman.GetPlaylistName(loc.PlaylistIndex) + "  #" + (loc.PlaylistItemIndex + 1) + " of " + plman.PlaylistItemCount(loc.PlaylistIndex)]);
            } catch (e) { ErrLog.note("DetailsPanel.live:8063", e); }
        } else rows.push(["State", "stopped (showing the selected track)"]);
        return { title: "Playback", rows: rows };
    }
    buildCopy() {
        try {
            if (!this.data) return false;
            let dump = [this.live(this._h, this._playing)].concat(["Technical", "ReplayGain", "Tags", "File", "Lyrics"].map(t => this.data[t]));
            this.copyText = dump.map(s => "[" + s.title + "]\n" + s.rows.map(r => (r[0] ? r[0] + ": " : "") + r[1]).join("\n")).join("\n\n");
            return true;
        } catch (e) { ErrLog.note("DetailsPanel.buildCopy:8073", e); return false; }
    }
    wrapRows(gr, sections, font, wVal) {
        let out = [];
        sections.forEach(sec => {
            if (!sec.rows.length) return;
            out.push({ head: sec.title });
            sec.rows.forEach(r => {
                let v = String(r[1] === undefined ? "" : r[1]).replace(/\r?\n/g, " / ");
                if (v.length > 400) v = v.slice(0, 400) + "… (+" + (v.length - 400) + " chars)";
                if (!v) v = "-";
                let parts = [v];
                try {
                    let wr = gr.EstimateLineWrap(v, font, wVal);
                    if (wr && wr.length >= 2) { parts = []; for (let i = 0; i < wr.length; i += 2) parts.push(String(wr[i]).replace(/\s+$/, "")); }
                } catch (e) { ErrLog.note("DetailsPanel.wrapRows:8088", e); }
                parts.forEach((t, i) => out.push({ k: i === 0 ? String(r[0]) : "", v: t }));
            });
            out.push({ gap: true });
        });
        return out;
    }
    drawIn(gr, rect, mode) {
        mode = DETAIL_SECTIONS[mode] ? mode : "all";
        this.pills = [];
        if (rect.w < 100 || rect.h < 44) return;
        let c = AppState.colors, src = this.source(), h = src.h, headH = 20;
        let rx = rect.x + rect.w;
        let addPill = (k, lbl) => {
            let w = Math.max(38, Math.round(gr.CalcTextWidth(lbl, FONTS.Small)) + 14);
            rx -= w;
            roundBox(gr, rx, rect.y + 1, w, 18, 5, COL_HEADER, c.border);
            gr.GdiDrawText(lbl, FONTS.Small, c.accent, rx, rect.y + 1, w, 18, DT_CENTRE_ELLIPSIS);
            this.pills.push({ k: k, x: rx, y: rect.y + 1, w: w, h: 18 });
            rx -= 4;
        };
        addPill("mode", mode);
        addPill("copy", Date.now() < this.copyNote ? "Copied" : "Copy");
        gr.GdiDrawText("Track Details" + (h && !src.playing ? " (selected)" : ""), FONTS.Small, c.gold, rect.x, rect.y, Math.max(40, rx - rect.x - 2), headH, DT_ELLIPSIS_VCENTER);
        let bodyY = rect.y + headH + 2, bodyH = rect.h - headH - 2;
        if (!h) {
            drawCentredBlock(gr, [{ text: "Nothing to show", font: FONTS.Bold, color: c.gold }, { gap: 6 }, { text: "Play a track or select one in a playlist.", font: FONTS.Small, color: c.textSub }], rect.x, bodyY, rect.w, bodyH);
            return;
        }
        let key = "";
        try { key = String(h.RawPath) + "|" + h.SubSong + "|" + (src.playing ? 1 : 0); } catch (e) { ErrLog.note("DetailsPanel.drawIn:8118", e); }
        if (key !== this.dataKey || !this.data) {
            this.dataKey = key; this.lineKey = "";
            this.data = this.collect(h, src.playing);
        }
        let font = FONTS.Small, lh = textHeight(gr, FONTS.Bold) + 2, barW = 12;
        let kw = Math.max(64, Math.min(150, Math.round(rect.w * 0.34)));
        let vw = Math.max(40, rect.w - kw - barW - 6);
        let live = this.live(h, src.playing);
        let wanted = DETAIL_SECTIONS[mode].map(t => this.data[t]);
        let lk = key + "|" + mode + "|" + vw + "|" + lh;
        if (lk !== this.lineKey) { this.lineKey = lk; this.lines = this.wrapRows(gr, wanted, font, vw); this.scroll.pos = 0; }
        let liveSecs = (mode === "all" || mode === "technical") ? [live] : [];
        let lvk = JSON.stringify(liveSecs.length ? live.rows : 0) + "|" + vw;
        if (lvk !== this._lvKey) { this._lvKey = lvk; this._lvLines = this.wrapRows(gr, liveSecs, font, vw); }
        let all = this._lvLines.concat(this.lines);
        this._h = h; this._playing = src.playing;

        let vis = Math.max(1, Math.floor(bodyH / lh));
        this.scroll.x = rect.x + rect.w - 10; this.scroll.y = bodyY; this.scroll.w = 10; this.scroll.h = bodyH;
        this.scroll.total = all.length; this.scroll.visible = vis; this.scroll.clamp();
        let first = Math.round(this.scroll.pos);
        for (let i = 0; i < vis && first + i < all.length; i++) {
            let L = all[first + i], y = bodyY + i * lh;
            if (L.head) {
                gr.GdiDrawText(L.head, FONTS.Bold, c.accent, rect.x, y, rect.w - barW, lh, DT_ELLIPSIS_VCENTER);
                gr.DrawLine(rect.x, y + lh - 1, rect.x + rect.w - barW - 2, y + lh - 1, 1, withAlpha(c.border, 200));
            } else if (!L.gap) {
                if (L.k) gr.GdiDrawText(L.k, font, c.textSub, rect.x + 2, y, kw - 6, lh, DT_ELLIPSIS_VCENTER);
                gr.GdiDrawText(L.v, font, c.text, rect.x + kw, y, vw, lh, DT_ELLIPSIS_VCENTER);
            }
        }
        this.scroll.draw(gr);
    }
    draw(gr) {
        let b = LayoutMgr.box("details"), c = AppState.colors;
        if (!b || b.w < 40 || b.h < 32) return;
        let flt = LayoutMgr.isFloating("details");
        roundBox(gr, b.x, b.y, b.w, b.h, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), c.border, flt ? 1.5 : 1);
        this.drawIn(gr, { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 12 }, LayoutMgr.getMode("details"));
    }
    checkDown(x, y) {
        for (let i = 0; i < this.pills.length; i++) {
            let p = this.pills[i];
            if (!pointInRect(x, y, p.x, p.y, p.w, p.h)) continue;
            if (p.k === "mode") LayoutMgr.cycleMode("details");
            else if (p.k === "copy") {
                if (this.buildCopy() && clipboardSet(this.copyText)) { this.copyNote = Date.now() + 1400; if (typeof setTimeout === "function") setTimeout(() => { try { this.repaint(); } catch (e) { ErrLog.note("DetailsPanel.checkDown:8165", e); } }, 1450); }
                this.repaint();
            }
            return true;
        }
        return this.scroll.checkDown(x, y);
    }
    checkMove(x, y) { return this.scroll.checkMove(x, y); }
    checkUp() { this.scroll.checkUp(); }
    wheel(x, y, step) { return this.scroll.wheel(step, 3); }
}
