
//
class ColourWheelPopup {
    constructor() {
        this.open = false; this.positioned = false;
        this.x = 0; this.y = 0; this.w = 290; this.h = 372;
        this.drag = null; this.mode = "";
        this.hVal = 0; this.sVal = 0.8; this.vVal = 1;
        this.origRgb = [255, 255, 255];
        this.title = "Pick Colour"; this.onPick = null;
        this._wheelImg = null; this._wheelSize = 0;
    }
    repaint() { Paint.rect(this.x - 4, this.y - 4, this.w + 8, this.h + 8); }
    clampPos() {
        this.w = Math.min(290, Math.max(230, AppState.w - 24));
        this.h = Math.min(372, Math.max(260, AppState.h - 24));
        if (!this.positioned && AppState.w > 0 && AppState.h > 0) {
            this.x = Math.round((AppState.w - this.w) / 2);
            this.y = Math.round((AppState.h - this.h) / 2);
            this.positioned = true;
        }
        this.x = Math.max(8, Math.min(Math.max(8, AppState.w - this.w - 8), this.x));
        this.y = Math.max(8, Math.min(Math.max(8, AppState.h - this.h - 8), this.y));
    }
    setRgb(r, g, b) {
        let mx = Math.max(r, g, b) / 255, mn = Math.min(r, g, b) / 255, d = mx - mn;
        this.vVal = mx;
        this.sVal = mx > 0 ? d / mx : 0;
        if (d > 0) {
            let rn = r / 255, gn = g / 255, bn = b / 255;
            let h = mx === rn ? ((gn - bn) / d) % 6 : (mx === gn ? (bn - rn) / d + 2 : (rn - gn) / d + 4);
            this.hVal = ((h * 60) + 360) % 360;
        } else this.hVal = 0;
    }
    drawSample(gr, L, bdrCol) {
        let sk = this.slotKey, s = L && L.sample;
        if (!sk || !s) return;
        let rgb = this.rgb(), cols = TermStyle.cols;
        let bgRgb = sk === "bg" ? rgb : cols.bg, fgRgb = sk === "bg" ? cols.text : rgb;
        let ratio = TermStyle.contrast(bgRgb, fgRgb);
        roundBox(gr, s.x, s.y, s.w, s.h, 6, RGB(bgRgb[0], bgRgb[1], bgRgb[2]), bdrCol, 1);
        gr.GdiDrawText("Sample text 123", FONTS.Small, RGB(fgRgb[0], fgRgb[1], fgRgb[2]), s.x + 8, s.y, s.w - 110, s.h, DT_ELLIPSIS_VCENTER);
        gr.GdiDrawText(ratio.toFixed(1) + ":1  " + TermStyle.rate(ratio), FONTS.Small, AppState.terminalOpen ? COL_TERM_TEXT : AppState.colors.text, s.x + s.w - 102, s.y, 96, s.h, DT_CENTRE_ELLIPSIS);
    }
show(curArgb, title, onPick) {
        this.slotKey = this._nextSlot || null; this._nextSlot = null;
        let r = (curArgb >> 16) & 255, g = (curArgb >> 8) & 255, b = curArgb & 255;
        this.origRgb = [r, g, b];
        this.setRgb(r, g, b);
        this.title = title || "Pick Colour";
        this.onPick = onPick || null;
        this.open = true; this.drag = null; this.mode = "";
        this.clampPos();
        if (!AppState.terminalOpen) PopupMgr.onOpen(this);
        Paint.all();
    }
    close() {
        if (!this.open) return;
        this.open = false; this.drag = null; this.mode = "";
        if (!AppState.terminalOpen) PopupMgr.onClose(this);
        Paint.all();
    }
    rgb() {
        let c = hsvToRgb(this.hVal, this.sVal, this.vVal);
        return [(c >> 16) & 255, (c >> 8) & 255, c & 255];
    }
    ensureWheel(size) {
        if (this._wheelImg && this._wheelSize === size) return this._wheelImg;
        if (this._wheelImg) { try { this._wheelImg.Dispose(); } catch (e) { ErrLog.note("ColourWheelPopup.ensureWheel:27986", e); } this._wheelImg = null; }
        let img = null, g = null;
        try {
            img = R.CreateImage(size, size);
            g = img.GetGraphics();
            let cx = size / 2, cy = size / 2, rad = size / 2 - 2;
            for (let y = 0; y < size; y++) {
                for (let x = 0; x < size; x++) {
                    let dx = x - cx, dy = y - cy, dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist <= rad) {
                        let ang = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
                        g.FillSolidRect(x, y, 1, 1, hsvToRgb(ang, dist / rad, 1));
                    }
                }
            }
            img.ReleaseGraphics(g); g = null;
        } catch (e) { ErrLog.note("ColourWheelPopup.ensureWheel:28002", e);
            if (img && g) { try { img.ReleaseGraphics(g); } catch (e2) { ErrLog.note("ColourWheelPopup.ensureWheel:28003", e2); } }
            if (img) { try { img.Dispose(); } catch (e3) { ErrLog.note("ColourWheelPopup.ensureWheel:28004", e3); } img = null; }
        }
        this._wheelImg = img; this._wheelSize = size;
        return img;
    }
    layout() {
        this.clampPos();
        let p = 14, headH = 28, wh = Math.min(184, this.w - p * 2 - 34);
        let wx = this.x + p, wy = this.y + p + headH + 8;
        let vx = wx + wh + 14, vy = wy, vw = 16, vh = wh;
        let iy = wy + wh + 12, ih = 26;
        let py = iy + ih + 36, ph = 26, bw = Math.floor((this.w - p * 2 - 12) / 3);
        return {
            p: p, headY: this.y + p, headH: headH,
            close: { x: this.x + this.w - p - 24, y: this.y + p + 2, w: 24, h: 24 },
            wheel: { x: wx, y: wy, w: wh, h: wh, cx: wx + wh / 2, cy: wy + wh / 2, r: wh / 2 - 2 },
            val: { x: vx, y: vy, w: vw, h: vh },
            input: { x: this.x + p, y: iy, w: this.w - p * 2, h: ih },
            sample: { x: this.x + p, y: iy + ih + 6, w: this.w - p * 2, h: 24 },
            reset: { x: this.x + p, y: py, w: bw, h: ph },
            cancel: { x: this.x + p + bw + 6, y: py, w: bw, h: ph },
            ok: { x: this.x + p + (bw + 6) * 2, y: py, w: bw, h: ph }
        };
    }
    draw(gr) {
        if (!this.open) return;
        let L = this.layout(), c = AppState.colors;
        let bg = AppState.terminalOpen ? withAlpha(COL_TERM_BG_RGB, 245) : c.panelBg;
        let bdrCol = AppState.terminalOpen ? COL_TERM_PINK : c.border;
        let txtCol = AppState.terminalOpen ? COL_TERM_TEXT : c.text;
        let accCol = AppState.terminalOpen ? COL_TERM_PINK : c.accent;
        if (AppState.terminalOpen) roundBox(gr, this.x, this.y, this.w, this.h, 14, bg, bdrCol, 1.5);
        else PopupGlass.drawRounded(gr, this.x, this.y, this.w, this.h, 14, bg, bdrCol, 235);
        TextQ.apply(gr, true);
        gr.GdiDrawText(this.title, FONTS.Bold, AppState.terminalOpen ? COL_TERM_GOLD : c.gold, this.x + L.p, L.headY, L.close.x - this.x - L.p - 6, L.headH, DT_ELLIPSIS_VCENTER);
        roundBox(gr, L.close.x, L.close.y, L.close.w, L.close.h, 7, withAlpha(c.toriiRed, 28), c.toriiRed);
        gr.GdiDrawText("\u00D7", FONTS.Bold, c.toriiRed, L.close.x, L.close.y, L.close.w, L.close.h, DT_CENTRE_ELLIPSIS);

        let wImg = this.ensureWheel(L.wheel.w);
        if (wImg) gr.DrawImage(wImg, L.wheel.x, L.wheel.y, L.wheel.w, L.wheel.h, 0, 0, wImg.Width, wImg.Height, 0, 255);
        let rad = this.hVal * Math.PI / 180, px = L.wheel.cx + Math.cos(rad) * this.sVal * L.wheel.r, py = L.wheel.cy + Math.sin(rad) * this.sVal * L.wheel.r;
        try { gr.SetSmoothingMode(4); } catch (e) { ErrLog.note("ColourWheelPopup.draw:28045", e); }
        gr.DrawEllipse(L.wheel.cx - L.wheel.r, L.wheel.cy - L.wheel.r, L.wheel.r * 2, L.wheel.r * 2, 1, bdrCol);
        gr.DrawEllipse(px - 5, py - 5, 10, 10, 2, RGB(255, 255, 255));
        gr.DrawEllipse(px - 6, py - 6, 12, 12, 1, RGB(0, 0, 0));
        try { gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("ColourWheelPopup.draw:28049", e); }

        for (let i = 0; i < L.val.h; i++) {
            let v = 1 - i / Math.max(1, L.val.h - 1);
            gr.FillSolidRect(L.val.x, L.val.y + i, L.val.w, 1, hsvToRgb(this.hVal, this.sVal, v));
        }
        gr.DrawRect(L.val.x, L.val.y, L.val.w, L.val.h, 1, bdrCol);
        let vy = L.val.y + Math.round((1 - this.vVal) * (L.val.h - 1));
        gr.FillSolidRect(L.val.x - 2, vy - 2, L.val.w + 4, 4, RGB(255, 255, 255));
        gr.DrawRect(L.val.x - 2, vy - 2, L.val.w + 4, 4, 1, RGB(0, 0, 0));

        let rgb = this.rgb(), curCol = RGB(rgb[0], rgb[1], rgb[2]);
        roundBox(gr, L.input.x, L.input.y, L.input.w, L.input.h, 7, withAlpha(txtCol, 12), bdrCol);
        roundBox(gr, L.input.x + 3, L.input.y + 3, 22, L.input.h - 6, 5, curCol, bdrCol);
        gr.GdiDrawText(toHex(rgb) + "   \u2022   " + rgb.join(", "), FONTS.Small, txtCol, L.input.x + 32, L.input.y, L.input.w - 38, L.input.h, DT_ELLIPSIS_VCENTER);

        this.drawSample(gr, L, bdrCol); roundBox(gr, L.reset.x, L.reset.y, L.reset.w, L.reset.h, 7, withAlpha(c.gold, 28), c.gold);
        gr.GdiDrawText("Reset", FONTS.Small, c.gold, L.reset.x, L.reset.y, L.reset.w, L.reset.h, DT_CENTRE_ELLIPSIS);
        roundBox(gr, L.cancel.x, L.cancel.y, L.cancel.w, L.cancel.h, 7, 0, bdrCol);
        gr.GdiDrawText("Cancel", FONTS.Small, txtCol, L.cancel.x, L.cancel.y, L.cancel.w, L.cancel.h, DT_CENTRE_ELLIPSIS);
        roundBox(gr, L.ok.x, L.ok.y, L.ok.w, L.ok.h, 7, COL_ACTIVE, accCol);
        gr.GdiDrawText("OK", FONTS.Small, accCol, L.ok.x, L.ok.y, L.ok.w, L.ok.h, DT_CENTRE_ELLIPSIS);
    }
    updateWheel(x, y, L) {
        let dx = x - L.wheel.cx, dy = y - L.wheel.cy;
        this.hVal = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
        this.sVal = Math.min(1, Math.sqrt(dx * dx + dy * dy) / Math.max(1, L.wheel.r));
        this.repaint();
    }
    updateVal(y, L) {
        this.vVal = clamp01(1 - (y - L.val.y) / Math.max(1, L.val.h - 1));
        this.repaint();
    }
    promptInput() {
        let rgb = this.rgb();
        let ans = "";
        try { ans = utils.InputBox(window.ID, "Enter hex (#rrggbb) or RGB (r, g, b):", this.title, toHex(rgb), true); }
        catch (e) { ErrLog.note("ColourWheelPopup.promptInput:28086", e); return; }
        let parsed = parseColour(ans);
        if (parsed) {
            this.setRgb(parsed[0], parsed[1], parsed[2]);
            this.repaint();
        }
    }
    checkDown(x, y) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        let L = this.layout();
        if (pointInRect(x, y, L.close.x, L.close.y, L.close.w, L.close.h) || pointInRect(x, y, L.cancel.x, L.cancel.y, L.cancel.w, L.cancel.h)) { this.close(); return true; }
        if (pointInRect(x, y, L.reset.x, L.reset.y, L.reset.w, L.reset.h)) { this.setRgb(this.origRgb[0], this.origRgb[1], this.origRgb[2]); this.repaint(); return true; }
        if (pointInRect(x, y, L.ok.x, L.ok.y, L.ok.w, L.ok.h)) {
            let fn = this.onPick, rgb = this.rgb();
            this.close();
            if (fn) fn(rgb);
            return true;
        }
        if (pointInRect(x, y, L.input.x, L.input.y, L.input.w, L.input.h)) { this.promptInput(); return true; }
        if (y < L.headY + L.headH) { this.drag = { x0: x, y0: y, bx0: this.x, by0: this.y }; return true; }
        if (pointInRect(x, y, L.wheel.x, L.wheel.y, L.wheel.w, L.wheel.h)) { this.mode = "wheel"; this.updateWheel(x, y, L); return true; }
        if (pointInRect(x, y, L.val.x - 4, L.val.y - 4, L.val.w + 8, L.val.h + 8)) { this.mode = "val"; this.updateVal(y, L); return true; }
        return true;
    }
    checkMove(x, y) {
        if (!this.open) return false;
        if (this.drag) {
            let ox = this.x, oy = this.y;
            this.x = this.drag.bx0 + (x - this.drag.x0); this.y = this.drag.by0 + (y - this.drag.y0);
            this.clampPos();
            let ux = Math.min(ox, this.x) - 6, uy = Math.min(oy, this.y) - 6;
            Paint.rect(ux, uy, Math.max(ox, this.x) + this.w + 12 - ux, Math.max(oy, this.y) + this.h + 12 - uy);
            return true;
        }
        if (this.mode === "wheel") { this.updateWheel(x, y, this.layout()); return true; }
        if (this.mode === "val") { this.updateVal(y, this.layout()); return true; }
        return pointInRect(x, y, this.x, this.y, this.w, this.h);
    }
    checkUp() { this.drag = null; this.mode = ""; }
    wheel() { return this.open; }
}
