
// found out the hard way; smp is a pain in the ass that it just doesn't fucking do shit whenever i query for raw dsp. there, toggles, now fuck off
const DSP_FX_DEFAULTS = [
    { l: "Chorus", k: "menu", a: "View/DSP/Chorus" }, { l: "Echo", k: "menu", a: "View/DSP/Echo" },
    { l: "IIR Filter", k: "menu", a: "View/DSP/IIR Filter" }, { l: "Phaser", k: "menu", a: "View/DSP/Phaser" },
    { l: "Pitch", k: "menu", a: "View/DSP/Pitch" }, { l: "Playback Rate", k: "menu", a: "View/DSP/Playback Rate" },
    { l: "Tempo", k: "menu", a: "View/DSP/Tempo" }, { l: "Tremolo", k: "menu", a: "View/DSP/Tremolo" },
    { l: "Vibrato", k: "menu", a: "View/DSP/Vibrato" }, { l: "Wahwah", k: "menu", a: "View/DSP/Wahwah" },
    { l: "Equalizer", k: "eq" }, { l: "DSP Manager", k: "dspm" }
];
function dspItemValid(it) {
    if (!it || typeof it !== "object" || typeof it.l !== "string" || !it.l.trim()) return false;
    if (it.k === "eq" || it.k === "dspm") return true;
    return it.k === "menu" && typeof it.a === "string" && it.a.indexOf("/") > 0;
}

class DspSection {
    constructor() {
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
        this.scroll.classic = true;
        this.items = []; this.hits = []; this.pills = []; this.state = {}; this.status = ""; this.editing = false;
        this.load();
    }
    clone(list) { return list.map(it => ({ l: String(it.l).slice(0, 24), k: it.k, a: it.a ? String(it.a) : "", off: !!it.off })); }
    load() {
        let items = null;
        try { let s = JSON.parse(window.GetProperty("Dsp.Items", "")); if (Array.isArray(s)) items = s.filter(dspItemValid); } catch (e) { ErrLog.note("DspSection.load:7719", e); }
        this.items = this.clone(items || DSP_FX_DEFAULTS);
    }
    save() { try { window.SetProperty("Dsp.Items", JSON.stringify(this.items)); } catch (e) { ErrLog.note("DspSection.save:7722", e); } }
    reset() { this.items = this.clone(DSP_FX_DEFAULTS); this.save(); this.repaint(); }
    find(q) {
        q = String(q || "").trim().toLowerCase();
        let n = parseInt(q, 10);
        if (String(n) === q && n >= 1 && n <= this.items.length) return n - 1;
        for (let i = 0; i < this.items.length; i++) if (this.items[i].l.toLowerCase() === q) return i;
        return -1;
    }
    repaint() { if (LayoutMgr.isVisible("dsp")) { let b = LayoutMgr.box("dsp"); Paint.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); } }
    draw(gr) {
        let b = LayoutMgr.box("dsp"), c = AppState.colors;
        if (!b || b.w < 40 || b.h < 24) return;
        let flt = LayoutMgr.isFloating("dsp");
        roundBox(gr, b.x, b.y, b.w, b.h, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), c.border, flt ? 1.5 : 1);
        this.drawIn(gr, { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 12 }, LayoutMgr.getMode("dsp"));
    }
    drawIn(gr, rect, mode) {
        this.hits = []; this.pills = [];
        if (rect.w < 60 || rect.h < 22) return;
        let c = AppState.colors, now = Date.now(), compact = mode === "compact";
        let headH = rect.h >= 56 ? 20 : 0;
        if (headH) {
            let w = 44, px = rect.x + rect.w - w;
            roundBox(gr, px, rect.y + 1, w, 18, 5, this.editing ? COL_ACTIVE : COL_HEADER, this.editing ? c.gold : c.border);
            gr.GdiDrawText(this.editing ? "Done" : "Edit", FONTS.Small, this.editing ? c.gold : c.accent, px, rect.y + 1, w, 18, DT_CENTRE_ELLIPSIS);
            this.pills.push({ k: "edit", x: px, y: rect.y + 1, w: w, h: 18 });
            let title = this.editing ? "Click an effect to hide / show it" : "DSP • View > DSP" + (this.status ? "  •  " + this.status : "");
            gr.GdiDrawText(title, FONTS.Small, this.editing ? c.gold : c.textSub, rect.x, rect.y, rect.w - w - 6, headH, DT_ELLIPSIS_VCENTER);
        }
        let vis = [];
        this.items.forEach((it, i) => { if (this.editing || !it.off) vis.push(i); });
        let ay = rect.y + headH, ah = rect.h - headH, gap = compact ? 4 : 6, bh = compact ? 22 : 28, minW = compact ? 70 : 92;
        if (!vis.length) { gr.GdiDrawText("All effects hidden. Press Edit to bring some back.", FONTS.Small, c.textSub, rect.x, ay, rect.w, Math.min(ah, 22), DT_ELLIPSIS_VCENTER); return; }
        let rowsVis = Math.max(1, Math.floor((ah + gap) / (bh + gap)));
        let colsFor = w => Math.max(1, Math.floor((w + gap) / (minW + gap)));
        let cols = colsFor(rect.w), rows = Math.ceil(vis.length / cols), bar = rows > rowsVis;
        if (bar) { cols = colsFor(rect.w - 14); rows = Math.ceil(vis.length / cols); }
        let aw = rect.w - (bar ? 14 : 0), bw = Math.floor((aw - gap * (cols - 1)) / cols);
        this.scroll.x = rect.x + rect.w - 10; this.scroll.y = ay; this.scroll.w = 10; this.scroll.h = ah;
        this.scroll.total = rows; this.scroll.visible = rowsVis; this.scroll.clamp();
        let r0 = Math.round(this.scroll.pos);
        for (let r = 0; r < rowsVis; r++) for (let cc = 0; cc < cols; cc++) {
            let vi = (r0 + r) * cols + cc;
            if (vi >= vis.length) break;
            let idx = vis[vi], it = this.items[idx], st = this.state[idx], lit = !!(st && now < st.until);
            let col = lit ? (st.ok ? c.gold : c.toriiRed) : c.text, bx = rect.x + cc * (bw + gap), by = ay + r * (bh + gap);
            if (it.off) col = c.border;
            roundBox(gr, bx, by, bw, bh, 8, lit ? COL_ACTIVE : 0, lit ? col : c.border);
            gr.GdiDrawText(it.l, FONTS.Small, col, bx + 3, by, bw - 6, bh, DT_CENTRE_ELLIPSIS);
            this.hits.push({ i: idx, x: bx, y: by, w: bw, h: bh });
        }
        this.scroll.draw(gr);
    }
    run(i) {
        let it = this.items[i];
        if (!it) return false;
        let ok = false, msg = "";
        if (it.k === "dspm") { msg = openDspManager(); ok = !/^Could not/.test(msg); }
        else if (it.k === "eq") { let p = runDspMode("eq"); ok = !!p; msg = ok ? "Equalizer opened" : 'Equalizer menu not found (dsp eq "Menu/Path")'; }
        else { ok = runMenuPath(it.a); msg = ok ? it.l + " opened" : it.l + ": menu item not found (" + it.a + ")"; }
        this.state[i] = { ok: ok, until: now2() + 1200 };
        this.status = msg;
        this.repaint();
        if (typeof setTimeout === "function") setTimeout(() => { try { this.repaint(); } catch (e) { ErrLog.note("DspSection.run:7786", e); } }, 1250);
        return ok;
    }
    checkDown(x, y) {
        for (let i = 0; i < this.pills.length; i++) {
            let p = this.pills[i];
            if (pointInRect(x, y, p.x, p.y, p.w, p.h)) { this.editing = !this.editing; this.scroll.pos = 0; this.save(); this.repaint(); return true; }
        }
        if (this.scroll.checkDown(x, y)) return true;
        for (let i = 0; i < this.hits.length; i++) {
            let h = this.hits[i];
            if (!pointInRect(x, y, h.x, h.y, h.w, h.h)) continue;
            if (this.editing) { this.items[h.i].off = !this.items[h.i].off; this.save(); this.repaint(); }
            else this.run(h.i);
            return true;
        }
        return false;
    }
    checkMove(x, y) { return this.scroll.checkMove(x, y); }
    checkUp() { this.scroll.checkUp(); }
    wheel(x, y, step) { return this.scroll.wheel(step); }
}
