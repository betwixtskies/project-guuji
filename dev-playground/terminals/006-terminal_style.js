const TermStyle = {
    font: TERM_DEFAULT_FONT, fit: 1, fitOn: false, look: "restrained", loaded: false, cursorBlock: false, cursorBlink: true, selInline: true,
    cols: { pink: [255, 120, 170], text: [235, 225, 235], log: [220, 210, 220], gold: [235, 185, 75], white: [255, 255, 255], bg: [15, 8, 14] },
    slots: [["pink", "Accent"], ["text", "Main text"], ["log", "Output"], ["gold", "Gold"], ["white", "Bright"], ["bg", "Back"]],
    presets: {
        Sakura: { pink: [255, 120, 170], text: [235, 225, 235], log: [220, 210, 220], gold: [235, 185, 75], white: [255, 255, 255], bg: [15, 8, 14] },
        Torii: { pink: [225, 55, 75], text: [240, 228, 220], log: [230, 215, 210], gold: [235, 185, 75], white: [255, 250, 245], bg: [18, 6, 6] },
        Ink: { pink: [140, 200, 255], text: [220, 225, 235], log: [205, 212, 225], gold: [255, 220, 140], white: [255, 255, 255], bg: [8, 10, 16] },
        Moss: { pink: [140, 220, 150], text: [225, 235, 220], log: [210, 225, 212], gold: [230, 200, 110], white: [255, 255, 255], bg: [10, 16, 11] },
        Paper: { pink: [165, 35, 85], text: [24, 18, 22], log: [42, 34, 38], gold: [140, 82, 10], white: [0, 0, 0], bg: [248, 242, 236] }
    },
    shownFont() { return this.font || SYS_MONO; },
    faceName() {
        this.ensure();
        let f = (this.font && this.font !== SYS_MONO) ? this.font : "Consolas"; return FontProbe.installed(f) ? f : "Consolas";
    },
    shortName() { let f = this.shownFont(); if (f === SYS_MONO) return "Consolas"; return FontProbe.installed(f) ? f : f + " (missing)"; },
    colOf(k) { return RGB(this.cols[k][0], this.cols[k][1], this.cols[k][2]); },
    toggleLook() { this.look = this.look === "classic" ? "restrained" : "classic"; this.save(); },
    toggleCursor() { this.cursorBlock = !this.cursorBlock; this.save(); },
    toggleBlink() { this.cursorBlink = !this.cursorBlink; this.save(); },
    labelCol(ec) { return this.look === "restrained" ? withAlpha(COL_TERM_TEXT, 170) : ec; },
    headCol(ec, v) { if (this.look !== "restrained") return ec; return /^\s*-+\s*$/.test(String(v)) ? withAlpha(COL_TERM_TEXT, 110) : COL_TERM_GOLD; },
    roleCol(k) { return (this.look === "restrained" && k === "pink") ? COL_TERM_TEXT : this.colOf(k); },
    heading() { return this.look === "restrained" ? COL_TERM_GOLD : COL_TERM_PINK; },
    presetName() { let c = this.cols; for (let k in this.presets) { let p = this.presets[k]; if (Object.keys(p).every(x => p[x].every((v, i) => v === c[x][i]))) return k; } return "Custom"; },
    lum(c) { let f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); },
    contrast(a, b) { let x = this.lum(a), y = this.lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); },
    rate(r) { return r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA large" : "fails"; },
    dimText(a) { return this.isLight() ? withAlpha(COL_TERM_TEXT, Math.round(a + (255 - a) * 0.35)) : withAlpha(COL_TERM_TEXT, a); },
    badge() { let s = this.shortName(); return s.indexOf("(missing)") >= 0 ? s : s.split(" ")[0] + " " + FONT_SPEC.Terminal[1]; },
    isLight() { let c = this.cols.bg; return (0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]) > 140; },
    artTone(col) { if (AsciiCfg.colour && AsciiCfg.colour !== "gradient") return AsciiUI.solid(col); // gosh who even uses light mode
        if (!this.isLight()) return col;
        let r = (col >> 16) & 255, g = (col >> 8) & 255, b = col & 255;
        return RGB(Math.round(r * 0.25 + 120 * 0.75), Math.round(g * 0.25 + 20 * 0.75), Math.round(b * 0.25 + 70 * 0.75));
    },
    ensure() {
        if (this.loaded) return;
        this.loaded = true;
        let o = {};
        try { o = JSON.parse(window.GetProperty("Term.Style", "{}")) || {}; } catch (e) { ErrLog.note("TermStyle.ensure:272", e); }
        if (typeof o.font === "string" && TERM_FONTS.indexOf(o.font) >= 0) this.font = o.font;
        if (typeof o.fitOn === "boolean" && o.v === 2) this.fitOn = o.fitOn; if (o.look === "classic" || o.look === "restrained") this.look = o.look;
        if (o.cursor === "block" || o.cursor === "bar") this.cursorBlock = o.cursor === "block";
        if (typeof o.blink === "boolean") this.cursorBlink = o.blink;
        if (typeof o.selInline === "boolean") this.selInline = o.selInline;
        if (o.cols && typeof o.cols === "object") Object.keys(this.cols).forEach(k => {
            let v = o.cols[k];
            if (Array.isArray(v) && v.length === 3) this.cols[k] = v.map(n => Math.max(0, Math.min(255, Math.round(+n) || 0)));
        });
        this.apply();
    },
    cycle(dir) {
        let idx = TERM_FONTS.indexOf(this.shownFont());
        let next = idx < 0 ? TERM_FONTS[0] : TERM_FONTS[(idx + dir + TERM_FONTS.length) % TERM_FONTS.length];
        this.setFont(next);
    },
    setFont(name) {
        if (!name || TERM_FONTS.indexOf(name) < 0) return;
        this.font = name;
        this.save();
        this.refresh();
    },
    refresh() {
        this.fit = 1;
        clearFontCache();
        let t = mainApp.terminal;
        if (t) { t.cw = 0; t._pw = null; t._twc = null; try { t.reflow(); } catch (e) { ErrLog.note("TermStyle.refresh:299", e); } }
        Paint.all();
    },
    setColour(k, rgb) {
        this.cols[k] = rgb.slice();
        this.save(); this.apply();
    },
    preset(name) {
        if (!this.presets[name]) return;
        this.cols = JSON.parse(JSON.stringify(this.presets[name]));
        this.save(); this.apply();
    },
    reset() {
        this.font = TERM_DEFAULT_FONT; this.fitOn = false;
        this.cols = JSON.parse(JSON.stringify(this.presets.Sakura));
        this.save(); this.apply(); this.refresh();
    },
    apply() {
        let c = this.cols, rgb = k => RGB(c[k][0], c[k][1], c[k][2]);
        COL_TERM_PINK = rgb("pink"); COL_TERM_TEXT = rgb("text"); COL_TERM_LOG = rgb("log");
        COL_TERM_GOLD = rgb("gold"); COL_TERM_WHITE = rgb("white");
        COL_TERM_BG_RGB = rgb("bg"); COL_TERM_BG = withAlpha(COL_TERM_BG_RGB, 240);
        COL_TERM_SEL = withAlpha(COL_TERM_PINK, 95);
        invalidateTermBackdrop();
    },
    save() {
        try { window.SetProperty("Term.Style", JSON.stringify({ v: 2, look: this.look, font: this.font, fitOn: this.fitOn, cols: this.cols, cursor: this.cursorBlock ? "block" : "bar", blink: this.cursorBlink, selInline: this.selInline })); } catch (e) { ErrLog.note("TermStyle.save:325", e); }
    },
    calib(gr, cw) {
        this.ensure();
        let TS = TextScale.get("terminal"), base = FONT_SPEC.Terminal[1];
        let ck = TextScale.get("terminal") + "|" + this.fit + "|" + this.faceName() + "|" + AppState.w; if (ck !== this._cwKey) { this._cwKey = ck; return true; } if (!this.fitOn || this.faceName() === "Consolas") return this.setFit(1);
        let sizeNow = Math.max(6, Math.min(96, Math.round(base * TS * this.fit)));
        let wDef = this.defWidth(gr, Math.max(6, Math.round(base * TS)));
        if (!(cw > 0) || !(wDef > 0)) return false;
        return this.setFit((wDef * sizeNow / cw) / (base * TS));
    },
    defWidth(gr, size) {
        if (!this._dw || this._dw.size !== size || this._dw.mode !== TextQ.mode) {
            if (this._dw && this._dw.f) { try { this._dw.f.Dispose(); } catch (e) { ErrLog.note("TermStyle.defWidth:338", e); } }
            let f = R.Font("Consolas", size, 0);
            this._dw = { size: size, mode: TextQ.mode, f: f, w: this.metricW(f, gr) };
        }
        return this._dw.w;
    },
    _mg: null,
    metricW(f, gr) {
        try {
            if (!this._mg) this._mg = R.CreateImage(1, 1).GetGraphics();
            try { this._mg.SetTextRenderingHint(TextQ.hint(true)); } catch (e) { ErrLog.note("TermStyle.metricW:348", e); }
            let w = this._mg.CalcTextWidth("W".repeat(100), f) / 100;
            if (w > 0) return w;
        } catch (e) { ErrLog.note("TermStyle.metricW:351", e); }
        return gr.CalcTextWidth("W".repeat(100), f) / 100;
    },
    setFit(v) {
        v = Math.max(0.4, Math.min(2.5, v));
        if (Math.abs(v - this.fit) < 0.01) return false;
        this.fit = v;
        clearFontCache();
        return true;
    }
};
