
class CustomisationEngine {
    constructor() {
        this.x = 0; this.y = 0; this.w = 0; this.h = 0;
    }
    // we got nice maths; geometry comes from the quickbar panel's own box, so it follows layout/resize/float automatically
    layout() {
        if (!LayoutMgr.isVisible("quickbar")) return null;
        let b = LayoutMgr.box("quickbar");
        if (!b || b.h < 14 || b.w < 40) return null;
        let mode = LayoutMgr.getMode("quickbar"), n = mode === "7btn" ? 7 : (mode === "6btn" ? 6 : 5);
        let gap = Math.max(4, Math.min(10, Math.round(b.w * 0.028)));
        let xs = splitLine(b.w, n, gap), labels = ["SHUF", "THEME", ">_", "PROF", "<3", "LAY", "GAME"], btns = [];
        let small = mode === "compact" || b.h < 30 || xs[0].w < 48;
        for (let i = 0; i < n; i++) btns.push({ num: i + 1, label: labels[i], x: b.x + xs[i].x, y: b.y, w: xs[i].w, h: b.h });
        return { btns: btns, font: small ? FONTS.Small : FONTS.Bold, r: Math.max(4, Math.min(10, Math.round(b.h / 4))) };
    }
    draw(gr) {
        let c = AppState.colors, L = this.layout();
        if (!L) return;
        L.btns.forEach(bt => {
            let on = (bt.num === 4 && mainApp && mainApp.profilePopup && mainApp.profilePopup.open) || (bt.num === 6 && mainApp && mainApp.layoutPopup && mainApp.layoutPopup.open) || (bt.num === 7 && (GameMode.on || mainApp.gamePopup.open));
            let fav = bt.num === 5;
            let fill = fav ? withAlpha(c.toriiRed, isFavPlaylist(plman.ActivePlaylist) ? 80 : 28) : (on ? COL_ACTIVE : COL_HEADER);
            let line = fav ? c.toriiRed : (on ? c.accent : c.border);
            roundBox(gr, bt.x, bt.y, bt.w, bt.h, L.r, fill, line);
            gr.DrawString(bt.label, L.font, fav ? c.toriiRed : c.accent, bt.x, bt.y, bt.w, bt.h, DT_CC);
        });
    }
    checkDown(x, y) {
        let L = this.layout();
        if (!L) return false;
        for (let i = 0; i < L.btns.length; i++) {
            let b = L.btns[i];
            if (pointInRect(x, y, b.x, b.y, b.w, b.h)) { this.triggerModule(b.num); return true; }
        }
        return false;
    }
    triggerModule(num) {
        switch (num) {
            case 1: {
                let pc = plman.ActivePlaylist;
                if (pc >= 0 && plman.PlaylistItemCount(pc) > 0) {
                    let randIndex = Math.floor(Math.random() * plman.PlaylistItemCount(pc));
                    plman.ExecutePlaylistDefaultAction(pc, randIndex);
                }
                return;
            }
            case 2:
                AppState.themeMode = AppState.themeMode === "Light" ? "Dark" : "Light";
                window.SetProperty("Theme.Mode", AppState.themeMode); invalidateTermBackdrop();
                AppState.colors = THEMES[AppState.themeMode];
                break;
            case 3:
                openTerminal("", 0);
                return;
            case 4:
                mainApp.profilePopup.toggle();
                return;
            case 5:
                openFavourites();
                return;
            case 6:
                mainApp.layoutPopup.toggle();
                return;
			case 7:
				mainApp.gamePopup.toggle();
				return;
        } 
        Paint.all();
    }
}
