
class BioPanel {
    constructor() { this.scroll = new PopupScroll(); this.scroll.repaintFn = () => this.repaint(); this.pills = []; this.lk = ""; this.lines = []; }
    invalidate() { this.lk = ""; this.scroll.pos = 0; this.repaint(); }
    repaint() { if (LayoutMgr.isVisible("bio")) { let b = LayoutMgr.box("bio"); Paint.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); } }
    draw(gr) {
        let b = LayoutMgr.box("bio"), c = AppState.colors;
        if (!b || b.w < 60 || b.h < 50) return;
        let flt = LayoutMgr.isFloating("bio");
        roundBox(gr, b.x, b.y, b.w, b.h, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), 0);
        this.drawIn(gr, { x: b.x + 10, y: b.y + 8, w: b.w - 20, h: b.h - 16 }, LayoutMgr.getMode("bio"));
    }
    drawIn(gr, R, mode) {
        let c = AppState.colors; this.pills = [];
        let rx = R.x + R.w, pill = (k, lbl) => {
            let w = Math.max(40, Math.round(gr.CalcTextWidth(lbl, FONTS.Small)) + 14); rx -= w;
            UI.pill(gr, rx, R.y + 1, w, 18, 6, "idle");
            gr.GdiDrawText(lbl, FONTS.Small, c.accent, rx, R.y + 1, w, 18, DT_CENTRE_ELLIPSIS);
            this.pills.push({ k: k, x: rx, y: R.y + 1, w: w, h: 18 }); rx -= 4;
        };
        pill("auto", "Auto " + (Bio.auto ? "on" : "off"));
        pill("fetch", Bio.fetching ? "..." : "Fetch");
        gr.GdiDrawText(Bio.artist || "Artist Bio", FONTS.Bold, c.gold, R.x, R.y, Math.max(40, rx - R.x - 4), 20, DT_ELLIPSIS_VCENTER);
        let credit = Bio.source && Bio.source !== "your file";
        let by = R.y + 24, bh = R.h - 24 - (credit ? 16 : 0);
        let msg = !fb.IsPlaying ? "Play a track to see its artist." : (Bio.text ? "" : (Bio.fetching ? "Looking it up..." :
                  (Bio.err ? "No bio: " + Bio.err : "No bio yet. Press Fetch, or put " + Bio.dirs()[0] + "\\<artist>.txt")));
        if (msg) { drawCentredBlock(gr, [{ text: msg, font: FONTS.Small, color: c.textSub }], R.x, by, R.w, bh); return; }
        let lh = textHeight(gr, FONTS.Main) + 3, vw = R.w - 14, lk = Bio.artist + "|" + vw + "|" + mode + "|" + lh + "|" + Bio.text.length;
        if (lk !== this.lk) {
            this.lk = lk; this.lines = [];
            let paras = Bio.text.split(/\r?\n+/); if (mode === "compact") paras = paras.slice(0, 1);
            paras.forEach((p, pi) => {
                let parts = [p]; try { let wr = gr.EstimateLineWrap(p, FONTS.Main, vw); if (wr && wr.length >= 2) { parts = []; for (let i = 0; i < wr.length; i += 2) parts.push(String(wr[i]).replace(/\s+$/, "")); } } catch (e) { ErrLog.note("BioPanel.drawIn:8756", e); }
                parts.forEach(t => this.lines.push(t)); if (pi < paras.length - 1) this.lines.push("");
            });
        }
        let vis = Math.max(1, Math.floor(bh / lh));
        this.scroll.x = R.x + R.w - 10; this.scroll.y = by; this.scroll.w = 10; this.scroll.h = bh;
        this.scroll.total = this.lines.length; this.scroll.visible = vis; this.scroll.clamp();
        let first = Math.round(this.scroll.pos);
        for (let i = 0; i < vis && first + i < this.lines.length; i++) gr.GdiDrawText(this.lines[first + i], FONTS.Main, c.text, R.x, by + i * lh, vw, lh, DT_ELLIPSIS_VCENTER);
        this.scroll.draw(gr);
        if (credit) gr.GdiDrawText("Source: " + (Bio.source === "Wikipedia" ? "Wikipedia (CC BY-SA 4.0)" : Bio.source), FONTS.Small, c.textSub, R.x, R.y + R.h - 16, R.w, 16, DT_ELLIPSIS_VCENTER);
    }
    checkDown(x, y) {
        for (let i = 0; i < this.pills.length; i++) {
            let p = this.pills[i]; if (!pointInRect(x, y, p.x, p.y, p.w, p.h)) continue;
            if (p.k === "auto") Bio.setAuto(!Bio.auto);
            else if (!Bio.fetching) { Bio.tried[Bio.artist] = 1; Bio.fetchOnline(); }
            this.repaint(); return true;
        }
        return this.scroll.checkDown(x, y);
    }
    checkMove(x, y) { return this.scroll.checkMove(x, y); }
    checkUp() { this.scroll.checkUp(); }
    wheel(x, y, step) { return this.scroll.wheel(step, 3); }
}
