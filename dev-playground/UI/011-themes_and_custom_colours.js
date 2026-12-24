
const THEMES_BASE = JSON.parse(JSON.stringify(THEMES));
const COLOUR_KEYS = {
    bg: "canvas (window background)", panelBg: "panel fill", text: "main text", textSub: "secondary text",
    accent: "accent / active items", accentHover: "accent hover", border: "outlines / panel bounds",
    scrollbar: "scrollbar handle", gold: "headings / highlights", toriiRed: "danger buttons"
};
const COLOUR_ALIASES = { canvas: "bg", background: "bg", panel: "panelBg", panelbg: "panelBg", sub: "textSub", subtext: "textSub",
    hover: "accentHover", outline: "border", outlines: "border", bounds: "border", bound: "border", frame: "border",
    scroll: "scrollbar", red: "toriiRed", torii: "toriiRed", danger: "toriiRed", highlight: "accent" };

function parseColour(s) {
    s = String(s || "").trim().replace(/^#/, "");
    let m = /^([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(s);
    if (m) {
        if (s.length === 3) s = s.replace(/./g, ch => ch + ch);
        return [parseInt(s.substr(0, 2), 16), parseInt(s.substr(2, 2), 16), parseInt(s.substr(4, 2), 16)];
    }
    m = /^(\d{1,3})\s*[, ]\s*(\d{1,3})\s*[, ]\s*(\d{1,3})$/.exec(s);
    if (m && +m[1] < 256 && +m[2] < 256 && +m[3] < 256) return [+m[1], +m[2], +m[3]];
    return null;
}
function toHex(c) { return "#" + c.map(v => ("0" + v.toString(16)).slice(-2)).join(""); }

const AutoAccent = {
    on: false, hsl: null,
    load() {
        try { this.on = !!window.GetProperty("Theme.AutoAccent", false); } catch (e) { ErrLog.note("AutoAccent.load:578", e); }
        try { let s = JSON.parse(window.GetProperty("Theme.AutoAccentHsl", "null")); if (s && s.length === 3) this.hsl = s; } catch (e) { ErrLog.note("AutoAccent.load:579", e); }
    },
    save() {
        try { window.SetProperty("Theme.AutoAccent", this.on); window.SetProperty("Theme.AutoAccentHsl", JSON.stringify(this.hsl)); } catch (e) { ErrLog.note("AutoAccent.save:582", e); }
    },
    toHsl(r, g, b) {
        r /= 255; g /= 255; b /= 255;
        let mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
        if (d > 0) {
            s = d / (1 - Math.abs(2 * l - 1));
            if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
            h *= 60; if (h < 0) h += 360;
        }
        return [h, s, l];
    },
    toRgb(h, s, l) {
        let k = n => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
        let f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
        return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
    },
    pick(img) {
        if (!img || typeof img.GetColourScheme !== "function") return null;
        let small = null, list = null;
        try { small = img.Resize(48, 48); list = (small || img).GetColourScheme(8); } catch (e) { ErrLog.note("AutoAccent.pick:602", e); list = null; }
        if (small) { try { small.Dispose(); } catch (e) { ErrLog.note("AutoAccent.pick:603", e); } }
        if (!list || !list.length) return null;
        let best = null, bs = -1;
        for (let i = 0; i < list.length; i++) {
            let v = list[i];
            if (typeof v !== "number") continue;
            let hsl = this.toHsl((v >> 16) & 255, (v >> 8) & 255, v & 255);
            if (hsl[2] < 0.1 || hsl[2] > 0.93 || hsl[1] < 0.18) continue;
            let sc = hsl[1] * 0.75 + (1 - i / list.length) * 0.25;
            if (sc > bs) { bs = sc; best = hsl; }
        }
        return best;
    },
    overlay(m) {
        if (!this.on || !this.hsl) return;
        let h = this.hsl[0], s = Math.max(0.45, Math.min(0.9, this.hsl[1])), L = this.hsl[2];
        L = m === "Light" ? Math.max(0.33, Math.min(0.45, L)) : Math.max(0.55, Math.min(0.7, L));
        let a = this.toRgb(h, s, L), b = this.toRgb(h, s, Math.max(0, Math.min(1, L + (m === "Light" ? -0.08 : 0.08))));
        THEMES[m].accent = RGB(a[0], a[1], a[2]);
        THEMES[m].accentHover = RGB(b[0], b[1], b[2]);
        let dk = m === "Dark", ov = ThemeCustom.o[m];
        let mk = (hh, ss, ll) => { let q = this.toRgb(((hh % 360) + 360) % 360, Math.max(0, Math.min(1, ss)), Math.max(0, Math.min(1, ll))); return RGB(q[0], q[1], q[2]); };
        if (!ov.gold)      THEMES[m].gold      = mk(h + 35, s + 0.1, dk ? 0.64 : 0.40);   // change 35 to shift the heading hue
        if (!ov.textSub)   THEMES[m].textSub   = mk(h, 0.22, dk ? 0.70 : 0.42);
        if (!ov.border)    THEMES[m].border    = mk(h, 0.30, dk ? 0.20 : 0.90);
        if (!ov.scrollbar) THEMES[m].scrollbar = mk(h, 0.35, dk ? 0.30 : 0.75);
    },
    setOn(v) {
        this.on = !!v; this.save();
        ThemeCustom.apply();
        refreshDerivedColours(); invalidateTermBackdrop();
        if (this.on) this.update();
        Paint.all();
    },
    update() {
        if (!this.on) return false;
        let hsl = this.pick(AppState.art);
        if (!hsl) return false;
        this.hsl = hsl; this.save();
        ThemeCustom.apply(); refreshDerivedColours(); invalidateTermBackdrop(); Paint.all();
        return true;
    }
};
const ThemeCustom = {
    o: { Light: {}, Dark: {} },
    load() { try { this.o = this.clean(JSON.parse(window.GetProperty("Theme.Custom", "{}"))); } catch (e) { ErrLog.note("ThemeCustom.load:648", e); } },
    save() { try { window.SetProperty("Theme.Custom", JSON.stringify(this.o)); } catch (e) { ErrLog.note("ThemeCustom.save:649", e); } },
    clean(src) {
        let out = { Light: {}, Dark: {} };
        ["Light", "Dark"].forEach(m => {
            let s = src && src[m];
            if (!s || typeof s !== "object") return;
            Object.keys(THEMES_BASE[m]).forEach(k => { let c = typeof s[k] === "string" ? parseColour(s[k]) : null; if (c) out[m][k] = toHex(c); });
        });
        return out;
    },
    apply() {
        ["Light", "Dark"].forEach(m => {
            Object.keys(THEMES_BASE[m]).forEach(k => { THEMES[m][k] = THEMES_BASE[m][k]; });
            Object.keys(this.o[m]).forEach(k => { let c = parseColour(this.o[m][k]); if (c) THEMES[m][k] = RGB(c[0], c[1], c[2]); });
            AutoAccent.overlay(m);
        });
    },
    restore(src) { this.o = this.clean(src); this.save(); this.apply(); invalidateTermBackdrop(); Paint.all(); },
    set(m, k, rgb) { if (k === "accent" && AutoAccent.on) { AutoAccent.on = false; AutoAccent.save(); } this.o[m][k] = toHex(rgb); this.save(); this.apply(); invalidateTermBackdrop(); Paint.all(); },
    reset(m, k) { if (k) delete this.o[m][k]; else this.o[m] = {}; this.save(); this.apply(); invalidateTermBackdrop(); Paint.all(); },
    count(m) { return Object.keys(this.o[m]).length; }
};
function refreshDerivedColours() {
    let ov = ThemeCustom.o[AppState.themeMode === "Light" ? "Light" : "Dark"];
    if (ov.accent || (AutoAccent.on && AutoAccent.hsl)) { COL_ACTIVE = withAlpha(AppState.colors.accent, 40); COL_HEADER = withAlpha(AppState.colors.accent, 20); }
    else { COL_ACTIVE = RGBA(232, 82, 138, 40); COL_HEADER = RGBA(232, 82, 138, 20); }
}
function snapColours() { return JSON.parse(JSON.stringify(ThemeCustom.o)); }
function coloursSummary(c) {
    if (!c) return "-";
    let l = c.Light ? Object.keys(c.Light).length : 0, d = c.Dark ? Object.keys(c.Dark).length : 0;
    return (l + d) ? d + " dark / " + l + " light overrides" : "defaults";
}
