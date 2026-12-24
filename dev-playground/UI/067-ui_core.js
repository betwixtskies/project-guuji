
const UI = {
    quiet: true,
    aa: (function () { let v = window.GetProperty("Ui.AA", ""); return (v === "" || v == null) ? null : !!v; })(),
    aaOn() { return this.aa === null ? R.isD2D : !!this.aa; },
    sm() { return (this.aaOn() || R.isD2D) ? 4 : 0; },
    panel()  { return withAlpha(AppState.colors.panelBg, BgArt.isActive() ? 130 : 255); },
    rest()   { return withAlpha(AppState.colors.text, 9); },
    hover()  { return withAlpha(AppState.colors.text, 18); },
    hair()   { return Borders.on() ? Borders.col() : withAlpha(AppState.colors.border, 110); },
    pill(gr, x, y, w, h, r, st) {
        let c = AppState.colors;
        if (!this.quiet) { roundBox(gr, x, y, w, h, r, st === "on" ? COL_ACTIVE : 0, st === "on" ? c.accent : c.border); return; }
        if (st === "on") roundBox(gr, x, y, w, h, r, COL_ACTIVE, withAlpha(c.accent, 150));
        else if (st === "danger") roundBox(gr, x, y, w, h, r, withAlpha(c.toriiRed, 28), 0);
        else roundBox(gr, x, y, w, h, r, st === "hover" ? this.hover() : this.rest(), 0);
    }
};
const Borders = {
    w: 1, a: 210, k: 35, rad: 1,
    load() {
        try {
            let s = JSON.parse(window.GetProperty("Ui.Borders", "{}"));
            if (s && typeof s === "object") {
                this.w = Math.round(ART1_clampNum(s.w, 0, 3, 1) * 4) / 4;
                this.a = Math.round(ART1_clampNum(s.a, 0, 255, 210));
                this.k = Math.round(ART1_clampNum(s.k, 0, 100, 35));
                this.rad = Math.round(ART1_clampNum(s.rad, 0, 1.5, 1) * 100) / 100;
            }
        } catch (e) { ErrLog.note("Borders.load:5239", e); }
    },
    save() { try { window.SetProperty("Ui.Borders", JSON.stringify({ w: this.w, a: this.a, k: this.k, rad: this.rad })); } catch (e) { ErrLog.note("Borders.save:5241", e); } },
    reset() { this.w = 1; this.a = 210; this.k = 35; this.rad = 1; this.save(); },
    on() { return this.w > 0 && this.a > 0; },
    col() { let c = AppState.colors; return withAlpha(mixCol(c.border, c.text, this.k / 100 * 0.6), this.a); }
};
Borders.load();
function bdr() { return Borders.on() ? Borders.col() : 0; }
function bdw(n) { return n * (Borders.on() ? Borders.w : 1); }
