
class SpectrumPanel {
    constructor() {
        this.bars = 28;
        this.levels = new Array(128).fill(0);
        this.peaks = new Array(128).fill(0);
        this.colorMode = "gradient";
        this.loadLook();
        this.timer = null;
        this.phase = 0;
        this._bridgeT = 0;
        this._lastStep = 0;
        this._bridgeVals = null;
        this.pills = [];
    }
    snapshot() {
		let f = {};
		try { let m = SpectrumFeeder.readCfg(); Object.keys(m).forEach(k => { f[k] = Number(m[k]); }); } catch (e) { ErrLog.note("SpectrumPanel.snapshot:8396", e); }
		return { bars: this.bars, colorMode: this.colorMode, feeder: f };
	}
    restoreFrom(s) {
        if (!s || typeof s !== "object") return false;
        this.bars = Math.round(ART1_clampNum(s.bars, 8, 128, 28));
        if (["gradient", "accent", "gold"].indexOf(s.colorMode) >= 0) this.colorMode = s.colorMode;
		if (s.feeder && typeof s.feeder === "object") {
			try {
				let m = SpectrumFeeder.readCfg();
				Object.keys(SPECTRUM_CFG_KEYS).forEach(k => {
					if (!hasOwn(s.feeder, k)) return;
					let n = Number(s.feeder[k]), r = SPECTRUM_CFG_KEYS[k];
					if (isFinite(n) && n >= r[0] && n <= r[1]) m[k] = String(n);
				});
			SpectrumFeeder.writeCfg(m);
		} catch (e) { ErrLog.note("SpectrumPanel.restoreFrom:8412", e); }
	}
        this.saveLook();
        this.repaint();
        return true;
    }
    saveLook() { try { window.SetProperty("Spectrum.Look", JSON.stringify({ bars: this.bars, colorMode: this.colorMode })); } catch (e) { ErrLog.note("SpectrumPanel.saveLook:8418", e); } }
    loadLook() {
        try {
            let s = JSON.parse(window.GetProperty("Spectrum.Look", "{}"));
            if (s && typeof s === "object") {
                if (typeof s.bars === "number") this.bars = Math.round(ART1_clampNum(s.bars, 8, 128, 28));
                if (["gradient", "accent", "gold"].indexOf(s.colorMode) >= 0) this.colorMode = s.colorMode;
            }
        } catch (e) { ErrLog.note("SpectrumPanel.loadLook:8426", e); }
    }
    isUsed() {
        if (GameMode.holds("spectrum")) return false;
        if (LayoutMgr.isVisible("spectrum")) return true;
        return LayoutMgr.isVisible("slot1") && mainApp && mainApp.left && mainApp.left.bottomMode === "spectrum";
    }sync() {
        let active = this.isUsed() && fb.IsPlaying && !fb.IsPaused && typeof setInterval === "function";
        if (active) SpectrumFeeder.autoStart();
        if (active && !this.timer) {
            this.timer = setInterval(() => {
                if (!this.isUsed()) { this.sync(); return; }
                if (AppState.terminalOpen) return;
                let now = Date.now(), base = UiFps.ms(), gap = Paint.pace(base);
                let el = this._lastStep ? now - this._lastStep : gap;
                if (el < gap * 0.75) return;
                this._lastStep = now;
                for (let k = Math.min(4, Math.max(1, Math.round(el / base))); k > 0; k--) this.step();
                this.repaint();
            }, Math.max(16, UiFps.ms()));
        } else if (!active && this.timer) {
            clearInterval(this.timer); this.timer = null;
        }
    }
    repaint() {
        if (LayoutMgr.isVisible("spectrum")) { let b = LayoutMgr.box("spectrum"); Paint.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); }
        if (LayoutMgr.isVisible("slot1") && mainApp && mainApp.left && mainApp.left.bottomMode === "spectrum") mainApp.left.repaintBottom();
    }
    readBridge() {
        let now = Date.now();
        if (now - this._bridgeT < 25) return this._bridgeVals;
        this._bridgeT = now;
        if (!SpectrumFeeder.running()) { this._bridgeVals = null; return null; }
        try {
            let p = SpectrumFeeder.out();
            if (art1Fso().FileExists(p)) {
                let raw = String(art1ReadText(p) || "").trim();
                if (raw) {
                    let vals = raw.split(/[,\s]+/).map(Number).filter(n => !isNaN(n));
                    if (vals.length >= 8) this._bridgeVals = vals;
                }
            }
        } catch (e) { ErrLog.note("SpectrumPanel.readBridge:8468", e); }
        return this._bridgeVals;
    }
    step() {
        let bridge = (fb.IsPlaying && !fb.IsPaused) ? this.readBridge() : null;
        let tg = bridge ? resampleBands(bridge, this.bars) : null;
        for (let i = 0; i < this.bars; i++) {
            let target = tg ? clamp01(tg[i]) : 0;
            if (target > this.levels[i]) this.levels[i] += (target - this.levels[i]) * 0.75;
            else this.levels[i] *= 0.8;
            if (this.levels[i] > this.peaks[i]) this.peaks[i] = this.levels[i];
            else this.peaks[i] = Math.max(0, this.peaks[i] - 0.015);
        }
    }
    draw(gr) {
        let b = LayoutMgr.box("spectrum"), c = AppState.colors;
        if (!b || b.w < 40 || b.h < 32) return;
        let flt = LayoutMgr.isFloating("spectrum");
        roundBox(gr, b.x, b.y, b.w, b.h, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), c.border, flt ? 1.5 : 1);
        this.drawIn(gr, { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 12 }, LayoutMgr.getMode("spectrum"));
    }
    drawIn(gr, rect, mode) {
        mode = mode || LayoutMgr.getMode("spectrum");
        if (rect.w < 40 || rect.h < 30) return;
        this.sync();
        let c = AppState.colors;
        this.pills = [];
        let headH = 20, held = GameMode.holds("spectrum");
        let bridge = (!held && fb.IsPlaying) ? this.readBridge() : null;
        gr.GdiDrawText((held ? "Spectrum (Game Mode)" : (bridge ? "Spectrum (Live)" : "Spectrum")) + " \u2022 " + mode, FONTS.Small, c.gold, rect.x, rect.y, Math.max(40, rect.w - 92), headH, DT_ELLIPSIS_VCENTER);
        let rx = rect.x + rect.w;
        let addPill = (k, lbl, w) => {
            rx -= w;
            roundBox(gr, rx, rect.y + 1, w, 18, 5, COL_HEADER, c.border);
            gr.GdiDrawText(lbl, FONTS.Small, c.accent, rx, rect.y + 1, w, 18, DT_CENTRE_ELLIPSIS);
            this.pills.push({ k: k, x: rx, y: rect.y + 1, w: w, h: 18 });
            rx -= 4;
        };
        addPill("col", this.colorMode === "gradient" ? "Grad" : (this.colorMode === "gold" ? "Gold" : "Acc"), 38);
        addPill("feed", SpectrumFeeder.running() ? "Stop" : "Start", 40);
        addPill("bars", this.bars + "b", 32);
        if (held) {
            drawCentredBlock(gr, [{ text: "Game Mode", font: FONTS.Bold, color: c.gold }], rect.x, rect.y + headH, rect.w, rect.h - headH);
            return;
        }
        if (!bridge) {
            let why = !fb.IsPlaying ? "Play a track to see the spectrum." : (SpectrumFeeder.state || "The feeder is not running. Press Start, or type: spectrum start");
            drawCentredBlock(gr, [{ text: "Spectrum offline", font: FONTS.Bold, color: c.gold }, { gap: 6 }, { text: why, font: FONTS.Small, color: c.textSub }], rect.x, rect.y + headH, rect.w, rect.h - headH);
            return;
        }

        let gx = rect.x, gy = rect.y + headH + 4, gw = rect.w, gh = Math.max(16, rect.h - headH - 6);
        let n = this.bars, step = gw / n, bw = Math.max(2, Math.floor(step) - 2);
        let barCol = (i) => {
            if (this.colorMode === "gold") return c.gold;
            if (this.colorMode === "gradient") return mixCol(c.accent, c.gold, i / Math.max(1, n - 1));
            return c.accent;
        };

        if (mode === "wave") {
            let midY = gy + gh / 2;
            try { gr.SetSmoothingMode(4); } catch (e) { ErrLog.note("SpectrumPanel.drawIn:8529", e); }
            for (let i = 0; i < n - 1; i++) {
                let x1 = gx + (i + 0.5) * step, x2 = gx + (i + 1.5) * step;
                let a1 = this.levels[i] * (gh * 0.45) * (i % 2 === 0 ? 1 : -1);
                let a2 = this.levels[i + 1] * (gh * 0.45) * ((i + 1) % 2 === 0 ? 1 : -1);
                gr.DrawLine(x1, midY + a1, x2, midY + a2, 2, barCol(i));
            }
            try { gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("SpectrumPanel.drawIn:8536", e); }
        } else {
            for (let i = 0; i < n; i++) {
                let bx = Math.round(gx + i * step), v = this.levels[i], pk = this.peaks[i];
                let col = barCol(i);
                if (mode === "mirror") {
                    let hh = Math.max(2, Math.round(v * (gh / 2)));
                    let mid = gy + Math.round(gh / 2);
                    gr.FillSolidRect(bx, mid - hh, bw, hh * 2, withAlpha(col, 210));
                } else {
                    let bh = Math.max(2, Math.round(v * gh));
                    if (mode !== "peaks") gr.FillSolidRect(bx, gy + gh - bh, bw, bh, withAlpha(col, 210));
                    let py = gy + gh - Math.max(2, Math.round(pk * gh));
                    gr.FillSolidRect(bx, py, bw, 2, c.gold);
                }
            }
        }
    }
    downIn(x, y, rect) {
        if (!pointInRect(x, y, rect.x, rect.y, rect.w, rect.h)) return false;
        for (let i = 0; i < this.pills.length; i++) {
            let p = this.pills[i];
            if (!pointInRect(x, y, p.x, p.y, p.w, p.h)) continue;
            if (p.k === "feed") { if (SpectrumFeeder.running()) SpectrumFeeder.stop(); else SpectrumFeeder.start(m => { SpectrumFeeder.state = m; try { this.repaint(); } catch (e) { ErrLog.note("SpectrumPanel.downIn:8559", e); } }); }
            else if (p.k === "bars") { let opts = [16, 24, 32, 48, 64, 96]; this.bars = opts[(opts.indexOf(this.bars) + 1) % opts.length]; this.saveLook(); }
            else if (p.k === "col") { let opts = ["gradient", "accent", "gold"]; this.colorMode = opts[(opts.indexOf(this.colorMode) + 1) % opts.length]; this.saveLook(); }
            this.repaint(); return true;
        }
        LayoutMgr.cycleMode("spectrum");
        return true;
    }
    checkDown(x, y) { let b = LayoutMgr.box("spectrum"); return this.downIn(x, y, { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 12 }); }
}
