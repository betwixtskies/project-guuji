class GameModePopup {
    constructor() {
        this.open = false; this.positioned = false;
        this.x = 0; this.y = 0; this.w = 340; this.h = 500;
        this.drag = null; this.sliderDrag = null;
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
    }
    repaint() { Paint.rect(this.x - 4, this.y - 4, this.w + 8, this.h + 8); }
    clampPos() {
        this.w = Math.min(340, Math.max(260, AppState.w - 24));
        this.h = Math.min(500, Math.max(260, AppState.h - 24));
        if (!this.positioned && AppState.w > 0 && AppState.h > 0) {
            this.x = Math.round((AppState.w - this.w) / 2);
            this.y = Math.round((AppState.h - this.h) / 2);
            this.positioned = true;
        }
        this.x = Math.max(8, Math.min(Math.max(8, AppState.w - this.w - 8), this.x));
        this.y = Math.max(8, Math.min(Math.max(8, AppState.h - this.h - 8), this.y));
    }
    toggle() {
        this.open = !this.open; this.drag = null; this.sliderDrag = null;
        if (this.open) { this.clampPos(); PopupGlass.invalidate(); PopupMgr.onOpen(this); }
        else PopupMgr.onClose(this);
        Paint.all();
    }
    close() { if (!this.open) return; this.open = false; this.drag = null; this.sliderDrag = null; PopupMgr.onClose(this); Paint.all(); }
    layout() {
        this.clampPos();
        let p = 12, ix = this.x + p, iw = this.w - p * 2, y = this.y + p;
        let L = { p: p, ix: ix, iw: iw, headY: y };
        L.close = { x: this.x + this.w - p - 24, y: y + 3, w: 24, h: 24 };
        y += 38;
        L.on = { x: ix, y: y, w: iw, h: 26 }; y += 30;
        L.auto = { x: ix, y: y, w: iw, h: 26 }; y += 30;
        L.fpsY = y; L.fps = { x: ix, y: y + 20, w: iw, h: 18 }; y += 44;
        L.cacheY = y; L.cache = { x: ix, y: y + 20, w: iw, h: 18 }; y += 44;
        L.holdY = y; y += 22;
        L.holds = GM_HOLD.map((h, i) => ({ k: h[0], t: h[1], x: ix, y: y + i * 26, w: iw, h: 24 }));
        y += GM_HOLD.length * 26 + 6;
        L.gamesY = y; L.add = { x: ix + iw - 56, y: y, w: 56, h: 22 }; y += 26;
        let listH = Math.max(30, this.y + this.h - p - y);
        L.rowH = 24;
        L.list = { x: ix, y: y, w: iw - 14, h: listH };
        L.vis = Math.max(1, Math.floor(listH / L.rowH));
        this.scroll.x = ix + iw - 10; this.scroll.y = y; this.scroll.w = 10; this.scroll.h = listH;
        this.scroll.total = GameMode.games.length; this.scroll.visible = L.vis; this.scroll.clamp();
        return L;
    }
    delRect(i, L) {
        let ry = L.list.y + (i - Math.floor(this.scroll.pos)) * L.rowH;
        return { x: L.list.x + L.list.w - 24, y: ry + 2, w: 20, h: L.rowH - 6 };
    }
    draw(gr) {
        if (!this.open) return;
        let L = this.layout(), c = AppState.colors, G = GameMode;
        if (!Paint.wants(this.x - 4, this.y - 4, this.w + 8, this.h + 8)) return;
        PopupGlass.drawRounded(gr, this.x, this.y, this.w, this.h, 14, c.panelBg, c.border, 232);
        TextQ.apply(gr, true);
        gr.GdiDrawText("Game Mode" + (G.on ? "  \u2022 ON" : ""), FONTS.Bold, G.on ? c.accent : c.gold, L.ix, L.headY, L.close.x - L.ix - 6, 30, DT_ELLIPSIS_VCENTER);
        roundBox(gr, L.close.x, L.close.y, L.close.w, L.close.h, 8, withAlpha(c.toriiRed, 28), c.toriiRed);
        gr.GdiDrawText("\u00D7", FONTS.Bold, c.toriiRed, L.close.x, L.close.y, L.close.w, L.close.h, DT_CENTRE_ELLIPSIS);
        let row = (r, t, on) => {
            gr.GdiDrawText(t, FONTS.Main, c.text, r.x, r.y, r.w - 48, r.h, DT_ELLIPSIS_VCENTER);
            drawRoundedToggle(gr, r.x + r.w - 40, r.y + Math.round((r.h - 20) / 2), 40, 20, on, c);
        };
        row(L.on, G.manual ? "Game mode on" : (G.on ? "Game mode (game found)" : "Game mode"), G.on);
        row(L.auto, "Auto-detect games", G.auto);
        gr.GdiDrawText("Frame cap: " + G.fpsCap + " fps", FONTS.Small, c.textSub, L.ix, L.fpsY, L.iw, 18, DT_ELLIPSIS_VCENTER);
        drawRoundedSlider(gr, L.fps.x, L.fps.y, L.fps.w, L.fps.h, (G.fpsCap - 15) / 45, true, c);
        gr.GdiDrawText("Cover cache cap: " + Math.round(G.cacheCap / 1048576) + " MB", FONTS.Small, c.textSub, L.ix, L.cacheY, L.iw, 18, DT_ELLIPSIS_VCENTER);
        drawRoundedSlider(gr, L.cache.x, L.cache.y, L.cache.w, L.cache.h, (G.cacheCap / 1048576 - 16) / 240, true, c);
        gr.GdiDrawText("Pause while on:", FONTS.Small, c.gold, L.ix, L.holdY, L.iw, 20, DT_ELLIPSIS_VCENTER);
        L.holds.forEach(h => row(h, h.t, !!G.held[h.k]));
        gr.GdiDrawText("Games to look for:", FONTS.Small, c.gold, L.ix, L.gamesY, L.add.x - L.ix - 6, 22, DT_ELLIPSIS_VCENTER);
        roundBox(gr, L.add.x, L.add.y, L.add.w, L.add.h, 7, COL_HEADER, c.accent);
        gr.GdiDrawText("+ Add", FONTS.Small, c.accent, L.add.x, L.add.y, L.add.w, L.add.h, DT_CENTRE_ELLIPSIS);
        if (!G.games.length) gr.GdiDrawText("No games yet. Press + Add.", FONTS.Small, c.textSub, L.list.x, L.list.y, L.list.w, 22, DT_ELLIPSIS_VCENTER);
        let start = Math.floor(this.scroll.pos), end = Math.min(G.games.length, start + L.vis);
        for (let i = start; i < end; i++) {
            let ry = L.list.y + (i - start) * L.rowH, d = this.delRect(i, L);
            roundBox(gr, L.list.x, ry, L.list.w, L.rowH - 2, 6, withAlpha(c.panelBg, 140), c.border);
            gr.GdiDrawText(G.games[i], FONTS.Small, c.text, L.list.x + 8, ry, L.list.w - 36, L.rowH - 2, DT_ELLIPSIS_VCENTER);
            roundBox(gr, d.x, d.y, d.w, d.h, 6, withAlpha(c.toriiRed, 25), c.toriiRed);
            gr.GdiDrawText("\u00D7", FONTS.Small, c.toriiRed, d.x, d.y, d.w, d.h, DT_CENTRE_ELLIPSIS);
        }
        this.scroll.draw(gr);
    }
    addGame() {
        let v = "";
        try { v = utils.InputBox(window.ID, "Game program name (like Game.exe):", "Add game", "", true); } catch (e) { ErrLog.note("GameModePopup.addGame:9227", e); return; }
        v = String(v || "").trim();
        let G = GameMode;
        if (!/^[A-Za-z0-9_.\- ]{1,56}\.exe$/i.test(v) || G.games.length >= 30) return;
        if (G.games.some(g => g.toLowerCase() === v.toLowerCase())) return;
        G.games.push(v); G.save(); this.repaint();
    }
    setSlider(kind, x, L) {
        let r = kind === "fps" ? L.fps : L.cache, f = clamp01((x - r.x) / Math.max(10, r.w));
        if (kind === "fps") GameMode.fpsCap = Math.round((15 + f * 45) / 5) * 5;
        else GameMode.cacheCap = Math.round((16 + f * 240) / 8) * 8 * 1048576;
        this.repaint();
    }
    checkDown(x, y) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        let L = this.layout(), G = GameMode, hit = r => pointInRect(x, y, r.x, r.y, r.w, r.h);
        if (hit(L.close)) { this.close(); return true; }
        if (y < L.on.y - 4) { this.drag = { x0: x, y0: y, bx0: this.x, by0: this.y }; DragSnap.begin(this); return true; }
        if (hit(L.on)) { G.setManual(!G.on); this.repaint(); return true; }
        if (hit(L.auto)) { G.setAuto(!G.auto); this.repaint(); return true; }
        if (pointInRect(x, y, L.fps.x - 6, L.fps.y - 2, L.fps.w + 12, L.fps.h + 4)) { this.sliderDrag = "fps"; this.setSlider("fps", x, L); return true; }
        if (pointInRect(x, y, L.cache.x - 6, L.cache.y - 2, L.cache.w + 12, L.cache.h + 4)) { this.sliderDrag = "cache"; this.setSlider("cache", x, L); return true; }
        for (let i = 0; i < L.holds.length; i++) {
            if (hit(L.holds[i])) { let k = L.holds[i].k; G.held[k] = !G.held[k]; G.save(); G.reapply(); this.repaint(); return true; }
        }
        if (hit(L.add)) { this.addGame(); return true; }
        if (this.scroll.checkDown(x, y)) return true;
        if (pointInRect(x, y, L.list.x, L.list.y, L.list.w, L.list.h)) {
            let i = Math.floor(this.scroll.pos) + Math.floor((y - L.list.y) / L.rowH);
            if (i >= 0 && i < G.games.length) {
                let d = this.delRect(i, L);
                if (hit(d)) { G.games.splice(i, 1); G.save(); this.repaint(); }
            }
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
        if (this.sliderDrag) { this.setSlider(this.sliderDrag, x, this.layout()); return true; }
        if (this.scroll.checkMove(x, y)) return true;
        return pointInRect(x, y, this.x, this.y, this.w, this.h);
    }
    checkUp() {
        let was = !!this.drag, sl = this.sliderDrag;
        this.drag = null; this.sliderDrag = null; this.scroll.checkUp();
        if (sl) { GameMode.save(); try { artCacheTrim(); } catch (e) { ErrLog.note("GameModePopup.checkUp:9280", e); } GameMode.reapply(); }
        if (was) { DragSnap.end(); Paint.all(); }
    }
    wheel(x, y, step) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        this.scroll.wheel(step);
        return true;
    }
}
