const LAYOUT_PRESETS = [["classic", "Classic"], ["focus", "Focus"], ["studio", "Studio"], ["showcase", "Show"], ["mini", "Mini"], ["bio", "Bio"]];

const LayoutMgr = {
    editMode: false,
    gap: 10,
    snapOn: true,
    snapDist: 12,
    colW: [0.24, 0.48, 0.28],
    panels: {},
    zOrder: PANEL_IDS.slice(),
    boxes: {},
    cols: [{ x: 0, w: 240 }, { x: 240, w: 500 }, { x: 740, w: 280 }],
    vCols: [{ x: 0, w: 240 }, { x: 240, w: 500 }, { x: 740, w: 280 }],
    colSeams: [],
    rowSeams: [],
    drag: null,
    snapGuides: [],
    dropHint: null,
    _custom: false,

    defaults() {
        let p = {};
        PANEL_IDS.forEach(id => { p[id] = Object.assign({}, PANEL_DEFS[id]); delete p[id].label; delete p[id].modes; });
        return { gap: 10, snapOn: true, snapDist: 12, colW: [0.24, 0.48, 0.28], panels: p, zOrder: PANEL_IDS.slice() };
    },
    load() {
        let d = this.defaults();
        this.gap = d.gap; this.snapOn = d.snapOn; this.snapDist = d.snapDist;
        this.colW = d.colW.slice(); this.panels = d.panels; this.zOrder = d.zOrder;
        this._custom = false;
        try {
            let raw = window.GetProperty("Layout.Cfg", "");
            if (raw) { this.restore(JSON.parse(raw), true); this._custom = true; }
        } catch (e) { ErrLog.note("LayoutMgr.load:6980", e); }
        if (!this._custom) {
            let bm = window.GetProperty("Bottom.Mode", "info");
            if (BOTTOM_MODES.indexOf(bm) >= 0) this.panels.slot1.mode = bm;
        }
        this.compute();
    },
    save() {
        try { window.SetProperty("Layout.Cfg", JSON.stringify(this.snapshot())); this._custom = true; } catch (e) { ErrLog.note("LayoutMgr.save:6988", e); }
        try { PopupGlass.invalidate(); } catch (e) { ErrLog.note("LayoutMgr.save:6989", e); }
    },
    snapshot() {
        let ps = {};
        PANEL_IDS.forEach(id => { ps[id] = Object.assign({}, this.panels[id]); });
        return { gap: this.gap, snapOn: this.snapOn, snapDist: this.snapDist, colW: this.colW.slice(), panels: ps, zOrder: this.zOrder.slice() };
    },
    restore(s, quiet) {
        let d = this.defaults();
        if (!s || typeof s !== "object") s = d;
        this.gap = Math.round(ART1_clampNum(s.gap, 4, 24, 10));
        this.snapOn = s.snapOn !== false;
        this.snapDist = Math.round(ART1_clampNum(s.snapDist, 4, 30, 12));
        if (Array.isArray(s.colW) && s.colW.length === 3) {
            let a = s.colW.map(v => ART1_clampNum(v, 0.08, 0.84, 0.33));
            let sum = a[0] + a[1] + a[2];
            this.colW = sum > 0 ? a.map(v => v / sum) : [0.24, 0.48, 0.28];
        } else this.colW = d.colW.slice();
        this.panels = d.panels;
        if (s.panels && typeof s.panels === "object") {
            PANEL_IDS.forEach(id => {
                let src = s.panels[id], def = PANEL_DEFS[id], dst = this.panels[id];
                if (!src || typeof src !== "object") return;
                dst.col = [0, 1, 2].indexOf(src.col) >= 0 ? src.col : def.col;
                dst.order = typeof src.order === "number" ? src.order : def.order;
                dst.visible = typeof src.visible === "boolean" ? src.visible : def.visible;
                dst.float = !!src.float;
                dst.sizeMode = ["auto", "square", "flex", "px"].indexOf(src.sizeMode) >= 0 ? src.sizeMode : def.sizeMode;
                dst.weight = ART1_clampNum(src.weight, 0.05, 5, def.weight);
                dst.pxH = Math.round(ART1_clampNum(src.pxH, 24, 2000, def.pxH));
                dst.minH = def.minH;
                dst.mode = def.modes.indexOf(src.mode) >= 0 ? src.mode : def.mode;
                dst.fx = ART1_clampNum(src.fx, 0, 0.95, def.fx);
                dst.fy = ART1_clampNum(src.fy, 0, 0.95, def.fy);
                dst.fw = ART1_clampNum(src.fw, 0.06, 1.0, def.fw);
                dst.fh = ART1_clampNum(src.fh, 0.04, 1.0, def.fh);
            });
        }
        this.zOrder = Array.isArray(s.zOrder) ? s.zOrder.filter(id => hasOwn(PANEL_DEFS, id)) : [];
        PANEL_IDS.forEach(id => { if (this.zOrder.indexOf(id) < 0) this.zOrder.push(id); });
        if (!quiet) {
            this.save();
            this.syncLinkedModes();
            this.compute();
            Paint.all();
        }
    },
    reset() {
        let d = this.defaults();
        this.restore(d, true);
        this._custom = false;
        try { window.SetProperty("Layout.Cfg", ""); } catch (e) { ErrLog.note("LayoutMgr.reset:7040", e); }
        this.syncLinkedModes();
        this.compute();
        Paint.all();
    },
    syncLinkedModes() {
        try {
            if (mainApp && mainApp.left) {
                let m = this.panels.slot1.mode;
                if (BOTTOM_MODES.indexOf(m) >= 0) {
                    mainApp.left.bottomMode = m;
                    window.SetProperty("Bottom.Mode", m);
                    Lyrics.sync();
                }
            }
            if (AppState.art2 && this.panels.art2) {
                AppState.art2.mode = this.panels.art2.mode;
                Art2.save();
            }
        } catch (e) { ErrLog.note("LayoutMgr.syncLinkedModes:7059", e); }
    },
    applyPreset(name) {
        let d = this.defaults();
        if (name === "classic") { this.restore(d); return; }
        if (name === "focus") {
            d.colW = [0.22, 0.78, 0.0];
            d.panels.slot1.visible = false;
            d.panels.albumart.visible = false;
            d.panels.nowplaying.col = 0; d.panels.nowplaying.order = 1; d.panels.nowplaying.mode = "compact"; d.panels.nowplaying.weight = 0.42;
            d.panels.playlists.weight = 0.58;
            d.panels.quickbar.col = 0; d.panels.quickbar.order = 2; d.panels.quickbar.mode = "6btn";
            this.restore(d); return;
        }
        if (name === "studio") {
            d.colW = [0.26, 0.46, 0.28];
            d.panels.playlists.weight = 0.42;
            d.panels.slot1.visible = false;
            d.panels.dsp.visible = true; d.panels.dsp.col = 0; d.panels.dsp.order = 1;
            d.panels.shortcuts.visible = true; d.panels.shortcuts.col = 0; d.panels.shortcuts.order = 2; d.panels.shortcuts.weight = 0.46;
            d.panels.spectrum.visible = true; d.panels.spectrum.col = 2; d.panels.spectrum.order = 2; d.panels.spectrum.sizeMode = "px"; d.panels.spectrum.pxH = 96;
            d.panels.quickbar.order = 3; d.panels.quickbar.mode = "6btn";
            this.restore(d); return;
        }
        if (name === "showcase") {
            d.colW = [0.24, 0.48, 0.28];
            d.panels.spectrum.visible = true; d.panels.spectrum.col = 1; d.panels.spectrum.order = 2; d.panels.spectrum.sizeMode = "px"; d.panels.spectrum.pxH = 84;
            d.panels.search.order = 3;
            d.panels.art2.visible = true; d.panels.art2.float = false; d.panels.art2.col = 0; d.panels.art2.order = 1;
            d.panels.slot1.order = 2; d.panels.slot1.mode = "lyrics";
            d.panels.quickbar.mode = "6btn";
            this.restore(d); return;
        }
        if (name === "mini" || name === "bio") {
            let P = d.panels;
            PANEL_IDS.forEach(id => { P[id].visible = false; });
            let on = (id, col, order, mode, size, w) => { let p = P[id]; p.visible = true; p.col = col; p.order = order; if (mode) p.mode = mode; if (size) p.sizeMode = size; if (w) p.weight = w; };
            if (name === "mini") {
                d.colW = [0.34, 0.66, 0.0];
                on("albumart", 0, 0, "square", "square");
                on("nowplaying", 1, 0, "compact", "flex");
                on("quickbar", 1, 1, "compact");
            } else {
                d.colW = [0.40, 0.60, 0.0];
                on("albumart", 0, 0, "square", "square");
                on("nowplaying", 0, 1, "full", "flex");
                on("quickbar", 0, 2, "6btn");
                on("bio", 1, 0, "full", "flex", 1.0);
                on("slot1", 1, 1, "lyrics", "flex", 0.8);
            }
            this.restore(d); return;
        }
    },
    isVisible(id) { let p = this.panels[id]; return !!(p && p.visible); },
    isFloating(id) { let p = this.panels[id]; return !!(p && p.visible && p.float); },
    getMode(id) { let p = this.panels[id]; return p ? p.mode : PANEL_DEFS[id].mode; },
    setVisible(id, on) {
        let p = this.panels[id]; if (!p) return;
        p.visible = !!on;
        this.save(); this.compute();
        try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.setVisible:7119", e); }
        try { if (mainApp && mainApp.spectrumPanel) mainApp.spectrumPanel.sync(); } catch (e) { ErrLog.note("LayoutMgr.setVisible:7120", e); }
        Paint.all();
    },
    setMode(id, m) {
        let p = this.panels[id], def = PANEL_DEFS[id];
        if (!p || !def || def.modes.indexOf(m) < 0) return;
        p.mode = m;
        if (id === "albumart") p.sizeMode = m === "fill" ? "flex" : "square";
        this.save(); this.syncLinkedModes(); this.compute();
        try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.setMode:7129", e); }
        Paint.all();
    },
    cycleMode(id) {
        let p = this.panels[id], def = PANEL_DEFS[id];
        if (!p || !def) return;
        let idx = (def.modes.indexOf(p.mode) + 1) % def.modes.length;
        this.setMode(id, def.modes[idx]);
    },
    toggleFloat(id) {
        let p = this.panels[id]; if (!p) return;
        let W = Math.max(400, AppState.w || 1366), H = Math.max(300, AppState.h || 768);
        if (!p.float) {
            let b = this.boxes[id];
            if (b && b.w > 20 && b.h > 20) {
                p.fx = clamp01(b.x / W); p.fy = clamp01(b.y / H);
                p.fw = Math.max(0.10, Math.min(0.95, b.w / W)); p.fh = Math.max(0.08, Math.min(0.95, b.h / H));
            }
            p.float = true;
            this.bringToFront(id);
        } else {
            p.float = false;
        }
        this.save(); this.compute();
        try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.toggleFloat:7153", e); }
        Paint.all();
    },
    bringToFront(id) {
        let i = this.zOrder.indexOf(id);
        if (i >= 0) this.zOrder.splice(i, 1);
        this.zOrder.push(id);
    },
    dockedInCol(c) {
        return PANEL_IDS.filter(id => {
            let p = this.panels[id];
            return p && p.visible && !p.float && p.col === c;
        }).sort((a, b) => (this.panels[a].order - this.panels[b].order) || (PANEL_IDS.indexOf(a) - PANEL_IDS.indexOf(b)));
    },
    normalizeColOrder(c) {
        let list = this.dockedInCol(c);
        list.forEach((id, idx) => { this.panels[id].order = idx; });
    },
    moveOrder(id, dir) {
        let p = this.panels[id]; if (!p || p.float) return;
        let list = this.dockedInCol(p.col), idx = list.indexOf(id), ni = idx + dir;
        if (idx < 0 || ni < 0 || ni >= list.length) return;
        list.splice(idx, 1); list.splice(ni, 0, id);
        list.forEach((pid, k) => { this.panels[pid].order = k; });
        this.save(); this.compute();
        try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.moveOrder:7178", e); }
        Paint.all();
    },
    autoHFor(id) {
        let m = this.getMode(id);
        if (id === "tabs") {
            if (!isProtectedPlaylist(plman.ActivePlaylist) && m !== "always") return 0;
            return m === "compact" ? fitH("TabOn", 28, 6) : fitH("TabOn", 36, 12);
        }
        if (id === "search") return m === "compact" ? fitH("SearchF", 26, 6) : fitH("SearchF", 32, 10);
        if (id === "quickbar") return m === "compact" ? fitH("Bold", 28, 6) : fitH("Bold", 38, 10);
        return this.panels[id].pxH;
    },
    computeCols(useCols, W, isDefault3) {
        let out = [{ x: 0, w: 0 }, { x: 0, w: 0 }, { x: 0, w: 0 }];
        if (!useCols.length) return out;
        if (isDefault3 && useCols.length === 3) {
            let lw = Math.round(Math.max(240, W * 0.24));
            let rw = Math.round(Math.max(280, W * 0.28));
            if (lw + rw > W - 200) { let k = Math.max(0, W - 200) / (lw + rw); lw = Math.round(lw * k); rw = Math.round(rw * k); }
            let cw = Math.max(1, W - lw - rw);
            out[0] = { x: 0, w: lw }; out[1] = { x: lw, w: cw }; out[2] = { x: lw + cw, w: rw };
            return out;
        }
        let tot = useCols.reduce((s, c) => s + Math.max(0.08, this.colW[c]), 0) || 1;
        let minW = Math.min(150, Math.floor(W / useCols.length));
        let cx = 0;
        for (let i = 0; i < useCols.length; i++) {
            let c = useCols[i];
            let w = (i === useCols.length - 1) ? Math.max(1, W - cx)
                  : Math.max(minW, Math.round(W * (Math.max(0.08, this.colW[c]) / tot)));
            if (i < useCols.length - 1) {
                let remMin = (useCols.length - 1 - i) * minW;
                w = Math.min(w, Math.max(minW, W - cx - remMin));
            }
            out[c] = { x: cx, w: w };
            cx += w;
        }
        return out;
    },
    compute() {
        let W = AppState.w, H = AppState.h;
        if (!(W > 0) || !(H > 0)) return;
        let pad = this.gap;
        let isDef3 = Math.abs(this.colW[0] - 0.24) < 0.002 && Math.abs(this.colW[1] - 0.48) < 0.002 && Math.abs(this.colW[2] - 0.28) < 0.002;
        let activeCols = [0, 1, 2].filter(c => this.dockedInCol(c).length > 0);
        let useCols = this.editMode ? [0, 1, 2] : activeCols;
        this.vCols = this.computeCols([0, 1, 2], W, isDef3);
        this.cols = this.computeCols(useCols, W, isDef3);
        this.boxes = {};
        this.colSeams = [];
        this.rowSeams = [];

        for (let i = 0; i < useCols.length - 1; i++) {
            let cL = useCols[i], cR = useCols[i + 1];
            this.colSeams.push({ left: cL, right: cR, x: this.cols[cR].x });
        }

        useCols.forEach(c => {
            let col = this.cols[c];
            let items = this.dockedInCol(c);
            let active = [];
            items.forEach(id => {
                let p = this.panels[id];
                let ah = p.sizeMode === "auto" ? this.autoHFor(id) : -1;
                if (ah === 0) { this.boxes[id] = { x: col.x + pad, y: pad, w: Math.max(20, col.w - pad * 2), h: 0 }; return; }
                active.push({ id: id, p: p, ah: ah });
            });
            let n = active.length;
            if (!n) return;
            let innerX = col.x + pad, innerW = Math.max(20, col.w - pad * 2);
            let avail = Math.max(40, H - pad * 2 - pad * (n - 1));
            let hs = solveColumn(active.map(it => ({ id: it.id, mode: it.p.sizeMode, min: it.p.sizeMode === "auto" ? it.ah : it.p.minH,
                pref: it.p.sizeMode === "auto" ? it.ah : (it.p.sizeMode === "square" ? innerW : it.p.pxH), weight: it.p.weight })), avail);
            let cy = pad;
            for (let i = 0; i < active.length; i++) {
                let it = active[i], h = hs[it.id];
                this.boxes[it.id] = { x: innerX, y: cy, w: innerW, h: h };
                if (i < active.length - 1) {
                    let nx = active[i + 1];
                    if (it.p.sizeMode !== "auto" || nx.p.sizeMode !== "auto") {
                        this.rowSeams.push({ col: c, topId: it.id, botId: nx.id, x: innerX, w: innerW, y: cy + h + pad / 2 });
                    }
                }
                cy += h + pad;
            }
        });

        PANEL_IDS.forEach(id => {
            let p = this.panels[id];
            if (!p || !p.visible || !p.float) return;
            let mw = Math.max(120, Math.round(W * p.fw));
            let mh = Math.max(p.minH, Math.round(H * p.fh));
            mw = Math.min(W - pad * 2, mw); mh = Math.min(H - pad * 2, mh);
            let mx = Math.max(pad, Math.min(W - pad - mw, Math.round(W * p.fx)));
            let my = Math.max(pad, Math.min(H - pad - mh, Math.round(H * p.fy)));
            this.boxes[id] = { x: mx, y: my, w: mw, h: mh };
        });

        try {
            if (mainApp) {
                if (mainApp.left) {
                    let pb = this.boxes.playlists || this.boxes.slot1;
                    if (pb) { mainApp.left.x = pb.x - pad; mainApp.left.w = pb.w + pad * 2; mainApp.left.h = H; }
                }
                if (mainApp.center) {
                    let bb = this.boxes.browser || this.boxes.tabs || this.boxes.search;
                    if (bb) { mainApp.center.x = bb.x - pad; mainApp.center.w = bb.w + pad * 2; mainApp.center.h = H; }
                }
                if (mainApp.right) {
                    let rb = this.boxes.nowplaying || this.boxes.albumart;
                    if (rb) { mainApp.right.x = rb.x - pad; mainApp.right.w = rb.w + pad * 2; mainApp.right.h = H; }
                }
                if (mainApp.customEngine) {
                    let qb = this.boxes.quickbar;
                    if (qb) { mainApp.customEngine.x = qb.x - pad; mainApp.customEngine.y = 0; mainApp.customEngine.w = qb.w + pad * 2; mainApp.customEngine.h = H; }
                }
            }
        } catch (e) { ErrLog.note("LayoutMgr.compute:7296", e); }
    },
    box(id) {
        if (hasOwn(this.boxes, id)) return this.boxes[id];
        return { x: 10, y: 10, w: Math.max(120, (AppState.w || 800) * 0.24), h: Math.max(80, (AppState.h || 600) * 0.4) };
    },
    expandDirty(x, y, w, h) {
        let r = { x: x, y: y, w: w, h: h };
        for (let g = 0; g < 4; g++) {
            let ch = false;
            for (let i = 0; i < PANEL_IDS.length; i++) {
                let id = PANEL_IDS[i];
                if (!this.isFloating(id)) continue;
                let b = this.boxes[id];
                if (!b || b.h <= 0) continue;
                let bx = b.x - 4, by = b.y - 4, bw = b.w + 8, bh = b.h + 8;
                if (r.x < bx + bw && r.x + r.w > bx && r.y < by + bh && r.y + r.h > by &&
                    !(r.x <= bx && r.y <= by && r.x + r.w >= bx + bw && r.y + r.h >= by + bh)) {
                    let x2 = Math.max(r.x + r.w, bx + bw), y2 = Math.max(r.y + r.h, by + bh);
                    r.x = Math.min(r.x, bx); r.y = Math.min(r.y, by); r.w = x2 - r.x; r.h = y2 - r.y; ch = true;
                }
            }
            if (!ch) break;
        }
        return r;
    },
    panelAt(x, y) {
        let visFloat = this.zOrder.filter(id => this.isFloating(id) && this.boxes[id] && this.boxes[id].h > 0);
        for (let i = visFloat.length - 1; i >= 0; i--) {
            let b = this.boxes[visFloat[i]];
            if (pointInRect(x, y, b.x, b.y, b.w, b.h)) return visFloat[i];
        }
        for (let i = 0; i < PANEL_IDS.length; i++) {
            let id = PANEL_IDS[i], p = this.panels[id], b = this.boxes[id];
            if (p && p.visible && !p.float && b && b.h > 0 && pointInRect(x, y, b.x, b.y, b.w, b.h)) return id;
        }
        return null;
    },
    snapRect(id, x, y, w, h, resizing) {
        let W = AppState.w, H = AppState.h, pad = this.gap, th = this.snapDist;
        let guides = [];
        if (!this.snapOn || utils.IsKeyPressed(17)) return { x: x, y: y, w: w, h: h, guides: guides };
        let xs = [pad, W - pad], ys = [pad, H - pad], xCenters = [];
        this.vCols.forEach(c => {
            if (c.w <= 0) return;
            xs.push(c.x + pad, c.x + c.w - pad);
            xCenters.push(c.x + c.w / 2);
        });
        PANEL_IDS.forEach(oid => {
            if (oid === id || !this.isVisible(oid)) return;
            let o = this.boxes[oid]; if (!o || o.h <= 0) return;
            xs.push(o.x, o.x + o.w, o.x - pad, o.x + o.w + pad);
            ys.push(o.y, o.y + o.h, o.y - pad, o.y + o.h + pad);
        });
        if (!resizing) {
            let bx = null, bd = th + 1;
            xs.forEach(t => {
                let dL = Math.abs(x - t); if (dL < bd) { bd = dL; bx = { nx: t, g: t }; }
                let dR = Math.abs((x + w) - t); if (dR < bd) { bd = dR; bx = { nx: t - w, g: t }; }
            });
            xCenters.forEach(cx => {
                let dC = Math.abs((x + w / 2) - cx); if (dC < bd) { bd = dC; bx = { nx: Math.round(cx - w / 2), g: cx }; }
            });
            if (bx) { x = bx.nx; guides.push({ axis: "x", pos: bx.g }); }

            let by = null, bdy = th + 1;
            ys.forEach(t => {
                let dT = Math.abs(y - t); if (dT < bdy) { bdy = dT; by = { ny: t, g: t }; }
                let dB = Math.abs((y + h) - t); if (dB < bdy) { bdy = dB; by = { ny: t - h, g: t }; }
            });
            if (by) { y = by.ny; guides.push({ axis: "y", pos: by.g }); }
        } else {
            let bx = null, bd = th + 1;
            xs.forEach(t => { let d = Math.abs((x + w) - t); if (d < bd) { bd = d; bx = t; } });
            if (bx !== null) { w = Math.max(80, bx - x); guides.push({ axis: "x", pos: bx }); }
            let by = null, bdy = th + 1;
            ys.forEach(t => { let d = Math.abs((y + h) - t); if (d < bdy) { bdy = d; by = t; } });
            if (by !== null) { h = Math.max(36, by - y); guides.push({ axis: "y", pos: by }); }
        }
        return { x: Math.max(0, Math.min(W - w, x)), y: Math.max(0, Math.min(H - h, y)), w: w, h: h, guides: guides };
    },
    computeDropHint(dragId, mx, my) {
        if (utils.IsKeyPressed(16) || this.panels[dragId].float) return null;
        let c = -1;
        for (let i = 0; i < 3; i++) {
            let col = this.cols[i];
            if (col.w > 0 && mx >= col.x && mx <= col.x + col.w) { c = i; break; }
        }
        if (c < 0) return null;
        let list = this.dockedInCol(c).filter(id => id !== dragId && this.boxes[id] && this.boxes[id].h > 0);
        if (!list.length) return { kind: "col", col: c, order: 0, box: { x: this.cols[c].x + this.gap, y: this.gap, w: this.cols[c].w - this.gap * 2, h: AppState.h - this.gap * 2 } };
        for (let i = 0; i < list.length; i++) {
            let tid = list[i], tb = this.boxes[tid];
            if (my >= tb.y - this.gap && my <= tb.y + tb.h + this.gap) {
                let rel = (my - tb.y) / Math.max(1, tb.h);
                if (rel < 0.25) return { kind: "before", col: c, target: tid, y: tb.y - 3, x: tb.x, w: tb.w };
                if (rel > 0.75) return { kind: "after", col: c, target: tid, y: tb.y + tb.h + 3, x: tb.x, w: tb.w };
                return { kind: "swap", col: c, target: tid, box: tb };
            }
        }
        let last = this.boxes[list[list.length - 1]];
        if (my < this.boxes[list[0]].y) return { kind: "before", col: c, target: list[0], y: this.boxes[list[0]].y - 3, x: last.x, w: last.w };
        return { kind: "after", col: c, target: list[list.length - 1], y: last.y + last.h + 3, x: last.x, w: last.w };
    },
    applyDrop(dragId, hint) {
        let p = this.panels[dragId];
        if (!hint) return;
        let oldCol = p.col, oldOrder = p.order;
        p.float = false;
        if (hint.kind === "swap") {
            let tp = this.panels[hint.target];
            p.col = tp.col; p.order = tp.order;
            tp.col = oldCol; tp.order = oldOrder;
            this.normalizeColOrder(p.col);
            this.normalizeColOrder(oldCol);
        } else if (hint.kind === "col") {
            p.col = hint.col; p.order = 0;
            this.normalizeColOrder(oldCol);
            this.normalizeColOrder(p.col);
        } else {
            p.col = hint.col;
            let list = this.dockedInCol(hint.col).filter(id => id !== dragId);
            let idx = list.indexOf(hint.target);
            if (idx < 0) idx = list.length;
            else if (hint.kind === "after") idx++;
            list.splice(idx, 0, dragId);
            list.forEach((pid, k) => { this.panels[pid].order = k; });
            if (oldCol !== hint.col) this.normalizeColOrder(oldCol);
        }
    },
    editPills(id, b) {
        let p = this.panels[id], def = PANEL_DEFS[id];
        let sh = Math.max(16, Math.min(24, b.h - 6)), by = b.y + 3 + Math.round((sh - 18) / 2), bh = 18, rx = b.x + b.w - 7;
        let out = { strip: { x: b.x + 3, y: b.y + 3, w: b.w - 6, h: sh }, close: null, flt: null, mode: null, left: rx,
                    grip: p.float ? { x: b.x + b.w - 18, y: b.y + b.h - 18, w: 16, h: 16 } : null };
        if (b.w >= 130) {
            out.close = { x: rx - 20, y: by, w: 20, h: bh }; rx -= 24;
            out.flt = { x: rx - 44, y: by, w: 44, h: bh }; rx -= 48;
            if (b.w >= 250 && def.modes.length > 1) {
                let mw = Math.max(58, Math.min(112, String(p.mode).length * 7 + 28));
                out.mode = { x: rx - mw, y: by, w: mw, h: bh }; rx -= mw + 4;
            }
        }
        out.left = rx;
        return out;
    },
    drawPanelById(gr, id) {
        let b = this.boxes[id];
        if (!b || b.h <= 0) return;
        if (id === "playlists") mainApp.left.drawPlaylists(gr);
        else if (id === "slot1") mainApp.left.drawBottom(gr, AppState.colors);
        else if (id === "tabs") mainApp.center.drawTabs(gr);
        else if (id === "browser") mainApp.center.drawBrowser(gr);
        else if (id === "search") mainApp.center.drawSearch(gr);
        else if (id === "albumart") mainApp.right.drawArt(gr);
        else if (id === "nowplaying") mainApp.right.drawInfo(gr);
        else if (id === "quickbar") mainApp.customEngine.draw(gr);
        else if (id === "dsp") mainApp.dspSection.draw(gr);
        else if (id === "shortcuts") mainApp.shortcutPanel.draw(gr);
        else if (id === "details") mainApp.detailsPanel.draw(gr);
        else if (id === "spectrum") mainApp.spectrumPanel.draw(gr);
        else if (id === "art2") mainApp.art2Panel.draw(gr);
        else if (id === "bio") mainApp.bioPanel.draw(gr);
        else if (id === "radio") mainApp.radioPanel.draw(gr);
    },
    drawPanels(gr, force) {
        let docked = PANEL_IDS.filter(id => this.isVisible(id) && !this.isFloating(id));
        let flts = this.zOrder.filter(id => this.isFloating(id));
        let drawList = docked.concat(flts);
        for (let i = 0; i < drawList.length; i++) {
            let id = drawList[i], b = this.boxes[id];
            if (!b || b.h <= 0) continue;
            if (force || Paint.wants(b.x - 4, b.y - 4, b.w + 8, b.h + 8) ||
				((id === "tabs" || id === "search") && Paint.wantsX(b.x - 4, b.w + 8))) {
                TextQ.apply(gr, true);
                safeCall(() => this.drawPanelById(gr, id));
            }
        }
        Suggest.draw(gr, mainApp.center.searchBox);
        if (this.editMode && !AppState.offscreenRender) this.drawEditOverlay(gr);
    },
    drawEditOverlay(gr) {
        let c = AppState.colors, W = AppState.w;
        this.colSeams.forEach(s => {
            gr.DrawLine(s.x, 8, s.x, AppState.h - 8, 2, withAlpha(c.gold, 130));
            roundBox(gr, s.x - 7, Math.round(AppState.h / 2) - 16, 14, 32, 6, withAlpha(c.bg, 220), c.gold);
            gr.GdiDrawText("\u2194", FONTS.Small, c.gold, s.x - 7, Math.round(AppState.h / 2) - 16, 14, 32, DT_CENTRE_ELLIPSIS);
        });
        this.rowSeams.forEach(s => {
            roundBox(gr, s.x + Math.round(s.w / 2) - 18, s.y - 5, 36, 10, 5, withAlpha(c.bg, 220), c.accent);
        });
        let order = PANEL_IDS.filter(id => this.isVisible(id) && !this.isFloating(id)).concat(this.zOrder.filter(id => this.isFloating(id)));
        order.forEach(id => {
            let b = this.boxes[id]; if (!b || b.h <= 0) return;
            let p = this.panels[id], P = this.editPills(id, b);
            let isDrag = !!(this.drag && this.drag.id === id), hot = isDrag || this.hoverId === id;
            let edge = hot ? c.gold : withAlpha(c.accent, 150);
            roundBox(gr, b.x, b.y, b.w, b.h, 12, withAlpha(c.bg, hot ? 70 : 105), edge, hot ? 2 : 1);
            let S = P.strip;
            roundBox(gr, S.x, S.y, S.w, S.h, 8, withAlpha(c.bg, 240), hot ? c.gold : c.border);
            let gx = S.x + 8, gy = S.y + Math.round((S.h - 10) / 2);
            for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) gr.FillSolidRect(gx + q * 4, gy + r * 4, 2, 2, hot ? c.gold : c.textSub);
            let tagW = P.left - (S.x + 22) - 6;
            if (tagW > 24) gr.GdiDrawText(PANEL_DEFS[id].label + (p.float ? "  (floating)" : ""), FONTS.Small, hot ? c.gold : c.text, S.x + 22, S.y, tagW, S.h, DT_ELLIPSIS_VCENTER);
            if (P.mode) {
                roundBox(gr, P.mode.x, P.mode.y, P.mode.w, P.mode.h, 5, withAlpha(c.bg, 225), c.accent);
                gr.GdiDrawText(p.mode + " \u25B8", FONTS.Small, c.accent, P.mode.x, P.mode.y, P.mode.w, P.mode.h, DT_CENTRE_ELLIPSIS);
            }
            if (P.flt) {
                roundBox(gr, P.flt.x, P.flt.y, P.flt.w, P.flt.h, 5, p.float ? COL_ACTIVE : withAlpha(c.bg, 225), p.float ? c.gold : c.border);
                gr.GdiDrawText(p.float ? "Dock" : "Float", FONTS.Small, p.float ? c.gold : c.text, P.flt.x, P.flt.y, P.flt.w, P.flt.h, DT_CENTRE_ELLIPSIS);
            }
            if (P.close) {
                roundBox(gr, P.close.x, P.close.y, P.close.w, P.close.h, 5, withAlpha(c.toriiRed, 200), c.toriiRed);
                gr.GdiDrawText("\u00D7", FONTS.Small, c.bg, P.close.x, P.close.y, P.close.w, P.close.h, DT_CENTRE_ELLIPSIS);
            }
            if (P.grip) {
                roundBox(gr, P.grip.x, P.grip.y, P.grip.w, P.grip.h, 4, withAlpha(c.accent, 220), c.bg);
                gr.GdiDrawText("\u21F2", FONTS.Small, c.bg, P.grip.x, P.grip.y, P.grip.w, P.grip.h, DT_CENTRE_ELLIPSIS);
            }
        });
        if (this.drag && this.drag.kind === "panel") {
            let d = this.drag;
            this.snapGuides.forEach(g => {
                if (g.axis === "x") gr.DrawLine(g.pos, 0, g.pos, AppState.h, 1, c.gold);
                else gr.DrawLine(0, g.pos, AppState.w, g.pos, 1, c.gold);
            });
            if (this.dropHint) {
                let h = this.dropHint;
                if (h.kind === "swap" || h.kind === "col") {
                    roundBox(gr, h.box.x, h.box.y, h.box.w, h.box.h, 10, withAlpha(c.accent, 45), c.gold, 2);
                    gr.GdiDrawText(h.kind === "swap" ? "SWAP" : "DOCK HERE", FONTS.Bold, c.gold, h.box.x, h.box.y, h.box.w, h.box.h, DT_CENTRE_ELLIPSIS);
                } else {
                    gr.FillSolidRect(h.x, h.y - 2, h.w, 4, c.gold);
                }
            }
            roundBox(gr, d.gx, d.gy, d.gw, d.gh, 10, withAlpha(c.accent, 35), c.gold, 2);
        }
        let hidden = PANEL_IDS.filter(id => !this.isVisible(id));
        let bw = Math.min(W - 20, 660), bx = Math.round((W - bw) / 2), by = 6, rowH = 24;
        let boxH = rowH + (hidden.length ? 28 : 0);
        if (this.bannerPos === undefined) {
            this.bannerPos = null;
            try { let v = JSON.parse(window.GetProperty("Edit.Banner", "")); if (v && typeof v.x === "number" && typeof v.y === "number") this.bannerPos = { x: v.x, y: v.y }; } catch (e) { ErrLog.note("LayoutMgr.drawEditOverlay:7538", e); }
        }
        if (this.bannerPos) {
            bx = Math.max(0, Math.min(W - bw, Math.round(this.bannerPos.x)));
            by = Math.max(0, Math.min(AppState.h - boxH - 4, Math.round(this.bannerPos.y)));
        }
        let dragB = !!(this.drag && this.drag.kind === "banner");
        roundBox(gr, bx, by, bw, boxH + 4, 10, withAlpha(c.bg, dragB ? 200 : 240), c.gold, 1.5);
        let doneW = 56, done = { x: bx + bw - doneW - 8, y: by + 3, w: doneW, h: 18 };
        roundBox(gr, done.x, done.y, done.w, done.h, 6, COL_ACTIVE, c.gold);
        gr.GdiDrawText("Done", FONTS.Small, c.gold, done.x, done.y, done.w, done.h, DT_CENTRE_ELLIPSIS);
        gr.GdiDrawText("Edit layout  \u2022  Drag a title bar to move  \u2022  Drag the seams to resize  \u2022  Ctrl = free snap", FONTS.Small, c.gold, bx + 12, by + 2, bw - doneW - 28, 20, DT_ELLIPSIS_VCENTER);
        let chips = [];
        if (hidden.length) {
            let cx = bx + 12, cy = by + 28, lbl = "Hidden panels:";
            let lw = Math.ceil(gr.CalcTextWidth(lbl, FONTS.Small)) + 8;
            gr.GdiDrawText(lbl, FONTS.Small, c.textSub, cx, cy, lw, 20, DT_ELLIPSIS_VCENTER);
            cx += lw;
            for (let i = 0; i < hidden.length; i++) {
                let t = "+ " + PANEL_DEFS[hidden[i]].label, w = Math.ceil(gr.CalcTextWidth(t, FONTS.Small)) + 16;
                if (cx + w > bx + bw - 10) break;
                roundBox(gr, cx, cy, w, 20, 6, withAlpha(c.bg, 225), c.accent);
                gr.GdiDrawText(t, FONTS.Small, c.accent, cx, cy, w, 20, DT_CENTRE_ELLIPSIS);
                chips.push({ id: hidden[i], x: cx, y: cy, w: w, h: 20 });
                cx += w + 6;
            }
        }
        this.editUI = { done: done, chips: chips, banner: { x: bx, y: by, w: bw, h: boxH + 4 } };
    },
    editDown(x, y) {
        if (!this.editMode) return false;
        let ui = this.editUI;
        if (ui) {
            if (pointInRect(x, y, ui.done.x, ui.done.y, ui.done.w, ui.done.h)) {
                this.editMode = false; this.compute();
                try { mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.editDown:7573", e); }
                Paint.all(); return true;
            }
            for (let i = 0; i < ui.chips.length; i++) {
                let ch = ui.chips[i];
                if (pointInRect(x, y, ch.x, ch.y, ch.w, ch.h)) { this.setVisible(ch.id, true); return true; }
            }
            let bn = ui.banner;
            if (bn && pointInRect(x, y, bn.x, bn.y, bn.w, bn.h)) { this.drag = { kind: "banner", dx: x - bn.x, dy: y - bn.y }; Paint.all(); return true; }
        }
        for (let i = 0; i < this.colSeams.length; i++) {
            let s = this.colSeams[i];
            if (Math.abs(x - s.x) <= 7) {
                this.drag = { kind: "colSeam", left: s.left, right: s.right, x0: x, w0: [this.colW[0], this.colW[1], this.colW[2]], tot: this.cols[s.left].w + this.cols[s.right].w, l0: this.cols[s.left].w };
                return true;
            }
        }
        for (let i = 0; i < this.rowSeams.length; i++) {
            let s = this.rowSeams[i];
            if (x >= s.x && x <= s.x + s.w && Math.abs(y - s.y) <= 6) {
                let topB = this.boxes[s.topId], botB = this.boxes[s.botId];
                this.drag = { kind: "rowSeam", seam: s, y0: y, th0: topB.h, bh0: botB.h };
                return true;
            }
        }
        let id = this.panelAt(x, y);
        if (!id) return false;
        let b = this.boxes[id], p = this.panels[id], P = this.editPills(id, b);
        if (p.float) this.bringToFront(id);
        if (P.close && pointInRect(x, y, P.close.x, P.close.y, P.close.w, P.close.h)) { this.setVisible(id, false); return true; }
        if (P.flt && pointInRect(x, y, P.flt.x, P.flt.y, P.flt.w, P.flt.h)) { this.toggleFloat(id); return true; }
        if (P.mode && pointInRect(x, y, P.mode.x, P.mode.y, P.mode.w, P.mode.h)) { this.cycleMode(id); return true; }
        if (P.grip && pointInRect(x, y, P.grip.x - 4, P.grip.y - 4, P.grip.w + 8, P.grip.h + 8)) {
            this.drag = { kind: "resize", id: id, x0: x, y0: y, bx0: b.x, by0: b.y, w0: b.w, h0: b.h };
            return true;
        }
        this.drag = { kind: "panel", id: id, x0: x, y0: y, bx0: b.x, by0: b.y, gx: b.x, gy: b.y, gw: b.w, gh: b.h };
        this.snapGuides = []; this.dropHint = null;
        Paint.all();
        return true;
    },
    editMove(x, y) {
        let d = this.drag;
        if (!d) {
            let hid = this.panelAt(x, y);
            if (hid !== this.hoverId) { this.hoverId = hid; Paint.all(); }
            return false;
        }
        let W = AppState.w, H = AppState.h;
        if (d.kind === "banner") {
            this.bannerPos = { x: x - d.dx, y: y - d.dy };
            Paint.all(); return true;
        }
        if (d.kind === "colSeam") {
            let dx = x - d.x0, newL = Math.max(150, Math.min(d.tot - 150, d.l0 + dx)), newR = d.tot - newL;
            let sumLR = d.w0[d.left] + d.w0[d.right];
            this.colW[d.left] = sumLR * (newL / d.tot);
            this.colW[d.right] = sumLR * (newR / d.tot);
            this.compute();
            try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.editMove:7632", e); }
            Paint.all(); return true;
        }
        if (d.kind === "rowSeam") {
            let s = d.seam, tp = this.panels[s.topId], bp = this.panels[s.botId];
            let dy = y - d.y0, tot = d.th0 + d.bh0;
            let newT = Math.max(tp.minH, Math.min(tot - bp.minH, d.th0 + dy)), newB = tot - newT;
            if (tp.sizeMode === "flex" && bp.sizeMode === "flex") {
                let sw = tp.weight + bp.weight;
                tp.weight = Math.max(0.05, sw * (newT / tot));
                bp.weight = Math.max(0.05, sw * (newB / tot));
            } else {
                if (tp.sizeMode !== "auto") { tp.sizeMode = "px"; tp.pxH = Math.round(newT); }
                if (bp.sizeMode !== "auto") { bp.sizeMode = "px"; bp.pxH = Math.round(newB); }
            }
            this.compute();
            try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.editMove:7648", e); }
            Paint.all(); return true;
        }
        if (d.kind === "resize") {
            let nw = Math.max(100, d.w0 + (x - d.x0)), nh = Math.max(this.panels[d.id].minH, d.h0 + (y - d.y0));
            let sn = this.snapRect(d.id, d.bx0, d.by0, nw, nh, true);
            this.snapGuides = sn.guides;
            let p = this.panels[d.id];
            p.fw = Math.max(0.08, Math.min(0.98, sn.w / W)); p.fh = Math.max(0.05, Math.min(0.98, sn.h / H));
            this.compute(); Paint.all(); return true;
        }
        if (d.kind === "panel") {
            let nx = d.bx0 + (x - d.x0), ny = d.by0 + (y - d.y0);
            let p = this.panels[d.id];
            if (p.float || utils.IsKeyPressed(16)) {
                let sn = this.snapRect(d.id, nx, ny, d.gw, d.gh, false);
                d.gx = sn.x; d.gy = sn.y; this.snapGuides = sn.guides; this.dropHint = null;
                if (p.float) {
                    p.fx = clamp01(sn.x / W); p.fy = clamp01(sn.y / H);
                    this.compute();
                }
            } else {
                d.gx = nx; d.gy = ny; this.snapGuides = [];
                this.dropHint = this.computeDropHint(d.id, x, y);
            }
            Paint.all(); return true;
        }
        return false;
    },
    editUp(x, y) {
        let d = this.drag; if (!d) return false;
        this.drag = null;
        if (d.kind === "banner") {
            try { window.SetProperty("Edit.Banner", JSON.stringify(this.bannerPos)); } catch (e) { ErrLog.note("LayoutMgr.editUp:7681", e); }
            Paint.all(); return true;
        }
        if (d.kind === "panel" && this.dropHint) this.applyDrop(d.id, this.dropHint);
        this.snapGuides = []; this.dropHint = null;
        this.save(); this.compute();
        try { if (mainApp && mainApp.center) mainApp.center.updateList(); } catch (e) { ErrLog.note("LayoutMgr.editUp:7687", e); }
        Paint.all();
        return true;
    }
};
