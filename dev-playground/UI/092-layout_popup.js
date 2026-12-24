
class LayoutPopup {
    constructor() {
        this.open = false;
        this.positioned = false;
        this.x = 0; this.y = 0; this.w = 430; this.h = 580;
        this.drag = null;
        this.sliderDrag = null;
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
        this.selectedId = "browser";
        this.hoverId = null;
        this.relTarget = "window";
    }
    repaint() { Paint.rect(this.x - 4, this.y - 4, this.w + 8, this.h + 8); }
    clampPos() {
        this.w = Math.min(440, Math.max(310, AppState.w - 24));
        this.h = Math.min(690, Math.max(260, AppState.h - 24));
        if (!this.positioned && AppState.w > 0 && AppState.h > 0) {
            this.x = Math.round((AppState.w - this.w) / 2);
            this.y = Math.round((AppState.h - this.h) / 2);
            this.positioned = true;
        }
        this.x = Math.max(8, Math.min(Math.max(8, AppState.w - this.w - 8), this.x));
        this.y = Math.max(8, Math.min(Math.max(8, AppState.h - this.h - 8), this.y));
    }
	toggle() {
        this.open = !this.open;
        this.drag = null; this.sliderDrag = null;
        if (this.open) { this.clampPos(); PopupGlass.invalidate(); PopupMgr.onOpen(this); }
        else PopupMgr.onClose(this);
        Paint.all();
    }
    close() { if (!this.open) return; this.open = false; this.drag = null; this.sliderDrag = null; PopupMgr.onClose(this); Paint.all(); }
    hitAny(x, y) { return this.open && pointInRect(x, y, this.x, this.y, this.w, this.h); }
    layout() {
        this.clampPos();
        let p = 12, cp = 10;
        let headY = this.y + p, headH = 30;
        let topX = this.x + p, topY = headY + headH + 6, topW = this.w - p * 2;
        let editY = topY + cp;
        let presetY = editY + 28;
        let colLblY = presetY + 28;
        let colSlY = colLblY + 18;
        let snapY = colSlY + 22;
        let snapSlY = snapY + 20;
        let bLbl1 = snapSlY + 26, bSl1 = bLbl1 + 18, bLbl2 = bSl1 + 22, bSl2 = bLbl2 + 18;
        let topH = (bSl2 + 20) - topY + cp;

        let inspH = 74;
        let footH = 16;
        let inspY = this.y + this.h - p - footH - inspH;
        let listBoxY = topY + topH + 8;
        let listBoxH = Math.max(70, inspY - 8 - listBoxY);
        let listY = listBoxY + 28;
        let listH = Math.max(36, listBoxY + listBoxH - 6 - listY);
        let rowH = 34, gap = 4, stepH = rowH + gap;
        let vis = Math.max(1, Math.floor((listH + gap) / stepH));

        this.scroll.x = topX + topW - cp - 10;
        this.scroll.y = listY; this.scroll.w = 10; this.scroll.h = listH;
        this.scroll.total = PANEL_IDS.length; this.scroll.visible = vis;
        this.scroll.clamp();
        let hasBar = this.scroll.total > this.scroll.visible;
        let rowW = topW - cp * 2 - (hasBar ? 14 : 0);
        let inX = topX + cp, inW = topW - cp * 2;
        let halfW = Math.floor((inW - 10) / 2);

        return {
            p: p, cp: cp, headY: headY, headH: headH,
            closeBtn: { x: this.x + this.w - p - 24, y: headY + 3, w: 24, h: 24 },
            rstBtn:   { x: this.x + this.w - p - 24 - 6 - 52, y: headY + 3, w: 52, h: 24 },
            topX: topX, topY: topY, topW: topW, topH: topH, inX: inX, inW: inW,
            editY: editY, editTog: { x: inX + inW - 40, y: editY + 2, w: 40, h: 20 },
            presetY: presetY,
            colLblY: colLblY,
            slLeft:  { x: inX, y: colSlY, w: halfW, h: 16 },
            slRight: { x: inX + halfW + 10, y: colSlY, w: halfW, h: 16 },
            snapY: snapY, snapTog: { x: inX + inW - 40, y: snapY, w: 40, h: 18 },
            slSnap:  { x: inX, y: snapSlY, w: halfW, h: 16 },
            slGap:   { x: inX + halfW + 10, y: snapSlY, w: halfW, h: 16 },
            listBoxY: listBoxY, listBoxH: listBoxH,
            listX: inX, listY: listY, listW: rowW, listH: listH, rowH: rowH, stepH: stepH, vis: vis,
            inspY: inspY, inspH: inspH,
            footY: this.y + this.h - p - footH + 2, footH: footH,
            bLbl1: bLbl1, bLbl2: bLbl2,
            slBW: { x: inX, y: bSl1, w: halfW, h: 16 },            slBA: { x: inX + halfW + 10, y: bSl1, w: halfW, h: 16 },
            slBK: { x: inX, y: bSl2, w: halfW, h: 16 },            slBR: { x: inX + halfW + 10, y: bSl2, w: halfW, h: 16 },
        };
    }
    rowBtns(ry, L) {
        let rx = L.listX + L.listW - 6, bh = 22, by = ry + Math.round((L.rowH - bh) / 2);
        let tog = { x: rx - 36, y: by + 1, w: 36, h: 18 };
        let flt = { x: tog.x - 4 - 40, y: by, w: 40, h: bh };
        let mode = { x: flt.x - 4 - 62, y: by, w: 62, h: bh };
        let dn = { x: mode.x - 4 - 20, y: by, w: 20, h: bh };
        let up = { x: dn.x - 2 - 20, y: by, w: 20, h: bh };
        return { tog: tog, flt: flt, mode: mode, dn: dn, up: up };
    }
    draw(gr) {
        if (!this.open) return;
        let L = this.layout(), c = AppState.colors;
        if (!Paint.wants(this.x - 4, this.y - 4, this.w + 8, this.h + 8)) return;
        PopupGlass.drawRounded(gr, this.x, this.y, this.w, this.h, 14, c.panelBg, c.border, 232);
        TextQ.apply(gr, true);

        gr.GdiDrawText("Panel Layout & Auto-Snap", FONTS.Bold, c.gold, this.x + L.p, L.headY, L.rstBtn.x - this.x - L.p - 6, L.headH, DT_ELLIPSIS_VCENTER);
        roundBox(gr, L.rstBtn.x, L.rstBtn.y, L.rstBtn.w, L.rstBtn.h, 8, withAlpha(c.toriiRed, 28), c.toriiRed);
        gr.GdiDrawText("Reset", FONTS.Small, c.toriiRed, L.rstBtn.x, L.rstBtn.y, L.rstBtn.w, L.rstBtn.h, DT_CENTRE_ELLIPSIS);
        roundBox(gr, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, 8, withAlpha(c.toriiRed, 28), c.toriiRed);
        gr.GdiDrawText("\u00D7", FONTS.Bold, c.toriiRed, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, DT_CENTRE_ELLIPSIS);

        roundBox(gr, L.topX, L.topY, L.topW, L.topH, 12, withAlpha(c.bg, 95), c.border);
        gr.GdiDrawText("Edit / Free-Drag Panels", FONTS.Main, LayoutMgr.editMode ? c.gold : c.text, L.inX, L.editY, L.editTog.x - L.inX - 8, 22, DT_ELLIPSIS_VCENTER);
        drawRoundedToggle(gr, L.editTog.x, L.editTog.y, L.editTog.w, L.editTog.h, LayoutMgr.editMode, c);

        let pw = Math.floor((L.inW - 5 * 6) / LAYOUT_PRESETS.length);
        LAYOUT_PRESETS.forEach((pr, idx) => {
            let px = L.inX + idx * (pw + 6);
            roundBox(gr, px, L.presetY, pw, 22, 7, COL_HEADER, c.accent);
            gr.GdiDrawText(pr[1], FONTS.Small, c.accent, px, L.presetY, pw, 22, DT_CENTRE_ELLIPSIS);
        });

        let c0p = Math.round(LayoutMgr.colW[0] * 100), c2p = Math.round(LayoutMgr.colW[2] * 100), c1p = Math.max(0, 100 - c0p - c2p);
        gr.GdiDrawText("Left Col: " + c0p + "%  (Ctr " + c1p + "%)", FONTS.Small, c.textSub, L.slLeft.x, L.colLblY, L.slLeft.w, 16, DT_ELLIPSIS_VCENTER);
        gr.GdiDrawText("Right Col: " + c2p + "%", FONTS.Small, c.textSub, L.slRight.x, L.colLblY, L.slRight.w, 16, DT_ELLIPSIS_VCENTER);
        drawRoundedSlider(gr, L.slLeft.x, L.slLeft.y, L.slLeft.w, L.slLeft.h, (LayoutMgr.colW[0] - 0.10) / 0.50, true, c);
        drawRoundedSlider(gr, L.slRight.x, L.slRight.y, L.slRight.w, L.slRight.h, (LayoutMgr.colW[2] - 0.10) / 0.50, true, c);

        gr.GdiDrawText("Auto-Snap: " + (LayoutMgr.snapOn ? LayoutMgr.snapDist + "px" : "Off") + "  \u2022  Gap: " + LayoutMgr.gap + "px", FONTS.Small, c.textSub, L.inX, L.snapY, L.snapTog.x - L.inX - 8, 18, DT_ELLIPSIS_VCENTER);
        drawRoundedToggle(gr, L.snapTog.x, L.snapTog.y, L.snapTog.w, L.snapTog.h, LayoutMgr.snapOn, c);
        drawRoundedSlider(gr, L.slSnap.x, L.slSnap.y, L.slSnap.w, L.slSnap.h, (LayoutMgr.snapDist - 4) / 26, LayoutMgr.snapOn, c);
        drawRoundedSlider(gr, L.slGap.x, L.slGap.y, L.slGap.w, L.slGap.h, (LayoutMgr.gap - 4) / 20, true, c);
        gr.GdiDrawText("Border width: " + (Borders.w > 0 ? Borders.w.toFixed(2) + " px" : "Off"), FONTS.Small, c.textSub, L.slBW.x, L.bLbl1, L.slBW.w, 16, DT_ELLIPSIS_VCENTER);
        gr.GdiDrawText("Opacity: " + Math.round(Borders.a / 255 * 100) + "%", FONTS.Small, c.textSub, L.slBA.x, L.bLbl1, L.slBA.w, 16, DT_ELLIPSIS_VCENTER);
        gr.GdiDrawText("Contrast: " + Borders.k + "%", FONTS.Small, c.textSub, L.slBK.x, L.bLbl2, L.slBK.w, 16, DT_ELLIPSIS_VCENTER);
        gr.GdiDrawText("Roundness: " + Math.round(Borders.rad * 100) + "%", FONTS.Small, c.textSub, L.slBR.x, L.bLbl2, L.slBR.w, 16, DT_ELLIPSIS_VCENTER);
        drawRoundedSlider(gr, L.slBW.x, L.slBW.y, L.slBW.w, L.slBW.h, Borders.w / 3, Borders.w > 0, c);
        drawRoundedSlider(gr, L.slBA.x, L.slBA.y, L.slBA.w, L.slBA.h, Borders.a / 255, Borders.a > 0, c);
        drawRoundedSlider(gr, L.slBK.x, L.slBK.y, L.slBK.w, L.slBK.h, Borders.k / 100, true, c);
        drawRoundedSlider(gr, L.slBR.x, L.slBR.y, L.slBR.w, L.slBR.h, Borders.rad / 1.5, true, c);

        roundBox(gr, L.topX, L.listBoxY, L.topW, L.listBoxH, 12, withAlpha(c.bg, 95), c.border);
        gr.GdiDrawText("Panels (Click row to edit bounds)", FONTS.Bold, c.gold, L.inX, L.listBoxY + 4, L.inW, 22, DT_ELLIPSIS_VCENTER);
        let start = Math.floor(this.scroll.pos), end = Math.min(PANEL_IDS.length, start + L.vis);
        for (let i = start; i < end; i++) {
            let id = PANEL_IDS[i], p = LayoutMgr.panels[id], ry = L.listY + (i - start) * L.stepH;
            let sel = this.selectedId === id, hot = this.hoverId === id;
            roundBox(gr, L.listX, ry, L.listW, L.rowH, 8, sel ? COL_ACTIVE : (hot ? COL_HEADER : withAlpha(c.panelBg, 130)), sel ? c.accent : c.border);
            let B = this.rowBtns(ry, L);
            let tx = L.listX + 8, tw = Math.max(20, (p.float ? B.mode.x : B.up.x) - tx - 6);
            gr.GdiDrawText(PANEL_DEFS[id].label, sel ? FONTS.Bold : FONTS.Main, p.visible ? (sel ? c.accent : c.text) : c.textSub, tx, ry, tw, L.rowH, DT_ELLIPSIS_VCENTER);
            if (!p.float) {
                roundBox(gr, B.up.x, B.up.y, B.up.w, B.up.h, 6, 0, c.border);
                gr.GdiDrawText("\u2191", FONTS.Small, c.text, B.up.x, B.up.y, B.up.w, B.up.h, DT_CENTRE_ELLIPSIS);
                roundBox(gr, B.dn.x, B.dn.y, B.dn.w, B.dn.h, 6, 0, c.border);
                gr.GdiDrawText("\u2193", FONTS.Small, c.text, B.dn.x, B.dn.y, B.dn.w, B.dn.h, DT_CENTRE_ELLIPSIS);
            }
            roundBox(gr, B.mode.x, B.mode.y, B.mode.w, B.mode.h, 6, COL_HEADER, c.accent);
            gr.GdiDrawText(p.mode, FONTS.Small, c.accent, B.mode.x, B.mode.y, B.mode.w, B.mode.h, DT_CENTRE_ELLIPSIS);
            roundBox(gr, B.flt.x, B.flt.y, B.flt.w, B.flt.h, 6, p.float ? COL_ACTIVE : 0, p.float ? c.gold : c.border);
            gr.GdiDrawText(p.float ? "Float" : "Col" + (p.col + 1), FONTS.Small, p.float ? c.gold : c.text, B.flt.x, B.flt.y, B.flt.w, B.flt.h, DT_CENTRE_ELLIPSIS);
            drawRoundedToggle(gr, B.tog.x, B.tog.y, B.tog.w, B.tog.h, p.visible, c);
        }
        this.scroll.draw(gr);

        roundBox(gr, L.topX, L.inspY, L.topW, L.inspH, 12, withAlpha(c.bg, 95), c.border);
        let sid = this.selectedId, sp = LayoutMgr.panels[sid], sb = LayoutMgr.box(sid);
        gr.GdiDrawText("Bounds: " + PANEL_DEFS[sid].label + (sp.visible ? "  (" + sb.x + ", " + sb.y + ", " + sb.w + "x" + sb.h + ")" : "  (Hidden)"),
            FONTS.Small, c.gold, L.inX, L.inspY + 6, L.inW, 18, DT_ELLIPSIS_VCENTER);
        let btns = this.inspButtons(L, sp);
        btns.forEach(bt => {
            roundBox(gr, bt.x, bt.y, bt.w, bt.h, 7, bt.on ? COL_ACTIVE : COL_HEADER, bt.on ? c.gold : c.accent);
            gr.GdiDrawText(bt.lbl, FONTS.Small, bt.on ? c.gold : c.accent, bt.x, bt.y, bt.w, bt.h, DT_CENTRE_ELLIPSIS);
        });
        gr.GdiDrawText("Ctrl+L toggles this window  \u2022  Esc closes", FONTS.Small, c.textSub, this.x + L.p, L.footY, this.w - L.p * 2, L.footH, DT_ELLIPSIS_VCENTER);
    }
    inspButtons(L, sp) {
        let y = L.inspY + 32, h = 28, bw = Math.floor((L.inW - 18) / 4);
        if (sp.float) {
            return [
                { k: "rel",   lbl: "Rel: " + this.relTarget, x: L.inX, y: y, w: bw, h: h },
                { k: "setxy", lbl: "Set Bounds...",          x: L.inX + bw + 6, y: y, w: bw, h: h },
                { k: "snap",  lbl: "Snap Now",               x: L.inX + (bw + 6) * 2, y: y, w: bw, h: h },
                { k: "dock",  lbl: "Dock Col " + (sp.col + 1), x: L.inX + (bw + 6) * 3, y: y, w: bw, h: h }
            ];
        }
        return [
            { k: "col",  lbl: "Col: " + (sp.col + 1),   x: L.inX, y: y, w: bw, h: h },
            { k: "sm",   lbl: "Size: " + sp.sizeMode,   x: L.inX + bw + 6, y: y, w: bw, h: h },
            { k: "val",  lbl: sp.sizeMode === "px" ? sp.pxH + "px" : (sp.sizeMode === "flex" ? "Wt " + sp.weight.toFixed(2) : "Auto"), x: L.inX + (bw + 6) * 2, y: y, w: bw, h: h },
            { k: "flt",  lbl: "Make Float",             x: L.inX + (bw + 6) * 3, y: y, w: bw, h: h }
        ];
    }
    editBoundsBox(id) {
        let sp = LayoutMgr.panels[id], b = LayoutMgr.box(id), W = AppState.w || 1366, H = AppState.h || 768;
        let rel = this.relTarget === "col1" ? LayoutMgr.vCols[0] : (this.relTarget === "col2" ? LayoutMgr.vCols[1] : (this.relTarget === "col3" ? LayoutMgr.vCols[2] : { x: 0, y: 0, w: W, h: H }));
        let rx = b.x - (rel.x || 0), ry = b.y - (rel.y || 0);
        let ans = "";
        try { ans = utils.InputBox(window.ID, "Enter X, Y, W, H relative to " + this.relTarget + " (px or %):", "Panel Bounds - " + PANEL_DEFS[id].label, rx + ", " + ry + ", " + b.w + ", " + b.h, true); }
        catch (e) { ErrLog.note("LayoutPopup.editBoundsBox:8981", e); return; }
        let parts = String(ans || "").split(/[,\s]+/).filter(Boolean);
        if (parts.length !== 4) return;
        let pv = (s, base) => /%$/.test(s) ? Math.round((parseFloat(s) / 100) * base) : parseInt(s, 10);
        let nx = (rel.x || 0) + pv(parts[0], rel.w || W), ny = (rel.y || 0) + pv(parts[1], rel.h || H);
        let nw = pv(parts[2], rel.w || W), nh = pv(parts[3], rel.h || H);
        if ([nx, ny, nw, nh].some(isNaN)) return;
        nw = Math.max(80, Math.min(W, nw)); nh = Math.max(sp.minH, Math.min(H, nh));
        let sn = LayoutMgr.snapRect(id, nx, ny, nw, nh, false);
        sp.float = true; sp.fx = clamp01(sn.x / W); sp.fy = clamp01(sn.y / H);
        sp.fw = clamp01(nw / W); sp.fh = clamp01(nh / H);
        LayoutMgr.save(); LayoutMgr.compute();
        try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutPopup.editBoundsBox:8993", e); }
        Paint.all();
    }
    setSlider(kind, x, L) {
        if (kind.charAt(0) === "b") {
            let rr = { bw: L.slBW, ba: L.slBA, bk: L.slBK, br: L.slBR }[kind], f = clamp01((x - rr.x) / Math.max(10, rr.w));
            if (kind === "bw") Borders.w = Math.round(f * 12) / 4;
            else if (kind === "ba") Borders.a = Math.round(f * 255);
            else if (kind === "bk") Borders.k = Math.round(f * 100);
            else Borders.rad = Math.round(f * 150) / 100;
            Borders.save();
            Paint.all();
            return;
        }
        let r = kind === "left" ? L.slLeft : (kind === "right" ? L.slRight : (kind === "snap" ? L.slSnap : L.slGap));
        let f = clamp01((x - r.x) / Math.max(10, r.w));
        if (kind === "left" || kind === "right") {
            let v = 0.10 + f * 0.50;
            if (kind === "left") LayoutMgr.colW[0] = v; else LayoutMgr.colW[2] = v;
            LayoutMgr.colW[1] = Math.max(0.10, 1 - LayoutMgr.colW[0] - LayoutMgr.colW[2]);
            let sum = LayoutMgr.colW[0] + LayoutMgr.colW[1] + LayoutMgr.colW[2];
            LayoutMgr.colW = LayoutMgr.colW.map(q => q / sum);
            this.queuePaint(true);
        } else if (kind === "snap") {
            LayoutMgr.snapOn = true;
            LayoutMgr.snapDist = Math.round(4 + f * 26);
            this.repaint();
        } else {
            LayoutMgr.gap = Math.round(4 + f * 20);
            this.queuePaint(true);
        }
    }
    queuePaint(relayout) {
        this._rel = this._rel || relayout;
        if (typeof setTimeout !== "function") { this.flushPaint(); return; }
        if (this._pt) return;
        this._pt = setTimeout(() => { this._pt = null; this.flushPaint(); }, Math.max(16, UiFps.ms()));
    }
    flushPaint() {
        if (this._pt) { clearTimeout(this._pt); this._pt = null; }
        if (!this._rel) return;
        this._rel = false;
        LayoutMgr.compute();
        Paint.all();
    }
    checkDown(x, y) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        let L = this.layout();
        if (pointInRect(x, y, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h)) { this.close(); return true; }
        if (pointInRect(x, y, L.rstBtn.x, L.rstBtn.y, L.rstBtn.w, L.rstBtn.h)) { LayoutMgr.reset(); Borders.reset(); return true; }
        if (y < L.headY + L.headH) { this.drag = { x0: x, y0: y, bx0: this.x, by0: this.y }; DragSnap.begin(this); return true; }

        if (pointInRect(x, y, L.editTog.x - 6, L.editY, L.editTog.w + 10, 24)) {
            LayoutMgr.editMode = !LayoutMgr.editMode;
            LayoutMgr.compute(); Paint.all(); return true;
        }
        let pw = Math.floor((L.inW - 5 * 6) / LAYOUT_PRESETS.length);
        if (y >= L.presetY && y <= L.presetY + 22) {
            for (let i = 0; i < LAYOUT_PRESETS.length; i++) if (pointInRect(x, y, L.inX + i * (pw + 6), L.presetY, pw, 22)) { LayoutMgr.applyPreset(LAYOUT_PRESETS[i][0]); return true; }
        }
        if (pointInRect(x, y, L.slLeft.x - 4, L.slLeft.y - 2, L.slLeft.w + 8, L.slLeft.h + 4)) { this.sliderDrag = "left"; this.setSlider("left", x, L); return true; }
        if (pointInRect(x, y, L.slRight.x - 4, L.slRight.y - 2, L.slRight.w + 8, L.slRight.h + 4)) { this.sliderDrag = "right"; this.setSlider("right", x, L); return true; }
        if (pointInRect(x, y, L.snapTog.x - 6, L.snapY, L.snapTog.w + 10, 20)) { LayoutMgr.snapOn = !LayoutMgr.snapOn; LayoutMgr.save(); this.repaint(); return true; }
        if (pointInRect(x, y, L.slSnap.x - 4, L.slSnap.y - 2, L.slSnap.w + 8, L.slSnap.h + 4)) { this.sliderDrag = "snap"; this.setSlider("snap", x, L); return true; }
        if (pointInRect(x, y, L.slGap.x - 4, L.slGap.y - 2, L.slGap.w + 8, L.slGap.h + 4)) { this.sliderDrag = "gap"; this.setSlider("gap", x, L); return true; }

        if (this.scroll.checkDown(x, y)) return true;
        let bsl = [["bw", L.slBW], ["ba", L.slBA], ["bk", L.slBK], ["br", L.slBR]];
        for (let i = 0; i < bsl.length; i++) {
            let r = bsl[i][1];
            if (pointInRect(x, y, r.x - 4, r.y - 2, r.w + 8, r.h + 4)) { this.sliderDrag = bsl[i][0]; this.setSlider(bsl[i][0], x, L); return true; }
        }
        if (pointInRect(x, y, L.listX, L.listY, L.listW, L.listH)) {
            let idx = Math.floor(this.scroll.pos) + Math.floor((y - L.listY) / L.stepH);
            if (idx >= 0 && idx < PANEL_IDS.length) {
                let id = PANEL_IDS[idx], p = LayoutMgr.panels[id], ry = L.listY + (idx - Math.floor(this.scroll.pos)) * L.stepH;
                let B = this.rowBtns(ry, L);
                this.selectedId = id;
                if (pointInRect(x, y, B.tog.x - 4, B.tog.y - 4, B.tog.w + 8, B.tog.h + 8)) { LayoutMgr.setVisible(id, !p.visible); return true; }
                if (pointInRect(x, y, B.flt.x, B.flt.y, B.flt.w, B.flt.h)) { LayoutMgr.toggleFloat(id); return true; }
                if (pointInRect(x, y, B.mode.x, B.mode.y, B.mode.w, B.mode.h)) { LayoutMgr.cycleMode(id); return true; }
                if (!p.float && pointInRect(x, y, B.up.x, B.up.y, B.up.w, B.up.h)) { LayoutMgr.moveOrder(id, -1); return true; }
                if (!p.float && pointInRect(x, y, B.dn.x, B.dn.y, B.dn.w, B.dn.h)) { LayoutMgr.moveOrder(id, 1); return true; }
                this.repaint(); return true;
            }
        }
        let sp = LayoutMgr.panels[this.selectedId], btns = this.inspButtons(L, sp);
        for (let i = 0; i < btns.length; i++) {
            let bt = btns[i];
            if (!pointInRect(x, y, bt.x, bt.y, bt.w, bt.h)) continue;
            if (bt.k === "col") { sp.col = (sp.col + 1) % 3; LayoutMgr.normalizeColOrder(sp.col); LayoutMgr.save(); LayoutMgr.compute(); mainApp.center.updateList(); Paint.all(); }
            else if (bt.k === "sm") { let sms = ["auto", "square", "flex", "px"]; sp.sizeMode = sms[(sms.indexOf(sp.sizeMode) + 1) % sms.length]; LayoutMgr.save(); LayoutMgr.compute(); mainApp.center.updateList(); Paint.all(); }
            else if (bt.k === "val") {
                if (sp.sizeMode === "px" || sp.sizeMode === "flex") {
                    let cur = sp.sizeMode === "px" ? String(sp.pxH) : sp.weight.toFixed(2);
                    try {
                        let v = parseFloat(utils.InputBox(window.ID, sp.sizeMode === "px" ? "Height in pixels:" : "Flex weight (e.g. 0.5, 1.0, 2.0):", PANEL_DEFS[this.selectedId].label, cur, true));
                        if (!isNaN(v)) {
                            if (sp.sizeMode === "px") sp.pxH = Math.round(ART1_clampNum(v, sp.minH, 2000, sp.pxH));
                            else sp.weight = ART1_clampNum(v, 0.05, 5, sp.weight);
                            LayoutMgr.save(); LayoutMgr.compute(); mainApp.center.updateList(); Paint.all();
                        }
                    } catch (e) { ErrLog.note("LayoutPopup.checkDown:9095", e); }
                }
            }
            else if (bt.k === "flt" || bt.k === "dock") LayoutMgr.toggleFloat(this.selectedId);
            else if (bt.k === "rel") { let rs = ["window", "col1", "col2", "col3"]; this.relTarget = rs[(rs.indexOf(this.relTarget) + 1) % rs.length]; this.repaint(); }
            else if (bt.k === "setxy") this.editBoundsBox(this.selectedId);
            else if (bt.k === "snap") {
                let b = LayoutMgr.box(this.selectedId), sn = LayoutMgr.snapRect(this.selectedId, b.x, b.y, b.w, b.h, false);
                sp.fx = clamp01(sn.x / (AppState.w || 1366)); sp.fy = clamp01(sn.y / (AppState.h || 768));
                LayoutMgr.save(); LayoutMgr.compute(); Paint.all();
            }
            return true;
        }
        return true;
    }
    checkMove(x, y) {
        if (!this.open) return false;
        if (this.drag) {
            let ox = this.x, oy = this.y;
				this.x = this.drag.bx0 + (x - this.drag.x0); this.y = this.drag.by0 + (y - this.drag.y0);
																																																																																																		this.clampPos(); // guess who's not fucking clamped twat
					let ux = Math.min(ox, this.x) - 6, uy = Math.min(oy, this.y) - 6;
				Paint.rect(ux, uy, Math.max(ox, this.x) + this.w + 12 - ux, Math.max(oy, this.y) + this.h + 12 - uy);
			return true;
        }
        if (this.sliderDrag) { this.setSlider(this.sliderDrag, x, this.layout()); return true; }
        if (this.scroll.checkMove(x, y)) return true;
        return pointInRect(x, y, this.x, this.y, this.w, this.h);
    }
    checkUp() {
        let ch = !!this.sliderDrag, wasDrag = !!this.drag;
        this.drag = null; this.sliderDrag = null; this.scroll.checkUp();
        this.flushPaint();
        if (ch) { LayoutMgr.save(); try { mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutPopup.checkUp:9128", e); } Paint.all(); }
        if (wasDrag) { DragSnap.end(); Paint.all(); }
    }
    wheel(x, y, step) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        this.scroll.wheel(step);
        return true;
    }
}
