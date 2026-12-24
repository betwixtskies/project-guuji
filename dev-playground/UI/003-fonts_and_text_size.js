
// le fonts: each key belongs to a text group; groups are scaled with the textsize command
const FONT_SPEC = {
    Main:       ["Segoe UI", 12, 0, "ui"],
    Small:      ["Segoe UI", 10, 0, "ui"],
    Bold:       ["Segoe UI", 12, 1, "ui"],
    Terminal:   ["Consolas", 11, 0, "terminal"],
    Sub:        ["Segoe UI", 11, 0, "ui"],
    Title:      ["Segoe UI", 15, 1, "ui"],
    Arrow:      ["Segoe UI Symbol", 8, 0, "headers"],
    Icon:       ["Segoe UI Symbol", 12, 0, "controls"],
    NoteSmall:  ["Segoe UI Symbol", 18, 0, "noteicon"],
    NoteLarge:  ["Segoe UI Symbol", 40, 0, "noteicon"],
    NoteXL:     ["Segoe UI Symbol", 72, 0, "noteicon"],
    Heart:      ["Segoe UI Symbol", 30, 0, "noteicon"],
    InfoTitle:  ["Segoe UI", 18, 1, "title"],
    InfoArtist: ["Segoe UI", 14, 0, "artist"],
    InfoAlbum:  ["Segoe UI", 12, 0, "album"],
    InfoMeta:   ["Segoe UI", 11, 0, "meta"],
    PlName:     ["Segoe UI", 12, 0, "playlists"],
    PlNameOn:   ["Segoe UI", 12, 1, "playlists"],
    ListTitle:  ["Segoe UI", 12, 0, "songs"],
    ListCell:   ["Segoe UI", 11, 0, "songs"],
    ListHead:   ["Segoe UI", 12, 1, "headers"],
    CardName:   ["Segoe UI", 12, 1, "cards"],
    CardSub:    ["Segoe UI", 11, 0, "cards"],
    TabOff:     ["Segoe UI", 12, 0, "tabs"],
    TabOn:      ["Segoe UI", 12, 1, "tabs"],
    SearchF:    ["Segoe UI", 12, 0, "search"],
    LyricCur:   ["Segoe UI", 13, 1, "lyrics"],
    LyricLine:  ["Segoe UI", 11, 0, "lyrics"]
};
const TEXT_GROUPS = {
    playlists: "left panel: playlist names",
    songs:     "song list rows",
    headers:   "song list column headers + sort arrows",
    cards:     "Albums / Album Artists card labels",
    tabs:      "Album Artists | Albums | Song Titles tabs",
    search:    "search box",
    lyrics:    "lyrics panel (bottom-left LRC mode)",
    title:     "now playing: title",
    artist:    "now playing: artist",
    album:     "now playing: album",
    meta:      "now playing: ReplayGain line",
    controls:  "transport icons",
    noteicon:  "default music note",
    terminal:  "terminal text, shared base (Ctrl + wheel zooms one pane)",
    ui:        "everything else (buttons, strip, popups)"
};
const TEXT_ALIASES = { albums: "cards", artists: "cards", card: "cards", list: "songs", rows: "songs",
    header: "headers", tab: "tabs", playlist: "playlists", term: "terminal", icon: "noteicon", note: "noteicon", rg: "meta" };

const TEXT_AUTO_BASE_W = 1366, TEXT_AUTO_BASE_H = 694;
const TEXT_AUTO_STRENGTH = 0.75;
const TEXT_AUTO_MIN = 0.7, TEXT_AUTO_MAX = 2.0;
let _dpiScale = 0;
function systemDpiScale() {
    if (_dpiScale) return _dpiScale;
    let v = 0;
    try {
        let dpi = new ActiveXObject("htmlfile").parentWindow.screen.deviceXDPI;
        if (dpi >= 72 && dpi <= 480) v = dpi / 96;
    } catch (e) { ErrLog.note("systemDpiScale:128", e); }
    if (!v) {
        try {
            let dpi = parseInt(getShell().RegRead("HKCU\\Control Panel\\Desktop\\WindowMetrics\\AppliedDPI"), 10);
            if (dpi >= 72 && dpi <= 480) v = dpi / 96;
        } catch (e) { ErrLog.note("systemDpiScale:133", e); }
    }
    _dpiScale = v || 1;
    return _dpiScale;
}
const TextScale = {
    map: null,
    autoOn: true, _af: 1, _afKey: "",
    ensure() {
        if (this.map) return this.map;
        this.map = {};
        try { this.restoreInto(JSON.parse(window.GetProperty("Text.Scales", "{}"))); } catch (e) { ErrLog.note("TextScale.ensure:144", e); }
        try { this.autoOn = !!window.GetProperty("Text.Auto", true); } catch (e) { ErrLog.note("TextScale.ensure:145", e); }
        return this.map;
    },
    restoreInto(o) {
        if (!o || typeof o !== "object") return;
        Object.keys(TEXT_GROUPS).forEach(g => {
            if (typeof o[g] === "number" && !isNaN(o[g]) && o[g] !== 1) this.map[g] = Math.max(0.5, Math.min(2.5, o[g]));
        });
    },
    // automatic multiplier from window size (cached per size, snapped to 5% steps, not sure if it will work for big screens, as in, BIG. BIG BIG BIG. fuck UI)
    autoFactor() {
        this.ensure();
        if (!this.autoOn) return 1;
        let w = AppState.w, h = AppState.h;
        if (!(w > 0 && h > 0)) return this._af;
        let key = w + "x" + h;
        if (key === this._afKey) return this._af;
        let d = systemDpiScale();
        let raw = Math.min((w / d) / TEXT_AUTO_BASE_W, (h / d) / TEXT_AUTO_BASE_H);
        let f = 1 + (raw - 1) * TEXT_AUTO_STRENGTH;
        f = Math.max(TEXT_AUTO_MIN, Math.min(TEXT_AUTO_MAX, f));
        this._af = Math.round(f * 20) / 20;
        this._afKey = key;
        return this._af;
    },
    getUser(g) { let m = this.ensure(); return hasOwn(m, g) ? m[g] : 1; },
    get(g) { return this.getUser(g) * this.autoFactor(); },
    setAuto(on) {
        this.ensure();
        this.autoOn = !!on; this._afKey = "";
        try { window.SetProperty("Text.Auto", this.autoOn); } catch (e) { ErrLog.note("TextScale.setAuto:175", e); }
        this.changed("all");
    },
    onResize() {
        if (!this.autoOn) return;
        let old = this._af;
        this._afKey = "";
        if (this.autoFactor() !== old) this.changed("all");
    },
    save() { try { window.SetProperty("Text.Scales", JSON.stringify(this.map)); } catch (e) { ErrLog.note("TextScale.save:184", e); } },
    set(g, s) {
        this.ensure();
        s = Math.round(Math.max(0.5, Math.min(2.5, s)) * 100) / 100;
        if (s === 1) delete this.map[g]; else this.map[g] = s;
        this.save(); this.changed(g);
    },
    setAll(s) {
        this.ensure();
        s = Math.round(Math.max(0.5, Math.min(2.5, s)) * 100) / 100;
        Object.keys(TEXT_GROUPS).forEach(g => { if (s === 1) delete this.map[g]; else this.map[g] = s; });
        this.save(); this.changed("all");
    },
    reset(g) { this.ensure(); if (g) delete this.map[g]; else this.map = {}; this.save(); this.changed(g || "all"); },
    restore(o) { this.ensure(); this.map = {}; this.restoreInto(o); this.save(); this.changed("all"); },
    snapshot() { return Object.assign({}, this.ensure()); },
    changed(g) {
        try { if (g === "terminal" || g === "all") { mainApp.terminal.cw = 0; mainApp.terminal._pw = null; mainApp.terminal._twc = null; } } catch (e) { ErrLog.note("TextScale.changed:201", e); }
        try { clearFontCache(); } catch (e) { ErrLog.note("TextScale.changed:202", e); }
        try { Marquee.flush(); } catch (e) { ErrLog.note("TextScale.changed:203", e); }
		try { mainApp.terminal.reflow(); } catch (e) { ErrLog.note("TextScale.changed:204", e); }
        Paint.all();
    }
};
