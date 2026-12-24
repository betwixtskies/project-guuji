function now2() { return Date.now(); }
const ORDER_SHORT = ["Default", "Rpt list", "Rpt track", "Random", "Shuf trk", "Shuf alb", "Shuf dir"];
function nowPlayingHandle() { try { return fb.IsPlaying ? fb.GetNowPlaying() : null; } catch (e) { ErrLog.note("nowPlayingHandle:7810", e); return null; } }
const SHORTCUT_FNS = {
    prefs:     { info: "open foobar2000 Preferences", run() { openPreferences(); } },
    console:   { info: "open the foobar2000 console", run() { if (!runMenuPath("View/Console")) throw new Error("View/Console not found"); } },
    terminal:  { info: "toggle this skin's terminal", run() { setTerminalOpen(!AppState.terminalOpen); } },
    layout:    { info: "open the layout window", run() { mainApp.layoutPopup.toggle(); } },
    lyrics:    { info: "show the lyrics panel", run() { if (mainApp.left.bottomMode !== "lyrics") mainApp.left.stripClick("lyrics"); } },
    order:     { info: "cycle the playback order", text() { return "Order: " + (ORDER_SHORT[getPlaybackOrder()] || "?"); }, run() { setPlaybackOrder(nextPlaybackOrder(getPlaybackOrder())); } },
    stopafter: { info: "stop after the current track", on() { return !!fb.StopAfterCurrent; }, run() { fb.StopAfterCurrent = !fb.StopAfterCurrent; } },
    follow:    { info: "cursor follows playback", on() { return !!fb.CursorFollowPlayback; }, run() { fb.CursorFollowPlayback = !fb.CursorFollowPlayback; } },
    random:    { info: "play a random track", run() { fb.Random(); } },
    mute:      { info: "mute / unmute", on() { return fb.Volume <= -99.9; }, run() { fb.VolumeMute(); } },
    stop:      { info: "stop playback", run() { fb.Stop(); } },
    playpause: { info: "play / pause", run() { fb.PlayOrPause(); } },
	gamemode: { info: "toggle game mode", on() { return GameMode.on; }, run() { GameMode.setManual(!GameMode.on); } },
    prev:      { info: "previous track", run() { fb.Prev(); } },
    next:      { info: "next track", run() { fb.Next(); } },
    props:     { info: "properties of the playing track", run() { let h = nowPlayingHandle(); if (!h) throw new Error("nothing is playing"); fb.RunContextCommandWithMetadb("Properties", h); } },
    folder:    { info: "open the playing track's folder", run() { let h = nowPlayingHandle(); if (!h) throw new Error("nothing is playing"); fb.RunContextCommandWithMetadb("Open Containing Folder", h); } }
};
const SHORTCUT_DEFAULTS = [
    { l: "Prefs", k: "fn", a: "prefs" }, { l: "Console", k: "fn", a: "console" }, { l: "Terminal", k: "fn", a: "terminal" },
    { l: "Layout", k: "fn", a: "layout" }, { l: "Lyrics", k: "fn", a: "lyrics" }, { l: "Order", k: "fn", a: "order" },
    { l: "Stop after", k: "fn", a: "stopafter" }, { l: "Follow", k: "fn", a: "follow" }, { l: "Random", k: "fn", a: "random" },
    { l: "Mute", k: "fn", a: "mute" }, { l: "Properties", k: "fn", a: "props" }, { l: "Folder", k: "fn", a: "folder" },
    { l: "Add files", k: "menu", a: "File/Add files..." }, { l: "Add folder", k: "menu", a: "File/Add folder..." }
];
function shortcutValid(it) {
    if (!it || typeof it !== "object" || typeof it.l !== "string" || !it.l.trim()) return false;
    if (it.k === "fn") return hasOwn(SHORTCUT_FNS, it.a);
    return it.k === "menu" && typeof it.a === "string" && it.a.indexOf("/") > 0;
}

class ShortcutPanel {
    constructor() {
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
        this.items = []; this.hits = []; this.state = {}; this.status = "";
        this.load();
    }
    clone(list) { return list.map(it => ({ l: String(it.l).slice(0, 24), k: it.k, a: String(it.a) })); }
    load() {
        let items = null;
        try { let s = JSON.parse(window.GetProperty("Shortcuts.Cfg", "")); if (Array.isArray(s)) items = s.filter(shortcutValid); } catch (e) { ErrLog.note("ShortcutPanel.load:7853", e); }
        this.items = this.clone(items || SHORTCUT_DEFAULTS);
    }
    save() { try { window.SetProperty("Shortcuts.Cfg", JSON.stringify(this.items)); } catch (e) { ErrLog.note("ShortcutPanel.save:7856", e); } }
    reset() { this.items = this.clone(SHORTCUT_DEFAULTS); this.save(); Paint.all(); }
    snapshot() { return this.clone(this.items); }
    restore(list) { if (!Array.isArray(list)) return; this.items = this.clone(list.filter(shortcutValid)); this.save(); }
    repaint() {
        if (LayoutMgr.isVisible("shortcuts")) { let b = LayoutMgr.box("shortcuts"); Paint.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); }
    }
    draw(gr) {
        let b = LayoutMgr.box("shortcuts"), c = AppState.colors;
        if (!b || b.w < 40 || b.h < 24) return;
        let flt = LayoutMgr.isFloating("shortcuts");
        roundBox(gr, b.x, b.y, b.w, b.h, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), c.border, flt ? 1.5 : 1);
        this.drawIn(gr, { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 12 }, LayoutMgr.getMode("shortcuts"));
    }
    drawIn(gr, rect, mode) {
        this.hits = [];
        if (rect.w < 60 || rect.h < 22) return;
        let c = AppState.colors, now = Date.now(), n = this.items.length;
        let compact = mode === "compact";
        let headH = (!compact && rect.h >= 64) ? 20 : 0;
        let gap = compact ? 4 : 6, bh = compact ? 22 : 28, minW = compact ? 62 : 82;
        if (headH) {
            gr.GdiDrawText("Shortcuts • " + n, FONTS.Small, c.gold, rect.x, rect.y, Math.round(rect.w * 0.4), headH, DT_ELLIPSIS_VCENTER);
            if (this.status) gr.GdiDrawText(this.status, FONTS.Small, c.textSub, rect.x + Math.round(rect.w * 0.4), rect.y, rect.w - Math.round(rect.w * 0.4), headH, DT_ELLIPSIS_VCENTER);
        }
        let ay = rect.y + headH, ah = rect.h - headH;
        if (!n) {
            gr.GdiDrawText('Empty. Terminal: shortcut add "Label" menu "File/Preferences"', FONTS.Small, c.textSub, rect.x, ay, rect.w, Math.min(ah, 22), DT_ELLIPSIS_VCENTER);
            return;
        }
        let rowsVis = Math.max(1, Math.floor((ah + gap) / (bh + gap)));
        let colsFor = w => Math.max(1, Math.floor((w + gap) / (minW + gap)));
        let cols = colsFor(rect.w), rows = Math.ceil(n / cols), bar = rows > rowsVis;
        if (bar) { cols = colsFor(rect.w - 14); rows = Math.ceil(n / cols); }
        let aw = rect.w - (bar ? 14 : 0), bw = Math.floor((aw - gap * (cols - 1)) / cols);
        this.scroll.x = rect.x + rect.w - 10; this.scroll.y = ay; this.scroll.w = 10; this.scroll.h = ah;
        this.scroll.total = rows; this.scroll.visible = rowsVis; this.scroll.clamp();
        let r0 = Math.round(this.scroll.pos);
        for (let r = 0; r < rowsVis; r++) {
            for (let cc = 0; cc < cols; cc++) {
                let idx = (r0 + r) * cols + cc;
                if (idx >= n) break;
                let it = this.items[idx], fn = it.k === "fn" ? SHORTCUT_FNS[it.a] : null;
                let on = false;
                if (fn && fn.on) { try { on = !!fn.on(); } catch (e) { ErrLog.note("ShortcutPanel.drawIn:7900", e); } }
                let st = this.state[idx], lit = !!(st && now < st.until);
                let col = lit ? (st.ok ? c.gold : c.toriiRed) : (on ? c.accent : c.textSub);
                let bx = rect.x + cc * (bw + gap), by = ay + r * (bh + gap);
                roundBox(gr, bx, by, bw, bh, 8, (lit || on) ? COL_ACTIVE : 0, (lit || on) ? col : c.border);
                let label = it.l;
                if (fn && fn.text) { try { label = fn.text(); } catch (e) { ErrLog.note("ShortcutPanel.drawIn:7906", e); } }
                gr.GdiDrawText(label, FONTS.Small, (lit || on) ? col : c.text, bx + 3, by, bw - 6, bh, DT_CENTRE_ELLIPSIS);
                this.hits.push({ i: idx, x: bx, y: by, w: bw, h: bh });
            }
        }
        this.scroll.draw(gr);
    }
    run(i) {
        let it = this.items[i];
        if (!it) return false;
        let ok = true, msg = "";
        if (it.k === "fn") {
            try { SHORTCUT_FNS[it.a].run(); msg = it.l + ": " + SHORTCUT_FNS[it.a].info; }
            catch (e) { ErrLog.note("ShortcutPanel.run:7919", e); ok = false; msg = it.l + ": " + e.message; }
        } else {
            ok = runMenuPath(it.a);
            msg = ok ? "foobar2000 accepted: " + it.a : "Menu item not found: " + it.a;
        }
        this.state[i] = { ok: ok, until: Date.now() + 1200 };
        this.status = msg;
        this.repaint();
        if (typeof setTimeout === "function") setTimeout(() => { try { this.repaint(); } catch (e) { ErrLog.note("ShortcutPanel.run:7927", e); } }, 1250);
        return ok;
    }
    checkDown(x, y) {
        if (this.scroll.checkDown(x, y)) return true;
        for (let i = 0; i < this.hits.length; i++) {
            let h = this.hits[i];
            if (pointInRect(x, y, h.x, h.y, h.w, h.h)) { this.run(h.i); return true; }
        }
        return false;
    }
    checkMove(x, y) { return this.scroll.checkMove(x, y); }
    checkUp() { this.scroll.checkUp(); }
    wheel(x, y, step) { return this.scroll.wheel(step); }
}
