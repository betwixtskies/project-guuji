const LYRIC_ANIM_MS = 450;
function lyricEase(t) { t = clamp01(t); return t * t * t * (t * (t * 6 - 15) + 10); }
const Lyrics = {
    lines: [], plain: [], synced: false, offset: 0, adj: 0, source: "", timer: null,
    auto: !!window.GetProperty("Lyrics.Auto", false), fetching: false, tried: {},
    lead: Math.round(ART1_clampNum(window.GetProperty("Lyrics.Lead", 35), 0, 300, 35)),
    setLead(v) { this.lead = Math.round(ART1_clampNum(v, 0, 300, 35)); try { window.SetProperty("Lyrics.Lead", this.lead); } catch (e) { ErrLog.note("Lyrics.setLead:6291", e); } },
    scroll: 0, scrollTarget: 0, manualScroll: false, scrollTimer: null, returning: false, manualUntil: 0, _lc: -2,
    clear() { this.lines = []; this.plain = []; this.synced = false; this.offset = 0; this.adj = 0; this.source = ""; this.path = ""; this._lc = -2; },
    libName(h) { return plSafeFileName(TF.artist.EvalWithMetadb(h) + " - " + TF.title.EvalWithMetadb(h)) + ".lrc"; },
    dirs() { return [stripSlash(F2kEnv.get("PREFIX")) + "\\share\\lyrics", stripSlash(F2kEnv.get("HOME")) + "\\lyrics"]; },
    candidates(h) {
        let out = [], n = this.libName(h), p = String(h.Path || "").replace(/^file:\/\//i, "");
        this.dirs().forEach(d => out.push(d + "\\" + n));
        if (/^([A-Za-z]:[\\\/]|\\\\)/.test(p)) out.push(p.replace(/\.[^.\\\/]+$/, ".lrc"));
        return out;
    },
    resetScroll() {
        if (this.scrollTimer) { clearInterval(this.scrollTimer); this.scrollTimer = null; }
        this.manualScroll = false; this.returning = false; this.manualUntil = 0; this.scroll = 0; this.scrollTarget = 0;
    },
    load() {
        this.resetScroll();
        this.clear();
        let h = null;
        try { h = fb.IsPlaying ? fb.GetNowPlaying() : null; } catch (e) { ErrLog.note("Lyrics.load:6310", e); }
        if (h) {
            let text = null, src = "", fso = null;
            try { fso = art1Fso(); } catch (e) { ErrLog.note("Lyrics.load:6313", e); }
            if (fso) {
                let c = this.candidates(h);
                for (let i = 0; i < c.length; i++) {
                    try {
                        if (fso.FileExists(c[i])) {
                            let t = readTextUtf8(c[i]);
                            if (t && t.replace(/\s/g, "")) { text = t; src = c[i].replace(/^.*[\\\/]/, ""); this.path = c[i]; break; }
                        }
                    } catch (e) { ErrLog.note("Lyrics.load:6322", e); }
                }
            }
            if (!text) {
                try {
                    let t = TF.lyrics.EvalWithMetadb(h) || TF.unsyncedLyrics.EvalWithMetadb(h) || TF.lyricsAlt.EvalWithMetadb(h);
                    if (t && t.replace(/\s/g, "")) { text = t; src = "embedded tag"; }
                } catch (e) { ErrLog.note("Lyrics.load:6329", e); }
            }
            if (text) {
                let r = lrcParse(text);
                this.lines = r.lines; this.plain = r.plain; this.synced = r.lines.length > 0; this.offset = r.offset; this.source = src;
            }
        }
        if (h && !this.lines.length && !this.plain.length) LrcNote.report(h, this.candidates(h));
        if (h && this.auto && !GameMode.holds("lyrics") && !this.lines.length && !this.plain.length) {
            let p = String(h.Path || "");
            if (!/^(https?|mms|rtsp):\/\//i.test(p) && !this.tried[p] && !this.fetching) { this.tried[p] = 1; this.fetchOnline(null); }
        }
        this.sync();
        try { mainApp.left.repaintBottom(); } catch (e) { ErrLog.note("Lyrics.load:6342", e); }
    },

    canScroll() { return !this.synced && this.plain.length > 0; },
    lyCount() { return this.synced ? this.lines.length : this.plain.length; },
    scrollBounds() { return { min: 0, max: Math.max(0, this.lyCount() - 1) }; },
    clampScroll(v) { let b = this.scrollBounds(); return Math.max(b.min, Math.min(b.max, v)); },
    plainAutoCenter() {
        let n = this.plain.length;
        if (n <= 1) return 0;
        let len = fb.PlaybackLength || 0;
        if (len <= 0) return 0;
        return clamp01(fb.PlaybackTime / len) * (n - 1);
    },
    plainScrollWheel(step) {
        if (!this.canScroll() || !step) return false;
        if (!this.manualScroll) {
            this.manualScroll = true;
            this.scrollTarget = this.scroll;
        }
        let maxScroll = Math.max(0, this.plain.length - 1);
        this.scrollTarget = this.clampScroll(this.scrollTarget - step * 0.5);
        this.plainScrollTick();
        return true;
    },
    autoCenter() {
        if (!this.synced || !this.lines.length) return this.plainAutoCenter();
        let t = this.nowMs(), c = this.cur(t);
        if (c < 1) return 0;
        return c - 1 + lyricEase((t - this.lines[c].t) / LYRIC_ANIM_MS);
    },
    wheelSynced(step) {
        if (!this.synced || !this.lines.length || !step) return false;
        if (!this.manualScroll) { this.manualScroll = true; this.scroll = this.scrollTarget = this.autoCenter(); }
        this.returning = false;
        this.manualUntil = Date.now() + 4000;
        this.scrollTarget = this.clampScroll(this.scrollTarget - step);
        this.plainScrollTick();
        return true;
    },
    plainScrollTick() {
        if (this.scrollTimer) return;
        if (typeof setInterval !== "function") { this.scroll = this.scrollTarget; return; }
        let self = this;
        this.scrollTimer = setInterval(() => {
            let follow = self.synced && self.manualScroll, moved = true;
            if (follow) {
                if (!self.returning && Date.now() > self.manualUntil) self.returning = true;
                if (self.returning) self.scrollTarget = self.autoCenter();
            }
            let diff = self.scrollTarget - self.scroll;
            if (Math.abs(diff) < 0.01) {
                self.scroll = self.scrollTarget;
                if (follow && self.returning) { self.manualScroll = false; self.returning = false; }
                else if (follow) moved = false; // idle while browsing; no repaint HEH
                else { clearInterval(self.scrollTimer); self.scrollTimer = null; }
            } else self.scroll += diff * 0.18;
            if (moved && !AppState.terminalOpen) { try { mainApp.left.repaintBottom(); } catch (e) { ErrLog.note("Lyrics.plainScrollTick:6399", e); } }
        }, Math.max(8, UiFps.ms()));
    },
    dragBegin() {
        if (!this.manualScroll) {
            this.manualScroll = true;
            this.scroll = this.scrollTarget = this.synced ? this.autoCenter() : this.scroll;
        }
        this.returning = false;
        return this.scroll;
    },
    dragTo(pos) {
        let max = Math.max(0, (this.synced ? this.lines.length : this.plain.length) - 1);
        this.scroll = this.scrollTarget = this.clampScroll(pos);
        this.returning = false;
        this.manualUntil = Date.now() + 4000;
    },
    plainScrollReset() {
        if (!this.manualScroll) return false;
        if (this.synced) { this.manualUntil = 0; this.returning = true; this.plainScrollTick(); return true; }
        this.resetScroll();
        try { mainApp.left.repaintBottom(); } catch (e) { ErrLog.note("Lyrics.plainScrollReset:6420", e); }
        return true;
    },

    fetchRequest(req, onResult) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Lyrics.fetchRequest:6426", e); onResult({ ok: false, error: "file / shell access is unavailable" }); return; }
        if (typeof setInterval !== "function") { onResult({ ok: false, error: "timers are not available" }); return; }
        let dir = this.dirs()[0];
        let dst = dir + "\\" + plSafeFileName(req.artist + " - " + req.title) + ".lrc";
        let tmp = stripSlash(F2kEnv.get("TMPDIR")), prefix = stripSlash(F2kEnv.get("PREFIX"));
        let id = Date.now() + "" + Math.floor(Math.random() * 1000000);
        let rq = tmp + "\\lrc-" + id + ".req.json", rs = tmp + "\\lrc-" + id + ".res.json", ps = prefix + "\\etc\\lrc-fetch.ps1";
        try {
            fsoMkdirP(fso, tmp); fsoMkdirP(fso, prefix + "\\etc"); fsoMkdirP(fso, dir);
            writeTextFile(rq, JSON.stringify(req), true);
            runPsHelper("lrc-fetch.ps1", [rq]);
        } catch (e) { ErrLog.note("Lyrics.fetchRequest:6437", e); onResult({ ok: false, error: e.message }); return; }
        let t0 = Date.now();
        let timer = setInterval(() => {
            let fin = false, res = null, msg = "";
            try {
                if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); }
                else if (Date.now() - t0 > 30000) { fin = true; msg = "timed out"; }
            } catch (e) { ErrLog.note("Lyrics.timer:6444", e); fin = true; msg = e.message; }
            if (!fin) return;
            clearInterval(timer);
            try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Lyrics.timer:6447", e); }
            try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Lyrics.timer:6448", e); }
            if (msg || !res || !res.ok) { onResult({ ok: false, error: msg || (res && res.error) || "no answer" }); return; }
            try { writeTextFile(dst, res.text, true); } catch (e) { ErrLog.note("Lyrics.timer:6450", e); onResult({ ok: false, error: "save failed: " + e.message }); return; }
            onResult({ ok: true, synced: !!res.synced, dst: dst, src: res.src || "lrclib" });
        }, 250);
    },

    fetchOnline(say) { // built on fetchrequest now; ignore, it works
        say = say || function () {};
        let h = null;
        try { h = fb.IsPlaying ? fb.GetNowPlaying() : null; } catch (e) { ErrLog.note("Lyrics.fetchOnline:6458", e); }
        if (!h) { say("Nothing is playing."); return; }
        if (this.fetching) { say("[!] lrc: a download is already running."); return; }
        let req = { artist: String(TF.artist.EvalWithMetadb(h) || ""), title: String(TF.title.EvalWithMetadb(h) || ""),
                    album: String(TF.album.EvalWithMetadb(h) || ""), duration: Math.round(h.Length || 0) };
        if (!req.artist || !req.title || !String(TF.metaTitle.EvalWithMetadb(h) || "").trim()) { say("[!] lrc: this track needs artist and title tags to be searched."); return; }
        this.fetching = true;
        say("[*] Searching online (lrclib, NetEase, lyrics.ovh) for: " + req.artist + " - " + req.title + " ...");
        let self = this;
        this.fetchRequest(req, (res) => {
            self.fetching = false;
            if (!res.ok) { say("[!] lrc: " + res.error); return; }
            say("[OK] " + (res.synced ? "Synced" : "Plain-text") + " lyrics from " + (res.src || "?") + " saved as " + res.dst);
            let np = null; try { np = fb.IsPlaying ? fb.GetNowPlaying() : null; } catch (e) { ErrLog.note("Lyrics.fetchOnline:6471", e); }
            if (np && self.libName(np) === res.dst.replace(/^.*[\\\/]/, "")) self.load();
            Paint.all();
        });
    },
	
    fetchBatch(scope, opts, say, done) {
        opts = opts || {}; say = say || function () {}; done = done || function () {};
        if (this.fetching) { done("a download is already running"); return; }
        let items = null;
        if (scope === "song") {
            let h = fb.IsPlaying ? fb.GetNowPlaying() : null;
            if (!h) { done("nothing is playing"); return; }
            items = fb.CreateHandleList(); items.Add(h);
        } else if (scope === "album") {
            let h = fb.IsPlaying ? fb.GetNowPlaying() : null;
            if (!h) { done("nothing is playing"); return; }
            let al = String(TF.album.EvalWithMetadb(h) || "").trim();
            let aa = String(TF.albumArtist.EvalWithMetadb(h) || TF.artist.EvalWithMetadb(h) || "").trim();
            if (!al) { done("no album on the current track"); return; }
            let all = fb.GetLibraryItems();
            if (!all || all.Count === 0) { done("library is empty"); return; }
            let q = "";
            
            try { items = fb.CreateHandleList(); for (let n = 0; n < all.Count; n++) { let hh = all[n]; if (String(TF.album.EvalWithMetadb(hh) || "").trim() !== al) continue; if (aa && String(TF.albumArtist.EvalWithMetadb(hh) || TF.artist.EvalWithMetadb(hh) || "").trim() !== aa) continue; items.Add(hh); } } catch (e) { ErrLog.note("Lyrics.fetchBatch:6495", e); done("scan failed: " + e.message); return; }
            if (!items || items.Count === 0) { done("no tracks found for this album"); return; }
        } else if (scope === "library") {
            items = fb.GetLibraryItems();
            if (!items || items.Count === 0) { done("library is empty"); return; }
        } else { done("unknown scope: " + scope); return; }
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Lyrics.fetchBatch:6502", e); done("file access unavailable"); return; }
        let dirs = this.dirs();
        let todo = [], seen = {}, limit = opts.limit > 0 ? opts.limit : Infinity, force = !!opts.force;
        for (let i = 0; i < items.Count && todo.length < limit; i++) {
            let h = items[i];
            let a = String(TF.artist.EvalWithMetadb(h) || "").trim();
            let t = String(TF.title.EvalWithMetadb(h) || "").trim();
            if (!a || !t || !String(TF.metaTitle.EvalWithMetadb(h) || "").trim()) continue;
            let key = a.toLowerCase() + "|" + t.toLowerCase();
            if (seen[key]) continue;
            seen[key] = 1;
            if (!force) {
                let name = plSafeFileName(a + " - " + t) + ".lrc", exists = false;
                for (let k = 0; k < dirs.length; k++) {
                    try { if (fso.FileExists(dirs[k] + "\\" + name)) { exists = true; break; } } catch (e) { ErrLog.note("Lyrics.fetchBatch:6516", e); }
                }
                if (exists) continue;
            }
            todo.push({ artist: a, title: t, album: String(TF.album.EvalWithMetadb(h) || ""), duration: Math.round(h.Length || 0) });
        }
        if (!todo.length) { done("nothing to fetch (already have lyrics, or no tagged tracks)"); return; }
        this.fetching = true; this._abort = false;
        say("[*] " + todo.length + " track(s) to fetch. Starting batch (stop with: lrc stop); you can keep using the player.");
        let self = this, idx = 0, okN = 0, failN = 0;
        let finish = (msg) => { self.fetching = false; self._abort = false; try { Paint.all(); } catch (e) { ErrLog.note("Lyrics.finish:6526", e); } done(msg); };
        let next = () => {
            if (self._abort) { finish("batch cancelled: " + okN + " saved, " + failN + " not found"); return; }
            if (idx >= todo.length) { finish("batch done: " + okN + " saved, " + failN + " not found"); return; }
            let r = todo[idx++];
            let tag = "[" + idx + "/" + todo.length + "] " + r.artist + " - " + r.title;
            self.fetchRequest(r, (res) => {
                if (res.ok) { okN++; say("[OK] " + tag + (res.synced ? " (synced, " : " (plain, ") + (res.src || "?") + ")"); }
                else { failN++; say("[--] " + tag + "  (" + res.error + ")"); }
                if (typeof setTimeout === "function") setTimeout(next, 200); else next();
            });
        };
        next();
    },

    saveOffset() {
        if (!this.path) return { ok: false, error: "these lyrics come from the embedded tag, there is no .lrc file to write to" };
        let total = Math.round(this.offset + this.adj), txt = readTextUtf8(this.path);
        if (txt === null || txt === undefined) return { ok: false, error: "could not read " + this.path };
        let nl = txt.indexOf("\r\n") >= 0 ? "\r\n" : "\n", lines = txt.split(/\r\n|\r|\n/), at = -1;
        for (let i = 0; i < lines.length; i++) if (/^\s*\[offset\s*:[^\]]*\]\s*$/i.test(lines[i])) { at = i; break; }
        if (at >= 0) { if (total === 0) lines.splice(at, 1); else lines[at] = "[offset:" + total + "]"; }
        else if (total !== 0) {
            let p = 0;
            while (p < lines.length && /^\s*\[[A-Za-z#]+\s*:[^\]]*\]\s*$/.test(lines[p])) p++;
            lines.splice(p, 0, "[offset:" + total + "]");
        }
        try { writeTextFile(this.path, lines.join(nl), true); } catch (e) { ErrLog.note("Lyrics.saveOffset:6553", e); return { ok: false, error: "write failed: " + e.message }; }
        this.offset = total; this.adj = 0;
        return { ok: true, total: total, path: this.path };
    },
    nowMs() { return Math.round((fb.PlaybackTime || 0) * 1000) + this.offset + this.adj; },
    cur(tMs) {
        let L = this.lines, lo = 0, hi = L.length - 1, r = -1;
        while (lo <= hi) { let m = (lo + hi) >> 1; if (L[m].t <= tMs) { r = m; lo = m + 1; } else hi = m - 1; }
        return r;
    },
    seekTo(t) {
        if (fb.IsPlaying && fb.PlaybackLength > 0) fb.PlaybackTime = Math.max(0, Math.min(Math.max(0, fb.PlaybackLength - 0.1), (t - this.offset - this.adj + this.lead) / 1000)); // planning to set the offset lower for minimal latency; though it could interfere with other users (not my problem) (actually stfu; it kinda is) (no one's gonna use this shit, mate) (heh)
    }, // fine; slider it is
    sync() {
        let want = false;
        try { want = mainApp.left.bottomMode === "lyrics" && fb.IsPlaying && !fb.IsPaused && typeof setInterval === "function"; } catch (e) { ErrLog.note("Lyrics.sync:6568", e); }
        if (want && !this.timer) {
            this.timer = setInterval(() => {
                if (!fb.IsPlaying || fb.IsPaused || mainApp.left.bottomMode !== "lyrics") { this.sync(); return; }
                if (AppState.terminalOpen || !this.synced || !this.lines.length) return;
                let t = this.nowMs(), c = this.cur(t);
                let changed = c !== this._lc;
                this._lc = c;
                let animating = c >= 0 && (t - this.lines[c].t) < LYRIC_ANIM_MS + 40;
                let wi = -1, ww = c >= 0 ? this.lines[c].w : null;
                if (ww) { for (let q = 0; q < ww.length && ww[q].t <= t; q++) wi = q; }
                let wchg = wi !== this._wc; this._wc = wi;
                let d = mainApp.left.lyDrag; if (d && d.moved) return;
                if (changed || animating || wchg) mainApp.left.repaintBottom();
            }, Math.max(8, Paint.pace(UiFps.ms())));
        } else if (!want && this.timer) { clearInterval(this.timer); this.timer = null; }
    }
};
