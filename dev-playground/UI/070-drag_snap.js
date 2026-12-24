
const DragSnap = {
    bg: null,
    active: false,
    win: null,
    begin(winOrId) {
        let w = AppState.w, h = AppState.h;
        if (w <= 0 || h <= 0) return;
        this.end();
        let e = PopupMgr.findByWin(winOrId);
        let id = e ? e.id : null;
        let img = null, g = null;
        try {
            img = R.CreateImage(w, h);
            g = img.GetGraphics();
            TextQ.apply(g, true);
            g.FillSolidRect(0, 0, w, h, AppState.colors.bg);
            BgArt.drawRect(g, 0, 0, w, h);
            let prevOff = AppState.offscreenRender;
            let prevFull = Paint.full;
            AppState.offscreenRender = true;
            Paint.full = true;
            try {
                mainApp.drawPanels(g, true);
                PopupMgr.drawBelow(g, id);
            } finally {
                Paint.full = prevFull;
                AppState.offscreenRender = prevOff;
            }
            img.ReleaseGraphics(g); g = null;
        } catch (err) { ErrLog.note("DragSnap.begin:5482", err);
            if (img && g) { try { img.ReleaseGraphics(g); } catch (e2) { ErrLog.note("DragSnap.begin:5483", e2); } }
            if (img) { try { img.Dispose(); } catch (e3) { ErrLog.note("DragSnap.begin:5484", e3); } img = null; }
        }
        this.bg = img;
        this.active = !!img;
        this.win = id;
    },
    end() {
        this.active = false;
        this.win = null;
        if (this.bg) { try { this.bg.Dispose(); } catch (e) { ErrLog.note("DragSnap.end:5493", e); } this.bg = null; }
    },
    drawSlice(gr) {
        if (!this.active || !this.bg) return false;
        let r = (!Paint.full && Paint.r) ? Paint.r : { x: 0, y: 0, w: AppState.w, h: AppState.h };
        let ix = Math.max(0, Math.floor(r.x)), iy = Math.max(0, Math.floor(r.y));
        let ix2 = Math.min(AppState.w, Math.ceil(r.x + r.w)), iy2 = Math.min(AppState.h, Math.ceil(r.y + r.h));
        let iw = ix2 - ix, ih = iy2 - iy;
        if (iw > 0 && ih > 0) gr.DrawImage(this.bg, ix, iy, iw, ih, ix, iy, iw, ih, 0, 255);
        return true;
    }
};
