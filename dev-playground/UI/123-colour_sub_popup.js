
class ColourSubPopup {
    constructor(parent) {
        this.parent = parent;
        this.open = false;
        this.positioned = false;
        this.x = 0; this.y = 0; this.w = 340; this.h = 460;
        this.drag = null;
        this.hoverIdx = -1;
        this.confirmResetUntil = 0;
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
        this.keys = Object.keys(COLOUR_KEYS);
    }
    repaint() { Paint.rect(this.x - 4, this.y - 4, this.w + 8, this.h + 8); }
    clampPos() {
        this.w = Math.min(340, Math.max(240, AppState.w - 24));
        this.h = Math.min(470, Math.max(180, AppState.h - 32));
        if (!this.positioned && AppState.w > 0 && AppState.h > 0) {
            let leftX = this.parent.x - this.w - 10;
            let rightX = this.parent.x + this.parent.w + 10;
            this.x = leftX >= 8 ? leftX : (rightX + this.w <= AppState.w - 8 ? rightX : Math.round((AppState.w - this.w) / 2));
            this.y = this.parent.y;
            this.positioned = true;
        }
        this.x = Math.max(8, Math.min(Math.max(8, AppState.w - this.w - 8), this.x));
        this.y = Math.max(8, Math.min(Math.max(8, AppState.h - this.h - 8), this.y));
    }
    toggle() {
        this.open = !this.open;
        this.drag = null;
        this.confirmResetUntil = 0;
        if (this.open) { this.positioned = false; this.clampPos(); PopupMgr.onOpen(this); }
        else PopupMgr.onClose(this);
        Paint.all();
    }
    close() {
        if (!this.open) return;
        this.open = false;
        this.drag = null;
        this.confirmResetUntil = 0;
        PopupMgr.onClose(this);
        Paint.all();
    }
    layout() {
        this.clampPos();
        let p = 12, headH = 34, hintH = 20;
        let listY = this.y + p + headH + hintH + 4;
        let listH = Math.max(40, this.y + this.h - p - listY);
        let rowH = Math.max(38, fitH("Main", 18, 2) + fitH("Small", 14, 2) + 6);
        let gap = 4;
        let stepH = rowH + gap;
        let vis = Math.max(1, Math.floor((listH + gap) / stepH));
        this.scroll.x = this.x + this.w - p - 10;
        this.scroll.y = listY;
        this.scroll.w = 10;
        this.scroll.h = listH;
        this.scroll.total = this.keys.length;
        this.scroll.visible = vis;
        this.scroll.clamp();
        let hasBar = this.scroll.total > this.scroll.visible;
        let rowW = this.w - p * 2 - (hasBar ? 14 : 0);
        return {
            p: p, headH: headH,
            headY: this.y + p,
            closeBtn: { x: this.x + this.w - p - 24, y: this.y + p + 4, w: 24, h: 24 },
            themeBtn: { x: this.x + this.w - p - 24 - 6 - 54, y: this.y + p + 4, w: 54, h: 24 },
            resetBtn: { x: this.x + this.w - p - 24 - 6 - 54 - 6 - 52, y: this.y + p + 4, w: 52, h: 24 },
            hintY: this.y + p + headH, hintH: hintH,
            listX: this.x + p, listY: listY, listW: rowW, listH: listH,
            rowH: rowH, gap: gap, stepH: stepH, vis: vis
        };
    }
    rowBtns(ry, L) {
        let pickW = 42, rstW = 24, bh = 22, by = ry + Math.round((L.rowH - bh) / 2);
        let pickX = L.listX + L.listW - 8 - pickW;
        let rstX = pickX - 4 - rstW;
        return {
            pick: { x: pickX, y: by, w: pickW, h: bh },
            reset: { x: rstX, y: by, w: rstW, h: bh }
        };
    }
    rowAt(x, y, L) {
        if (!pointInRect(x, y, L.listX, L.listY, L.listW, L.listH)) return -1;
        let rel = y - L.listY;
        let idx = Math.floor(this.scroll.pos) + Math.floor(rel / L.stepH);
        if ((rel % L.stepH) > L.rowH) return -1;
        return (idx >= 0 && idx < this.keys.length) ? idx : -1;
    }
    mode() { return AppState.themeMode === "Light" ? "Light" : "Dark"; }
    draw(gr) {
        if (!this.open) return;
        let L = this.layout(), c = AppState.colors, m = this.mode();
        if (!Paint.wants(this.x - 4, this.y - 4, this.w + 8, this.h + 8)) return;

        PopupGlass.drawRounded(gr, this.x, this.y, this.w, this.h, 14, c.panelBg, c.border, 228);
        TextQ.apply(gr, true);

        let titleW = Math.max(40, L.resetBtn.x - (this.x + L.p) - 6);
        gr.GdiDrawText("Theme Colours", FONTS.Bold, c.gold, this.x + L.p, L.headY, titleW, 30, DT_ELLIPSIS_VCENTER);

        let rstConfirm = Date.now() < this.confirmResetUntil;
        roundBox(gr, L.resetBtn.x, L.resetBtn.y, L.resetBtn.w, L.resetBtn.h, 8,
            rstConfirm ? withAlpha(c.toriiRed, 210) : withAlpha(c.toriiRed, 30), c.toriiRed);
        gr.GdiDrawText(rstConfirm ? "Sure?" : "Reset", FONTS.Small, rstConfirm ? c.bg : c.toriiRed,
            L.resetBtn.x, L.resetBtn.y, L.resetBtn.w, L.resetBtn.h, DT_CENTRE_ELLIPSIS);

        roundBox(gr, L.themeBtn.x, L.themeBtn.y, L.themeBtn.w, L.themeBtn.h, 8, COL_ACTIVE, c.accent);
        gr.GdiDrawText(m, FONTS.Small, c.accent, L.themeBtn.x, L.themeBtn.y, L.themeBtn.w, L.themeBtn.h, DT_CENTRE_ELLIPSIS);

        roundBox(gr, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, 8, withAlpha(c.toriiRed, 28), c.toriiRed);
        gr.GdiDrawText("\u00D7", FONTS.Bold, c.toriiRed, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, DT_CENTRE_ELLIPSIS);

        gr.GdiDrawText("Click to pick colour \u2022 Right-click for hex", FONTS.Small, c.textSub,
            this.x + L.p, L.hintY, this.w - L.p * 2, L.hintH, DT_ELLIPSIS_VCENTER);

        let start = Math.floor(this.scroll.pos);
        let end = Math.min(this.keys.length, start + L.vis);
        for (let i = start; i < end; i++) {
            let k = this.keys[i], ry = L.listY + (i - start) * L.stepH;
            let isCust = !!ThemeCustom.o[m][k], hot = i === this.hoverIdx;
            let colVal = THEMES[m][k];
            let hex = toHex([(colVal >> 16) & 255, (colVal >> 8) & 255, colVal & 255]);

            roundBox(gr, L.listX, ry, L.listW, L.rowH, 10,
                hot ? COL_ACTIVE : (isCust ? COL_HEADER : withAlpha(c.bg, 90)),
                hot ? c.accent : c.border);

            let swS = 24, swX = L.listX + 8, swY = ry + Math.round((L.rowH - swS) / 2);
            roundBox(gr, swX, swY, swS, swS, 7, colVal, withAlpha(c.border, 250));

            let B = this.rowBtns(ry, L);
            let txtX = swX + swS + 8;
            let txtEnd = (isCust ? B.reset.x : B.pick.x) - 6;
            let txtW = Math.max(20, txtEnd - txtX);
            let halfH = Math.floor((L.rowH - 4) / 2);

            gr.GdiDrawText(k + "  " + hex, isCust ? FONTS.Bold : FONTS.Main, isCust ? c.accent : c.text,
                txtX, ry + 2, txtW, halfH, DT_ELLIPSIS_VCENTER);
            gr.GdiDrawText(COLOUR_KEYS[k], FONTS.Small, c.textSub,
                txtX, ry + 2 + halfH, txtW, halfH, DT_ELLIPSIS_VCENTER);

            if (isCust) {
                roundBox(gr, B.reset.x, B.reset.y, B.reset.w, B.reset.h, 7, withAlpha(c.gold, 28), c.gold);
                gr.GdiDrawText("\u21BA", FONTS.Small, c.gold, B.reset.x, B.reset.y, B.reset.w, B.reset.h, DT_CENTRE_ELLIPSIS);
            }
            roundBox(gr, B.pick.x, B.pick.y, B.pick.w, B.pick.h, 7, COL_HEADER, c.accent);
            gr.GdiDrawText("Pick", FONTS.Small, c.accent, B.pick.x, B.pick.y, B.pick.w, B.pick.h, DT_CENTRE_ELLIPSIS);
        }
        this.scroll.draw(gr);
    }
    pickColour(k) {
        let m = this.mode(), cur = THEMES[m][k];
        mainApp.colourWheel.show(cur, k + " (" + m + ")", rgb => {
            ThemeCustom.set(m, k, rgb);
            AppState.colors = THEMES[AppState.themeMode];
            refreshDerivedColours();
            invalidateTermBackdrop();
            this.parent.flash("Updated " + k + " (" + m + ")");
            Paint.all();
        });
    }
    checkDown(x, y) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        let L = this.layout();
        if (pointInRect(x, y, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h)) { this.close(); return true; }
        if (pointInRect(x, y, L.themeBtn.x, L.themeBtn.y, L.themeBtn.w, L.themeBtn.h)) {
            this.parent.switchTheme();
            this.confirmResetUntil = 0;
            return true;
        }
        if (pointInRect(x, y, L.resetBtn.x, L.resetBtn.y, L.resetBtn.w, L.resetBtn.h)) {
            let now = Date.now();
            if (now < this.confirmResetUntil) {
                this.confirmResetUntil = 0;
                ThemeCustom.reset(this.mode());
                AppState.colors = THEMES[AppState.themeMode];
                refreshDerivedColours();
                invalidateTermBackdrop();
                this.parent.flash("Reset " + this.mode() + " colours");
            } else {
                this.confirmResetUntil = now + 3000;
            }
            Paint.all();
            return true;
        }
        if (y < L.listY) {
            this.drag = { x0: x, y0: y, bx0: this.x, by0: this.y };
            DragSnap.begin(this);
            return true;
        }
        if (this.scroll.checkDown(x, y)) return true;
        let idx = this.rowAt(x, y, L);
        if (idx >= 0) {
            let k = this.keys[idx], m = this.mode(), ry = L.listY + (idx - Math.floor(this.scroll.pos)) * L.stepH;
            let B = this.rowBtns(ry, L);
            if (ThemeCustom.o[m][k] && pointInRect(x, y, B.reset.x, B.reset.y, B.reset.w, B.reset.h)) {
                ThemeCustom.reset(m, k);
                AppState.colors = THEMES[AppState.themeMode];
                refreshDerivedColours();
                invalidateTermBackdrop();
                this.parent.flash("Reset " + k + " (" + m + ")");
                Paint.all();
                return true;
            }
            this.pickColour(k);
        }
        return true;
    }
    checkRightClick(x, y) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        let L = this.layout(), idx = this.rowAt(x, y, L);
        if (idx >= 0) {
            let k = this.keys[idx], m = this.mode(), cur = THEMES[m][k];
            let hex = toHex([(cur >> 16) & 255, (cur >> 8) & 255, cur & 255]);
            let ans = "";
            try { ans = utils.InputBox(window.ID, k + " (" + COLOUR_KEYS[k] + ")\nEnter hex (#rrggbb) or r,g,b:", "Edit Colour", hex, true); }
            catch (e) { ErrLog.note("ColourSubPopup.checkRightClick:28368", e); return true; }
            let rgb = parseColour(ans);
            if (rgb) {
                ThemeCustom.set(m, k, rgb);
                AppState.colors = THEMES[AppState.themeMode];
                refreshDerivedColours();
                invalidateTermBackdrop();
                this.parent.flash("Updated " + k + " (" + m + ")");
                Paint.all();
            }
        }
        return true;
    }
    checkMove(x, y) {
        if (!this.open) return false;
        if (this.drag) {
            let ox = this.x, oy = this.y;
            this.x = this.drag.bx0 + (x - this.drag.x0);
            this.y = this.drag.by0 + (y - this.drag.y0);
            this.clampPos();
            let ux = Math.min(ox, this.x) - 6, uy = Math.min(oy, this.y) - 6;
            let uw = Math.max(ox, this.x) + this.w + 12 - ux, uh = Math.max(oy, this.y) + this.h + 12 - uy;
            Paint.rect(ux, uy, uw, uh);
            return true;
        }
        if (this.scroll.checkMove(x, y)) return true;
        if (!pointInRect(x, y, this.x, this.y, this.w, this.h)) {
            if (this.hoverIdx !== -1) { this.hoverIdx = -1; this.repaint(); }
            return false;
        }
        let L = this.layout(), idx = this.rowAt(x, y, L);
        if (idx !== this.hoverIdx) { this.hoverIdx = idx; this.repaint(); }
        return true;
    }
    checkUp() {
        let was = !!this.drag;
        this.drag = null;
        this.scroll.checkUp();
        if (was) { DragSnap.end(); Paint.all(); }
    }
    wheel(x, y, step) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        this.scroll.wheel(step);
        return true;
    }
}
