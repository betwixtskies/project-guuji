
const PopupGlass = {
    img: null,
    key: "",
    scale: 0.5,
    invalidate() {
        this.key = "";
        if (this.img) { try { this.img.Dispose(); } catch (e) { ErrLog.note("PopupGlass.invalidate:5512", e); } this.img = null; }
    },
	build() {
        let w = AppState.w, h = AppState.h;
        if (w <= 0 || h <= 0) return null;
        let full = null, small = null, out = null, g = null;
        try {
            full = R.CreateImage(w, h);
            g = full.GetGraphics();
            TextQ.apply(g, true);
            g.FillSolidRect(0, 0, w, h, AppState.colors.bg);
            BgArt.drawRect(g, 0, 0, w, h);
            let prevOff = AppState.offscreenRender;
            AppState.offscreenRender = true;
            try { mainApp.drawPanels(g, true); } finally { AppState.offscreenRender = prevOff; }
            if (full && g) { try { full.ReleaseGraphics(g); } catch (e5) { ErrLog.note("PopupGlass.build:5527", e5); } g = null; }
            let gw = Math.max(48, Math.round(w * this.scale)), gh = Math.max(48, Math.round(h * this.scale));
            small = full.Resize(gw, gh, 7);
            try { full.Dispose(); } catch (e) { ErrLog.note("PopupGlass.build:5530", e); }
            full = null;
            if (typeof small.BoxBlur === "function") {
                try { small.BoxBlur(10, 2); } catch (e) { ErrLog.note("PopupGlass.build:5533", e); }
            }
            out = small.Resize(w, h, 3);
            try { small.Dispose(); } catch (e) { ErrLog.note("PopupGlass.build:5536", e); }
            small = null;
        } catch (e) { ErrLog.note("PopupGlass.build:5538", e);
            if (full) { try { full.Dispose(); } catch (e2) { ErrLog.note("PopupGlass.build:5539", e2); } }
            if (small) { try { small.Dispose(); } catch (e3) { ErrLog.note("PopupGlass.build:5540", e3); } }
            if (out) { try { out.Dispose(); } catch (e4) { ErrLog.note("PopupGlass.build:5541", e4); } out = null; }
        }
        return out;
    },
    ensure() {
        let w = AppState.w, h = AppState.h;
        if (w <= 0 || h <= 0) return null;
        let k = w + "x" + h + "|" + AppState.themeMode + "|" + AppState.artPath + "|" +
                BgArt.enabled + "|" + BgArt.blurOn + "|" + BgArt.blur + "|" + BgArt.transOn + "|" + BgArt.trans + "|" +
                plman.ActivePlaylist + "|" + AppState.viewMode;
        if (this.img && this.key === k) return this.img;
        if (this.img) { try { this.img.Dispose(); } catch (e) { ErrLog.note("PopupGlass.ensure:5552", e); } this.img = null; }
        this.img = this.build();
        this.key = k;
        return this.img;
    },
    drawRounded(gr, px, py, pw, ph, r, tintCol, borderCol, minAlpha) {
        let bg = this.ensure();
        if (bg) drawRoundedImage(gr, bg, px + 1, py + 1, pw - 2, ph - 2, Math.max(1, r - 1), 255, px + 1, py + 1);
        let baseA = 215;
        let fillAlpha = minAlpha ? Math.max(minAlpha, baseA) : baseA;
        roundBox(gr, px, py, pw, ph, r, withAlpha(tintCol, fillAlpha), UI.quiet && borderCol === AppState.colors.border ? UI.hair() : borderCol, bdw(1.5));
    }
};
