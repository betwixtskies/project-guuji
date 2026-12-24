
const BgArt = {
    enabled: false,
    blurOn: true,
    blur: 80,
    transOn: false,
    trans: 70,
    img: null,
    key: "",
    _timer: null,
    load() {
        try {
            let s = JSON.parse(window.GetProperty("BgArt.Cfg", "{}"));
            if (s && typeof s === "object") {
                this.enabled = !!s.enabled;
                this.blurOn = s.blurOn !== false;
                this.blur = Math.round(ART1_clampNum(s.blur, 0, 100, 80));
                this.transOn = !!s.transOn;
                this.trans = Math.round(ART1_clampNum(s.trans, 0, 95, 70));
            }
        } catch (e) { ErrLog.note("BgArt.load:5044", e); }
    },
    save() {
        try { window.SetProperty("BgArt.Cfg", JSON.stringify(this.snapshot())); } catch (e) { ErrLog.note("BgArt.save:5047", e); }
    },
    snapshot() {
        return { enabled: !!this.enabled, blurOn: !!this.blurOn, blur: this.blur, transOn: !!this.transOn, trans: this.trans };
    },
    restoreFrom(s) {
        if (!s || typeof s !== "object") return false;
        this.enabled = !!s.enabled;
        this.blurOn = s.blurOn !== false;
        this.blur = Math.round(ART1_clampNum(s.blur, 0, 100, 80));
        this.transOn = !!s.transOn;
        this.trans = Math.round(ART1_clampNum(s.trans, 0, 95, 70));
        this.save();
        this.invalidate();
        return true;
    },
    reset() {
        this.enabled = false;
        this.blurOn = true;
        this.blur = 80;
        this.transOn = false;
        this.trans = 70;
        this.save();
        this.invalidate();
    },
    invalidate() {
        this.key = "";
        if (this.baked) { try { this.baked.Dispose(); } catch (e) { ErrLog.note("BgArt.invalidate:5074", e); } this.baked = null; this.bakedRaw = null; this.bakedKey = ""; }
        if (this.img) { try { this.img.Dispose(); } catch (e) { ErrLog.note("BgArt.invalidate:5075", e); } this.img = null; }
        try { PopupGlass.invalidate(); } catch (e) { ErrLog.note("BgArt.invalidate:5076", e); }
        AppState.termBackdropDirty = true;
    },
    scheduleRebuild() {
        this.invalidate();
        if (typeof setTimeout !== "function") { Paint.all(); return; }
        if (this._timer) return;
        this._timer = setTimeout(() => { this._timer = null; Paint.all(); }, 45);
    },
    isActive() {
        return !!(this.enabled && !GameMode.holds("bg") && AppState.art && AppState.art.Width > 0 && AppState.art.Height > 0);
    },
    alpha() {
        if (!this.transOn) return 255;
        return Math.max(12, Math.min(255, Math.round(255 * (1 - this.trans / 100))));
    },
    baked: null, bakedRaw: null, bakedKey: "",
    ensure() {
        let base = this.ensureBase();
        if (!base) return null;
        if (!this.transOn) return base;
        let k = this.key + "|" + this.trans + "|" + AppState.colors.bg;
        if (this.baked && this.bakedKey === k) return this.baked;
        if (this.baked) { try { this.baked.Dispose(); } catch (e) { ErrLog.note("BgArt.ensure:5099", e); } this.baked = null; this.bakedRaw = null; }
        let out = null, g = null;
        try {
            out = R.CreateImage(base.Width, base.Height);
            g = out.GetGraphics();
            g.FillSolidRect(0, 0, base.Width, base.Height, AppState.colors.bg);
            g.DrawImage(base, 0, 0, base.Width, base.Height, 0, 0, base.Width, base.Height, 0, this.alpha());
            out.ReleaseGraphics(g); g = null;
            this.bakedRaw = out.CreateRawBitmap();
        } catch (e) { ErrLog.note("BgArt.ensure:5108", e);
            if (out && g) { try { out.ReleaseGraphics(g); } catch (e2) { ErrLog.note("BgArt.ensure:5109", e2); } }
            if (out) { try { out.Dispose(); } catch (e3) { ErrLog.note("BgArt.ensure:5110", e3); } out = null; }
            this.bakedRaw = null;
        }
        this.baked = out; this.bakedKey = k;
        return out || base;
    },
    ensureBase() {
        if (!this.isActive()) return null;
        let w = AppState.w, h = AppState.h;
        if (w <= 0 || h <= 0) return null;
        let wantKey = w + "x" + h + "|" + AppState.artPath + "|" + (this.blurOn ? this.blur : 0);
        if (this.img && this.key === wantKey) return this.img;
        if (this.img) { try { this.img.Dispose(); } catch (e) { ErrLog.note("BgArt.ensureBase:5122", e); } this.img = null; }
        this.key = wantKey;

        let art = AppState.art;
        let sw = art.Width, sh = art.Height;
        let cw = sw, ch = sh, sx = 0, sy = 0;
        let dstAspect = w / h, srcAspect = sw / sh;
        if (srcAspect > dstAspect) { cw = sh * dstAspect; sx = (sw - cw) / 2; }
        else { ch = sw / dstAspect; sy = (sh - ch) / 2; }

        let out = null, work = null, wg = null, g = null;
        try {
            if (!this.blurOn || this.blur <= 0) {
                out = R.CreateImage(w, h);
                g = out.GetGraphics();
                try { g.SetInterpolationMode(7); } catch (e) { ErrLog.note("BgArt.ensureBase:5137", e); }
                g.DrawImage(art, 0, 0, w, h, sx, sy, cw, ch, 0, 255);
                out.ReleaseGraphics(g); g = null;
            } else {
                let scale = Math.min(1, 480 / Math.max(w, h));
                let bw = Math.max(32, Math.round(w * scale)), bh = Math.max(32, Math.round(h * scale));
                let rad = Math.max(1, Math.min(20, Math.round(1 + (this.blur / 100) * 19)));
                let iter = this.blur >= 60 ? 3 : (this.blur >= 25 ? 2 : 1);
                let pad = rad;
                work = R.CreateImage(bw + pad * 2, bh + pad * 2);
                wg = work.GetGraphics();
                try { wg.SetInterpolationMode(7); } catch (e) { ErrLog.note("BgArt.ensureBase:5148", e); }
                wg.DrawImage(art, 0, 0, bw + pad * 2, bh + pad * 2, sx, sy, cw, ch, 0, 255);
                work.ReleaseGraphics(wg); wg = null;
                let ok = false;
                if (typeof work.BoxBlur === "function") {
                    try { work.BoxBlur(rad, iter); ok = true; } catch (e) { ErrLog.note("BgArt.ensureBase:5153", e); ok = false; }
                }
                if (!ok) {
                    let dw = Math.max(8, Math.round(bw * (1 - this.blur * 0.0085)));
                    let dh = Math.max(8, Math.round(bh * (1 - this.blur * 0.0085)));
                    let tmp = work.Resize(dw, dh, 7);
                    try { work.Dispose(); } catch (e) { ErrLog.note("BgArt.ensureBase:5159", e); }
                    work = tmp;
                    pad = 0; bw = dw; bh = dh;
                }
                out = R.CreateImage(w, h);
                g = out.GetGraphics();
                try { g.SetInterpolationMode(7); } catch (e) { ErrLog.note("BgArt.ensureBase:5165", e); }
                g.DrawImage(work, 0, 0, w, h, pad, pad, bw, bh, 0, 255);
                out.ReleaseGraphics(g); g = null;
                try { work.Dispose(); } catch (e) { ErrLog.note("BgArt.ensureBase:5168", e); } work = null;
            }
        } catch (e) { ErrLog.note("BgArt.ensureBase:5170", e);
            if (work && wg) { try { work.ReleaseGraphics(wg); } catch (e2) { ErrLog.note("BgArt.ensureBase:5171", e2); } }
            if (work) { try { work.Dispose(); } catch (e3) { ErrLog.note("BgArt.ensureBase:5172", e3); } }
            if (out && g) { try { out.ReleaseGraphics(g); } catch (e4) { ErrLog.note("BgArt.ensureBase:5173", e4); } }
            if (out) { try { out.Dispose(); } catch (e5) { ErrLog.note("BgArt.ensureBase:5174", e5); } out = null; }
        }
        this.img = out;
        this.raw = null;
        this.rawFor = null;
        if (out) { try { this.raw = out.CreateRawBitmap(); this.rawFor = out; } catch (e) { ErrLog.note("BgArt.ensureBase:5179", e); this.raw = null; } }
        return this.img;
    },
    blit(gr, dx, dy, w, h, sx, sy) {
        let img = this.ensure();
        if (!img) return false;
        let raw = (img === this.baked) ? this.bakedRaw : (this.rawFor === img ? this.raw : null);
        if (raw) {
            try { gr.GdiDrawBitmap(raw, dx, dy, w, h, sx, sy, w, h); return true; }
            catch (e) { ErrLog.note("BgArt.blit:5188", e); if (img === this.baked) this.bakedRaw = null; else this.raw = null; }
        }
        gr.DrawImage(img, dx, dy, w, h, sx, sy, w, h, 0, (img === this.baked) ? 255 : this.alpha());
        return true;
    },
    drawRect(gr, rx, ry, rw, rh) {
        if (!this.isActive() || rw <= 0 || rh <= 0) return false;
        let img = this.ensure();
        if (!img) return false;
        let ix = Math.max(0, Math.floor(rx)), iy = Math.max(0, Math.floor(ry));
        let ix2 = Math.min(AppState.w, Math.ceil(rx + rw)), iy2 = Math.min(AppState.h, Math.ceil(ry + rh));
        let iw = ix2 - ix, ih = iy2 - iy;
        if (iw <= 0 || ih <= 0) return false;
        this.blit(gr, ix, iy, iw, ih, ix, iy);
        return true;
    },
    draw(gr) {
        if (!this.isActive()) return false;
        let r = (!Paint.full && Paint.r) ? Paint.r : { x: 0, y: 0, w: AppState.w, h: AppState.h };
        return this.drawRect(gr, r.x, r.y, r.w, r.h);
    }
};
