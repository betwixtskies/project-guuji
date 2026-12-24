
const MARQUEE_GAP = 48, MARQUEE_SPEED = 0.033, MARQUEE_PAUSE = 0;
const MARQUEE_PAD = 0;
const Marquee = {
    imgs: new Map(),
    flush() { this.imgs.forEach(v => disposeImg(v)); this.imgs.clear(); },
    get(id, text, font, color, tw, w, h) {
        let k = id + "|" + text + "|" + color + "|" + font.Name + font.Size + font.Style + "|" + w + "x" + h;
        if (this.imgs.has(k)) return this.imgs.get(k);
        if (this.imgs.size > 10) Array.from(this.imgs.keys()).slice(0, 5).forEach(x => { disposeImg(this.imgs.get(x)); this.imgs.delete(x); });
        let img = null, g = null;
        try {
            let period = Math.ceil(tw) + MARQUEE_GAP;
            let iw = Math.min(8192, period + Math.ceil(w) + 8 + Math.abs(MARQUEE_PAD));
            img = R.CreateImage(iw, h);
            g = img.GetGraphics();
            TextQ.apply(g, false);
            g.DrawString(text, font, color, 0, 0, period, h, DT_VC | 0x1000);
            g.DrawString(text, font, color, period + MARQUEE_PAD, 0, iw - period - MARQUEE_PAD, h, DT_VC | 0x1000);
            img.ReleaseGraphics(g); g = null;
        } catch (e) { ErrLog.note("Marquee.get:1882", e);
            if (img && g) { try { img.ReleaseGraphics(g); } catch (e2) { ErrLog.note("Marquee.get:1883", e2); } }
            if (img) { try { img.Dispose(); } catch (e3) { ErrLog.note("Marquee.get:1884", e3); } img = null; }
        }
        if (img) this.imgs.set(k, img);
        return img;
    }
};

const TxtAnim = {
    on: true, speed: 1,
    active() { return this.on && !GameMode.holds("anim"); },
    load() {
        try {
            let s = JSON.parse(window.GetProperty("Txt.Anim", "{}"));
            if (s && typeof s.on === "boolean") this.on = s.on;
            if (s && typeof s.speed === "number") this.speed = ART1_clampNum(s.speed, 0.1, 5, 1);
        } catch (e) { ErrLog.note("TxtAnim.load:1899", e); }
    },
    save() { try { window.SetProperty("Txt.Anim", JSON.stringify({ on: this.on, speed: this.speed })); } catch (e) { ErrLog.note("TxtAnim.save:1901", e); } }
};
TxtAnim.load();

const TEXT_QUALITY = { sharp: 5, crisp: 3, smooth: 4, system: 0 };
const TextQ = {
    mode: "sharp",
    load() { try { let m = String(window.GetProperty("Text.Quality", "sharp")); if (hasOwn(TEXT_QUALITY, m)) this.mode = m; } catch (e) { ErrLog.note("TextQ.load:1908", e); } },
    save() { try { window.SetProperty("Text.Quality", this.mode); } catch (e) { ErrLog.note("TextQ.save:1909", e); } },
    // meh, cleartype only works on opaque surfaces, so images/faded text fallback to grid-fit greyscale
    hint(opaque) { let h = TEXT_QUALITY[this.mode]; return (h === 5 && !opaque) ? 3 : h; },
    apply(g, opaque) { try { g.SetTextRenderingHint(this.hint(opaque !== false)); } catch (e) { ErrLog.note("TextQ.apply:1912", e); } },
    changed() {
        try { let t = mainApp.terminal; if (t) { t.cw = 0; t._pw = null; t._twc = null; } } catch (e) { ErrLog.note("TextQ.changed:1914", e); }
        try { clearFontCache(); } catch (e) { ErrLog.note("TextQ.changed:1915", e); }
        try { mainApp.terminal.reflow(); } catch (e) { ErrLog.note("TextQ.changed:1916", e); }
    }
};
TextQ.load();

function marqueeLoopOffset(period, t0) {
    let spd = MARQUEE_SPEED * TxtAnim.speed;
    let travel = period / spd, cycle = MARQUEE_PAUSE + travel;
    let t = (Date.now() - t0) % cycle;
    if (t < 0) t += cycle;
    return t < MARQUEE_PAUSE ? 0 : Math.round((t - MARQUEE_PAUSE) * spd);
}

const _twCache = new Map();
function cachedTextWidth(gr, text, font) {
    let k = font.Name + font.Size + font.Style + "|" + text;
    let v = _twCache.get(k);
    if (v === undefined) {
        v = gr.CalcTextWidth(text, font);
        if (_twCache.size > 4000) _twCache.clear();
        _twCache.set(k, v);
    }
    return v;
}
