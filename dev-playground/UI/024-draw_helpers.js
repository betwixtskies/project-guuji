
const DT_CENTRE_ELLIPSIS = 0x8000 | 0x800 | 0x20 | 0x4 | 0x1;
const CENTRE_LIST_TEXT = true;
const CENTRE_RIGHT_INFO = true;
const CENTRE_TITLE_COL = false;

function roundBox(gr, x, y, w, h, r, fill, line, lw) { lw = lw || 1; r = Math.round(r * Borders.rad);
    if (UI.quiet) {
        let c = AppState.colors;
        if (line === c.border) {
            if (Borders.on()) { line = Borders.col(); lw = lw * Borders.w; }
            else { if (!fill) { if (w > 220 && h > 60) return; fill = UI.rest(); } line = 0; }
        } else if (fill === COL_HEADER && line === c.accent) line = 0;
        else if (fill === COL_ACTIVE && line === c.accent) line = withAlpha(c.accent, 150);
    }
    try {
        let bw = line ? w - lw : w, bh = line ? h - lw : h;
        let rr = Math.max(0, Math.min(r, Math.floor(Math.min(bw, bh) / 2)));
        gr.SetSmoothingMode(UI.sm());
        if (fill) { if (rr >= 1) gr.FillRoundRect(x, y, w, h, rr, rr, fill); else gr.FillSolidRect(x, y, w, h, fill); }
        if (line) { if (rr >= 1) gr.DrawRoundRect(x + lw / 2, y + lw / 2, w - lw, h - lw, rr, rr, lw, line); else gr.DrawRect(x, y, w, h, 1, line); }
        gr.SetSmoothingMode(0);
    } catch (e) { ErrLog.note("roundBox:1780", e);
        try { gr.SetSmoothingMode(0); } catch (e2) { ErrLog.note("roundBox:1781", e2); }
        if (fill) gr.FillSolidRect(x, y, w, h, fill);
        if (line) gr.DrawRect(x, y, w, h, 1, line);
    }
}
function withAlpha(col, a) { return ((a & 255) << 24) | (col & 0x00ffffff); }
function easeOut(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }
function clamp01(v) { return Math.max(0, Math.min(1, v)); }
function wrap01(v) { return ((v % 1) + 1) % 1; }

function mixCol(c1, c2, t) {
    return lerpColor([(c1 >> 16) & 255, (c1 >> 8) & 255, c1 & 255], [(c2 >> 16) & 255, (c2 >> 8) & 255, c2 & 255], t);
}

function termAlpha() { return Math.max(0, Math.min(255, Math.round(255 * AppState.termOpacity))); }

function paintCanvasSlice(gr, x, y, w, h) {
    if (w <= 0 || h <= 0) return;
    gr.FillSolidRect(x, y, w, h, AppState.colors.bg);
    BgArt.drawRect(gr, x, y, w, h);
}

function invalidateTermBackdrop() { AppState.termBackdropDirty = true; try { PopupGlass.invalidate(); } catch (e) { ErrLog.note("invalidateTermBackdrop:1803", e); } }
function buildTermBackdrop() {
    let w = AppState.w, h = AppState.h;
    if (w <= 0 || h <= 0) return null;
    let img = null, g = null;
    try {
        img = R.CreateImage(w, h);
        g = img.GetGraphics();
        TextQ.apply(g, false);
        g.FillSolidRect(0, 0, w, h, AppState.colors.bg);
        BgArt.drawRect(g, 0, 0, w, h);
        AppState.offscreenRender = true;
        try { mainApp.drawPanels(g, true); } finally { AppState.offscreenRender = false; }
        g.FillSolidRect(0, 0, w, h, withAlpha(COL_TERM_BG_RGB, termAlpha()));
        img.ReleaseGraphics(g); g = null;
    } catch (e) { ErrLog.note("buildTermBackdrop:1818", e);
        if (img && g) { try { img.ReleaseGraphics(g); } catch (e2) { ErrLog.note("buildTermBackdrop:1819", e2); } }
        if (img) { try { img.Dispose(); } catch (e3) { ErrLog.note("buildTermBackdrop:1820", e3); } img = null; }
    }
    return img;
}
