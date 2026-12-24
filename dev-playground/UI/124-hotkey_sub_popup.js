
class HotkeySubPopup {
    constructor(parent) {
        this.parent = parent;
        this.open = false; this.positioned = false;
        this.x = 0; this.y = 0; this.w = 360; this.h = 440;
        this.drag = null; this.hoverIdx = -1;
        this.capturing = false; this.rebind = -1;
        this.confirmIdx = -1; this.confirmUntil = 0; this.resetUntil = 0;
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
    }
    repaint() { Paint.rect(this.x - 4, this.y - 4, this.w + 8, this.h + 8); }
    clampPos() {
        this.w = Math.min(360, Math.max(260, AppState.w - 24));
        this.h = Math.min(470, Math.max(180, AppState.h - 32));
        if (!this.positioned && AppState.w > 0 && AppState.h > 0) {
            let lx = this.parent.x - this.w - 10, rx = this.parent.x + this.parent.w + 10;
            this.x = lx >= 8 ? lx : (rx + this.w <= AppState.w - 8 ? rx : Math.round((AppState.w - this.w) / 2));
            this.y = this.parent.y;
            this.positioned = true;
        }
        this.x = Math.max(8, Math.min(Math.max(8, AppState.w - this.w - 8), this.x));
        this.y = Math.max(8, Math.min(Math.max(8, AppState.h - this.h - 8), this.y));
    }
    toggle() {
        this.open = !this.open; this.drag = null; this.capturing = false; this.rebind = -1;
        this.confirmIdx = -1; this.resetUntil = 0;
        if (this.open) { this.parent.subColours.close(); this.positioned = false; this.clampPos(); PopupMgr.onOpen(this); }
        else PopupMgr.onClose(this);
        Paint.all();
    }
    close() { if (!this.open) return; this.open = false; this.drag = null; this.capturing = false; this.rebind = -1; PopupMgr.onClose(this); Paint.all(); }
    layout() {
        this.clampPos();
        let p = 12, headH = 34, hintH = 20;
        let listY = this.y + p + headH + hintH + 4, listH = Math.max(40, this.y + this.h - p - listY);
        let rowH = Math.max(38, fitH("Main", 18, 2) + fitH("Small", 14, 2) + 6), gap = 4, stepH = rowH + gap;
        let vis = Math.max(1, Math.floor((listH + gap) / stepH));
        this.scroll.x = this.x + this.w - p - 10; this.scroll.y = listY; this.scroll.w = 10; this.scroll.h = listH;
        this.scroll.total = Hotkeys.list.length; this.scroll.visible = vis; this.scroll.clamp();
        let bar = this.scroll.total > this.scroll.visible, rowW = this.w - p * 2 - (bar ? 14 : 0), hy = this.y + p + 4;
        return {
            p: p, headY: this.y + p, headH: headH,
            closeBtn: { x: this.x + this.w - p - 24, y: hy, w: 24, h: 24 },
            resetBtn: { x: this.x + this.w - p - 24 - 6 - 52, y: hy, w: 52, h: 24 },
            addBtn:   { x: this.x + this.w - p - 24 - 6 - 52 - 6 - 56, y: hy, w: 56, h: 24 },
            hintY: this.y + p + headH, hintH: hintH,
            listX: this.x + p, listY: listY, listW: rowW, listH: listH, rowH: rowH, stepH: stepH, vis: vis
        };
    }
    rowBtns(ry, L) {
        let bh = 22, by = ry + Math.round((L.rowH - bh) / 2);
        let del = { x: L.listX + L.listW - 8 - 24, y: by, w: 24, h: bh };
        return { del: del, run: { x: del.x - 4 - 38, y: by, w: 38, h: bh } };
    }
    rowAt(x, y, L) {
        if (!pointInRect(x, y, L.listX, L.listY, L.listW, L.listH)) return -1;
        let rel = y - L.listY, idx = Math.floor(this.scroll.pos) + Math.floor(rel / L.stepH);
        if ((rel % L.stepH) > L.rowH) return -1;
        return (idx >= 0 && idx < Hotkeys.list.length) ? idx : -1;
    }
    describe(h) {
        if (h.t === "fn" && hasOwn(SHORTCUT_FNS, h.a)) return "fn " + h.a + " \u2022 " + SHORTCUT_FNS[h.a].info;
        return h.t + " " + h.a;
    }
    draw(gr) {
        if (!this.open) return;
        let L = this.layout(), c = AppState.colors, H = Hotkeys;
        if (!Paint.wants(this.x - 4, this.y - 4, this.w + 8, this.h + 8)) return;
        PopupGlass.drawRounded(gr, this.x, this.y, this.w, this.h, 14, c.panelBg, c.border, 228);
        TextQ.apply(gr, true);
        gr.GdiDrawText("Skin Keybinds (" + H.list.length + ")", FONTS.Bold, c.gold, this.x + L.p, L.headY, Math.max(40, L.addBtn.x - this.x - L.p - 6), 30, DT_ELLIPSIS_VCENTER);

        roundBox(gr, L.addBtn.x, L.addBtn.y, L.addBtn.w, L.addBtn.h, 8, this.capturing ? COL_ACTIVE : c.accent, c.accent);
        gr.GdiDrawText(this.capturing ? "..." : "+ Add", FONTS.Small, this.capturing ? c.accent : c.bg, L.addBtn.x, L.addBtn.y, L.addBtn.w, L.addBtn.h, DT_CENTRE_ELLIPSIS);
        let rc = Date.now() < this.resetUntil;
        roundBox(gr, L.resetBtn.x, L.resetBtn.y, L.resetBtn.w, L.resetBtn.h, 8, rc ? withAlpha(c.toriiRed, 210) : withAlpha(c.toriiRed, 30), c.toriiRed);
        gr.GdiDrawText(rc ? "Sure?" : "Clear", FONTS.Small, rc ? c.bg : c.toriiRed, L.resetBtn.x, L.resetBtn.y, L.resetBtn.w, L.resetBtn.h, DT_CENTRE_ELLIPSIS);
        roundBox(gr, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, 8, withAlpha(c.toriiRed, 28), c.toriiRed);
        gr.GdiDrawText("\u00D7", FONTS.Bold, c.toriiRed, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, DT_CENTRE_ELLIPSIS);

        let hint = this.capturing ? (this.rebind >= 0 ? "Press the NEW combo\u2026 (Esc cancels)" : "Press a key combo\u2026 (Esc cancels)")
                                  : "Click a row to rebind \u2022 Run tests it \u2022 active while panel has focus";
        gr.GdiDrawText(hint, FONTS.Small, this.capturing ? c.gold : c.textSub, this.x + L.p, L.hintY, this.w - L.p * 2, L.hintH, DT_ELLIPSIS_VCENTER);

        if (!H.list.length) {
            gr.DrawString("No skin hotkeys yet.\nClick '+ Add', then press a combo.", FONTS.Small, c.textSub, L.listX, L.listY, L.listW, L.listH, DT_CC);
            return;
        }
        let start = Math.floor(this.scroll.pos), end = Math.min(H.list.length, start + L.vis);
        for (let i = start; i < end; i++) {
            let h = H.list[i], ry = L.listY + (i - start) * L.stepH, hot = i === this.hoverIdx, rb = this.rebind === i && this.capturing;
            roundBox(gr, L.listX, ry, L.listW, L.rowH, 10, rb ? COL_ACTIVE : (hot ? COL_HEADER : withAlpha(c.bg, 90)), (hot || rb) ? c.accent : c.border);
            let B = this.rowBtns(ry, L), tx = L.listX + 10, tw = Math.max(20, B.run.x - tx - 6), half = Math.floor((L.rowH - 4) / 2);
            gr.GdiDrawText(h.k, FONTS.Bold, c.accent, tx, ry + 2, tw, half, DT_ELLIPSIS_VCENTER);
            gr.GdiDrawText(this.describe(h), FONTS.Small, c.textSub, tx, ry + 2 + half, tw, half, DT_ELLIPSIS_VCENTER);
            roundBox(gr, B.run.x, B.run.y, B.run.w, B.run.h, 7, COL_HEADER, c.accent);
            gr.GdiDrawText("Run", FONTS.Small, c.accent, B.run.x, B.run.y, B.run.w, B.run.h, DT_CENTRE_ELLIPSIS);
            let armed = this.confirmIdx === i && Date.now() < this.confirmUntil;
            roundBox(gr, B.del.x, B.del.y, B.del.w, B.del.h, 7, armed ? withAlpha(c.toriiRed, 220) : withAlpha(c.toriiRed, 25), c.toriiRed);
            gr.GdiDrawText(armed ? "?" : "\u00D7", FONTS.Small, armed ? c.bg : c.toriiRed, B.del.x, B.del.y, B.del.w, B.del.h, DT_CENTRE_ELLIPSIS);
        }
        this.scroll.draw(gr);
    }
    startCapture(idx) { this.capturing = true; this.rebind = idx; this.repaint(); }
    onKey(vkey) {
        if (!this.open || !this.capturing) return false;
        if (vkey === 16 || vkey === 17 || vkey === 18) return true;
        if (vkey === 27) { this.capturing = false; this.rebind = -1; this.parent.flash("Cancelled"); this.repaint(); return true; }
        let combo = Hotkeys.comboOf(vkey), p = combo ? Hotkeys.parse(combo) : null;
        if (!p) { this.parent.flash("Needs Ctrl or Alt (F-keys work alone)"); this.repaint(); return true; }
        if (HK_RESERVED.indexOf(p.name) >= 0) { this.parent.flash(p.name + " is reserved by the skin"); this.repaint(); return true; }
        let idx = this.rebind;
        this.capturing = false; this.rebind = -1;
        if (idx >= 0 && Hotkeys.list[idx]) {
            let h = Hotkeys.list[idx];
            Hotkeys.list = Hotkeys.list.filter(x => x === h || x.k !== p.name);
            h.k = p.name; Hotkeys.save();
            this.parent.flash("Rebound to " + p.name);
        } else this.pickAction(p.name);
        Paint.all();
        return true;
    }
    pickAction(combo) {
        let menu = window.CreatePopupMenu(), sub = window.CreatePopupMenu(), names = Object.keys(SHORTCUT_FNS);
        names.forEach((n, i) => sub.AppendMenuItem(0, 100 + i, n + "  \u2014  " + SHORTCUT_FNS[n].info));
        sub.AppendTo(menu, 0, "Built-in function");
        menu.AppendMenuItem(0, 2, "foobar2000 menu path...");
        menu.AppendMenuItem(0, 3, "Terminal command...");
        let r = menu.TrackPopupMenu(this.x + 40, this.y + 70), type = "", arg = "";
        if (r >= 100) { type = "fn"; arg = names[r - 100]; }
        else if (r === 2 || r === 3) {
            try { arg = String(utils.InputBox(window.ID, r === 2 ? 'Menu path, e.g. View/Console:' : "Terminal command:", combo, "", true) || "").trim(); }
            catch (e) { ErrLog.note("HotkeySubPopup.pickAction:28548", e); return; }
            type = r === 2 ? "menu" : "cmd";
        } else { this.parent.flash("Cancelled"); return; }
        if (!arg) return;
        this.parent.flash(Hotkeys.add(combo, type, arg) || "Added " + combo);
    }
    checkDown(x, y) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        let L = this.layout();
        if (pointInRect(x, y, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h)) { this.close(); return true; }
        if (pointInRect(x, y, L.addBtn.x, L.addBtn.y, L.addBtn.w, L.addBtn.h)) { this.startCapture(-1); return true; }
        if (pointInRect(x, y, L.resetBtn.x, L.resetBtn.y, L.resetBtn.w, L.resetBtn.h)) {
            if (Date.now() < this.resetUntil) { this.resetUntil = 0; Hotkeys.reset(); this.parent.flash("Skin hotkeys cleared"); }
            else this.resetUntil = Date.now() + 3000;
            Paint.all(); return true;
        }
        if (y < L.listY) { this.drag = { x0: x, y0: y, bx0: this.x, by0: this.y }; DragSnap.begin(this); return true; }
        if (this.scroll.checkDown(x, y)) return true;
        let idx = this.rowAt(x, y, L);
        if (idx >= 0) {
            let ry = L.listY + (idx - Math.floor(this.scroll.pos)) * L.stepH, B = this.rowBtns(ry, L), h = Hotkeys.list[idx];
            if (pointInRect(x, y, B.run.x, B.run.y, B.run.w, B.run.h)) { Hotkeys.run(h); return true; }
            if (pointInRect(x, y, B.del.x, B.del.y, B.del.w, B.del.h)) {
                if (this.confirmIdx === idx && Date.now() < this.confirmUntil) {
                    Hotkeys.remove(idx); this.confirmIdx = -1; this.parent.flash("Removed " + h.k);
                } else { this.confirmIdx = idx; this.confirmUntil = Date.now() + 3000; this.parent.flash("Click ? again to remove"); }
                Paint.all(); return true;
            }
            this.confirmIdx = -1;
            this.startCapture(idx);
        }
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
        if (this.scroll.checkMove(x, y)) return true;
        if (!pointInRect(x, y, this.x, this.y, this.w, this.h)) { if (this.hoverIdx !== -1) { this.hoverIdx = -1; this.repaint(); } return false; }
        let idx = this.rowAt(x, y, this.layout());
        if (idx !== this.hoverIdx) { this.hoverIdx = idx; this.repaint(); }
        return true;
    }
    checkUp() { let was = !!this.drag; this.drag = null; this.scroll.checkUp(); if (was) { DragSnap.end(); Paint.all(); } }
    wheel(x, y, step) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        this.scroll.wheel(step); return true;
    }
}
