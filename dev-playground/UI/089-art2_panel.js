
class Art2Panel {
    constructor() { this.artDrag = null; }
    draw(gr) {
        let b = LayoutMgr.box("art2"), c = AppState.colors;
        if (!b || b.w < 40 || b.h < 40) return;
        let flt = LayoutMgr.isFloating("art2");
        roundBox(gr, b.x, b.y, b.w, b.h, 12, flt ? withAlpha(c.bg, 236) : withAlpha(c.panelBg, 60), 0);
        let a = AppState.art2;
        if (a && a.on) {
            drawArtLayer(gr, a, b.x + 2, b.y + 2, b.w - 4, b.h - 4);
            if (artZoomEligible(a)) drawZoomButtons(gr, a, b.x + b.w - 8, b.y + 8, c.bg, c.text, c.accent);
        } else {
            drawCentredBlock(gr, [
                { text: "Art2 Showcase", font: FONTS.Bold, color: c.gold },
                { gap: 6 },
                { text: a ? "Hidden (-i off). Click to show." : "Click to pick an image, or run f2k-art2 <file>", font: FONTS.Small, color: c.textSub }
            ], b.x + 10, b.y + 10, b.w - 20, b.h - 20);
        }
        roundBox(gr, b.x, b.y, b.w, b.h, 12, 0, c.border, flt ? 1.5 : 1);
    }
    checkDown(x, y) {
        let b = LayoutMgr.box("art2");
        if (!pointInRect(x, y, b.x, b.y, b.w, b.h)) return false;
        let a = AppState.art2;
        let zk = artZoomHit(a, x, y, b.x + b.w - 8, b.y + 8);
        if (zk) { artZoomClick(a, zk, b.x + 2, b.y + 2, b.w - 4, b.h - 4); Art2.save(); Paint.all(); return true; }
        if (!a) {
            let p = "";
            try { p = utils.InputBox(window.ID, "Enter image / GIF path for f2k-art2:", "Art2 Showcase", "", true); } catch (e) { ErrLog.note("Art2Panel.checkDown:8598", e); return true; }
            p = String(p || "").trim().replace(/^"|"$/g, "");
            if (p && Perm.check(p, "r").ok) { Art2.open(p, { mode: LayoutMgr.getMode("art2"), drag: true }, null, null); }
            return true;
        }
        if (!a.on) { a.on = true; Art2.save(); Art2.sync(); Paint.all(); return true; }
        if (a.drag && a.mode !== "stretch") { this.artDrag = { x0: x, y0: y, fx0: a.fx, fy0: a.fy }; return true; }
        return true;
    }
    checkMove(x, y) {
        if (!this.artDrag || !AppState.art2) return false;
        let b = LayoutMgr.box("art2");
        artDragUpdate(AppState.art2, this.artDrag, x, y, b.w - 4, b.h - 4);
        Paint.rect(b.x, b.y, b.w, b.h);
        return true;
    }
    checkUp() { if (this.artDrag) { this.artDrag = null; Art2.save(); } }
}
