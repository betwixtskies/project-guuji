
const SCROLL_MODES = ["phone", "precision", "free", "classic"];
const SCROLL_DEFAULTS = { mode: "phone", speed: 1, accel: 3, ramp: 150, momentum: 650, settle: 170, max: 15, brake: 0.25, window: 160, rel: 0, relspeed: 0, blur: 0.5, glide: 360 };

const SCROLL_LIMITS = {
    speed:    [0.1, 10],
    accel:    [0, 20],
    ramp:     [0, 2000],
    momentum: [50, 3000],
    settle:   [30, 1000],
    max:      [1, 100],
    brake:    [0, 1],
    window:   [40, 500],
    rel:      [0, 1],
    relspeed: [0, 10],
    glide:    [100, 2000],
	blur: [0, 1]
};
const SCROLL_INFO = {
    glide:    "phone mode: how long the list keeps gliding after a flick, in ms (higher = longer slide)",
    speed:    "base distance per notch (1 = normal)",
    accel:    "extra distance per notch at full spin (0 = none)",
    ramp:     "ms of steady spinning to wind up to full speed (0 = instant)",
    momentum: "glide time in ms after a hard spin - higher = heavier",
    settle:   "glide time in ms of a single slow notch - lower = snappier",
    max:      "top speed in pages per second",
    brake:    "travel + speed kept when you reverse (0 = stop dead, 1 = keep all)",
    window:   "gap in ms between notches above which scrolling stays precise",
    rel:      "1 = long lists scroll further per notch (0 = off)",
    relspeed: "multiplier for that, 0 = auto",
	blur:     "motion blur while scrolling (0 = off)"
};
const SCROLL_MODE_ALIASES = { phone: "phone", ph: "phone", touch: "phone", mobile: "phone", inertia: "phone", precision: "precision", precise: "precision", p: "precision", exact: "precision",
                              free: "free", f: "free", vehicle: "free", glide: "free", smooth: "free",
                              classic: "classic", normal: "classic", regular: "classic", c: "classic" };
 
const ScrollCfg = {
    cfg: null,
    get() {
        if (!this.cfg) {
            this.cfg = Object.assign({}, SCROLL_DEFAULTS);
            try {
                let s = JSON.parse(window.GetProperty("Scroll.Cfg", "{}"));
                if (s && typeof s === "object" && s.v === 2) {
                    for (let k in SCROLL_LIMITS) if (hasOwn(s, k)) this.cfg[k] = ART1_clampNum(s[k], SCROLL_LIMITS[k][0], SCROLL_LIMITS[k][1], SCROLL_DEFAULTS[k]);
                    if (SCROLL_MODES.indexOf(s.mode) >= 0) this.cfg.mode = s.mode;
                }
            } catch (e) { ErrLog.note("ScrollCfg.get:5740", e); }
        }
        return this.cfg;
    },
    save() { try { window.SetProperty("Scroll.Cfg", JSON.stringify(Object.assign({ v: 2 }, this.cfg))); } catch (e) { ErrLog.note("ScrollCfg.save:5744", e); } },
    set(k, v) { this.get()[k] = v; this.save(); },
    reset(k) {
        if (k && hasOwn(SCROLL_DEFAULTS, k)) this.get()[k] = SCROLL_DEFAULTS[k];
        else this.cfg = Object.assign({}, SCROLL_DEFAULTS);
        this.save();
    },
    settleTime(rev) { let C = this.get(); return C.settle + (C.momentum - C.settle) * rev; }
};

const UI_FPS_MODES = [24, 30, 45, 60, 90, 120, 144];
const UiFps = {
    fps: 60,
    load() { try { let n = parseInt(window.GetProperty("Ui.Fps", 60), 10); if (UI_FPS_MODES.indexOf(n) >= 0) this.fps = n; } catch (e) { ErrLog.note("UiFps.load:5757", e); } },
    set(n) { this.fps = n; try { window.SetProperty("Ui.Fps", n); } catch (e) { ErrLog.note("UiFps.set:5758", e); } },
    ms() { return Math.max(1, Math.round(1000 / (GameMode.on ? Math.min(this.fps, GameMode.fpsCap) : this.fps))); }
};
UiFps.load();
 
const SmoothScroll = {
    active: new Set(), timer: null, last: 0,
    start(sb) {
        this.active.add(sb);
        if (this.timer) return;
        this.last = Date.now();
        this.timer = setTimeout(() => this.tick(), Paint.pace(UiFps.ms()));
    },
    stop(sb) { this.active.delete(sb); },
    tick() {
        this.timer = null;
        let now = Date.now(), dt = Math.min(100, Math.max(1, now - this.last));
        this.last = now;
        this.active.forEach(sb => {
            if (!sb.advance(dt)) this.active.delete(sb);
            AppState.lastScroll = now;
            sb.repaint();
        });
        if (this.active.size) this.timer = setTimeout(() => this.tick(), Paint.pace(UiFps.ms()));
    }
};
