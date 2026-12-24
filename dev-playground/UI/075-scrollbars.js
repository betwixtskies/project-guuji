
class Scrollbar {
    constructor(x, y, w, h) {
        this.x = x; this.y = y; this.w = w; this.h = h;
        this.total = 100;
        this.visible = 20;
        this._pos = 0;
        this._vel = 0;
        this._tf = 0;
        this.target = 0;
        this._T = 300;
        this.repaintFn = null;
        this.drag = false;
        this.dragOffset = 0;
        this._lastWheel = 0; this._dir = 0; this._rate = 0; this._rev = 0;
        this.classic = true;
    }
    get pos() { return this._pos; }
    set pos(v) { this._pos = v; this._tf = v; this.target = v; this._vel = 0; this._dir = 0; this._phone = false; this._pv = 0; SmoothScroll.stop(this); }
    repaint() { if (this.repaintFn) this.repaintFn(); else Paint.all(); }
    maxPos() { return Math.max(0, this.total - this.visible); }
    clamp() {
        let m = this.maxPos();
        if (this._pos > m || this._pos < 0) { this._pos = Math.max(0, Math.min(m, this._pos)); this._vel = 0; }
        this._tf = Math.max(0, Math.min(m, this._tf));
        this.target = Math.max(0, Math.min(m, this.target));
    }
    getHandle() {
        let ratio = Math.min(1, this.visible / Math.max(1, this.total));
        let hw = Math.max(25, this.h * ratio);
        let maxPos = this.maxPos();
        let py = maxPos === 0 ? 0 : (this._pos / maxPos) * (this.h - hw);
        return { y: this.y + py, h: hw };
    }
    setFromHandleTop(top) {
        let hnd = this.getHandle();
        let range = this.h - hnd.h;
        if (range <= 0) return;
        let r = Math.max(0, Math.min(1, (top - this.y) / range));
        this.pos = r * this.maxPos();
    }
    draw(gr) {
        if (this.total <= this.visible || this.visible <= 0 || this.h <= 0) return;
        let c = AppState.colors;
        let hnd = this.getHandle();
        roundBox(gr, Math.round(this.x + this.w / 2 - 1), this.y, 2, this.h, 1, c.border, 0);
        let hw = this.w - 4;
        roundBox(gr, this.x + 2, Math.round(hnd.y), hw, Math.round(hnd.h), hw / 2, c.scrollbar, 0);
    }
    checkMove(x, y) {
        if (this.drag) {
            this.setFromHandleTop(y - this.dragOffset);
            AppState.lastScroll = Date.now();
            this.repaint();
            return true;
        }
        return false;
    }
    checkDown(x, y) {
        if (this.total <= this.visible) return false;
        if (!pointInRect(x, y, this.x - 4, this.y, this.w + 8, this.h)) return false;
        let hnd = this.getHandle();
        if (y < hnd.y || y > hnd.y + hnd.h) {
            this.dragOffset = hnd.h / 2;
            this.setFromHandleTop(y - this.dragOffset);
        } else {
            this.dragOffset = y - hnd.y;
        }
        this.drag = true;
        this.pos = this._pos;
        AppState.lastScroll = Date.now();
        this.repaint();
        return true;
    }
    checkUp() { this.drag = false; }
 
    relFactor() {
        if (!ScrollCfg.get().rel) return 1;
        let auto = Math.max(1, Math.min(10, Math.sqrt(this.total / Math.max(1, this.visible * 10))));
        let s = ScrollCfg.get().relspeed;
        return s > 0 ? auto * s : auto;
    }

    phoneWheel(dir, notches, base, dt, C) {
        let tau = Math.max(80, C.glide);
        if (!this._phone) { this._phone = true; this._pv = 0; this._rate = 0; }
        if (this._pv * dir < 0) { this._pv = 0; this._rate = 0; } // turning around stops it, like a finger hmmhmhmmhmhmhm
        if (dt > 350) this._rate = 0;
        let inst = Math.min(80, notches * 1000 / dt);
        this._rate += (inst - this._rate) * (1 - Math.exp(-dt / 70));
        let boost = clamp01((this._rate - 5) / 20);
        let impulse = notches * base * C.speed * (1 + C.accel * boost) / tau;
        let vmax = C.max * Math.max(1, this.visible) / 1000;
        this._pv = Math.max(-vmax, Math.min(vmax, this._pv + dir * impulse));
        this._dir = dir;
        AppState.lastScroll = Date.now();
        SmoothScroll.start(this);
    }
    advancePhone(dt) {
        let C = ScrollCfg.get(), tau = Math.max(80, C.glide), m = this.maxPos();
        let e = Math.exp(-dt / tau), v = this._pv;
        let np = this._pos + v * tau * (1 - e);
        let nv = v * e;
        if (np <= 0 || np >= m) { np = Math.max(0, Math.min(m, np)); nv = 0; }
        this._pos = np; this.target = np; this._tf = np; this._vel = 0;
        this._pv = nv;
        if (Math.abs(nv) < 0.0001) { this._phone = false; this._pv = 0; this._dir = 0; return false; }
        return true;
    }
    advance(dt) {
        if (this._phone) return this.advancePhone(dt);
        let C = ScrollCfg.get();
        let m = this.maxPos();
        let w = 5 / Math.max(30, this._T || 300);
        let x = this._pos - this.target, v = this._vel;
        let e = Math.exp(-w * dt), q = v + w * x;
        let nx = (x + q * dt) * e;
        let nv = (v - w * q * dt) * e;
        let vmax = C.max * Math.max(1, this.visible) / 1000;
        nv = Math.max(-vmax, Math.min(vmax, nv));
        let np = this.target + nx;
        if (np <= 0 || np >= m) {
            np = Math.max(0, Math.min(m, np));
            nv = 0;
            nx = np - this.target;
        }
        this._pos = np;
        this._vel = nv;
        if (Math.abs(nx) < 0.004 && Math.abs(nv) < 0.00005) {
            this._pos = Math.max(0, Math.min(m, this.target));
            this._vel = 0;
            this._dir = 0;
            this._tf = this._pos;
            return false;
        }
        return true;
    }
 
    wheel(step, rowsPerNotch, instant) {
        if (this.total <= this.visible || !step) return;
        let C = ScrollCfg.get();
        let now = Date.now();
        let dt = Math.max(4, Math.min(2000, now - this._lastWheel));
        this._lastWheel = now;
        let dir = step > 0 ? -1 : 1;
        let notches = Math.abs(step);
        let base = (rowsPerNotch || 3) * this.relFactor();

        if (!this.classic && C.mode === "phone" && !instant && typeof setTimeout === "function") {
            this.phoneWheel(dir, notches, base, dt, C);
            return;
        }

        if (this.classic || C.mode === "classic") {
            let stepDist = notches * base * (this.classic ? 1 : C.speed);
            this.pos = this._pos + dir * stepDist;
            this._dir = dir;
            this.clamp();
            AppState.lastScroll = now;
            this.repaint();
            return;
        }

        let canAnimate = !instant && typeof setTimeout === "function";
        let moving = canAnimate && SmoothScroll.active.has(this);

        if (canAnimate ? !moving : dt > 600) this._dir = 0;
        let reversed = this._dir !== 0 && dir !== this._dir;

        let rLow = 1000 / C.window, rHigh = rLow * 3;
        if (C.mode === "precision" && dt > C.window) {
            this._rate = rLow;
            this._rev = 0;
        } else {
            let inst = Math.min(80, notches * 1000 / dt);
            this._rate += (inst - this._rate) * (1 - Math.exp(-dt / 45));
            if (reversed) { this._rate = Math.min(this._rate, rLow); this._rev = 0; }

            let boost = clamp01((this._rate - rLow) / (rHigh - rLow));
            if (boost > this._rev) {
                let atk = C.ramp > 0 ? 1 - Math.exp(-dt / Math.max(10, C.ramp * 0.25)) : 1;
                this._rev += (boost - this._rev) * atk;
            } else {
                this._rev += (boost - this._rev) * (1 - Math.exp(-dt / 300));
            }
        }
        let rev = clamp01(this._rev);
        let dist = notches * base * C.speed * (1 + C.accel * rev);

        if (!canAnimate) {
            let cap = Math.max(base, this.visible * 0.6);
            this.pos = this._pos + dir * Math.min(cap, dist);
            this._dir = dir;
            this.clamp();
            this.repaint();
            return;
        }

        let m = this.maxPos();
        if (C.mode === "precision") {
            let prevT = moving ? this.target : Math.round(this._pos);
            if (!moving) { this._tf = prevT; this._vel = 0; }
            if (reversed) {
                if (C.brake <= 0) { this._tf = this._pos; this._vel = 0; prevT = Math.round(this._pos); }
                else { this._tf = this._pos + (this._tf - this._pos) * C.brake; this._vel *= C.brake; }
            }
            this._dir = dir;
            if (dt > C.window) {
                let exactStep = Math.max(1, Math.round(notches * base * C.speed));
                this._tf = Math.max(0, Math.min(m, prevT + dir * exactStep));
                this.target = this._tf >= m - 0.5 ? m : Math.round(this._tf);
                this._tf = this.target;
                this._T = C.settle;
            } else {
                this._tf += dir * dist;
                let T = ScrollCfg.settleTime(rev);
                this._T = T;
                let w2 = 5 / T, vmax = C.max * Math.max(1, this.visible) / 1000;
                let lead = vmax * Math.E / w2;
                this._tf = Math.max(this._pos - lead, Math.min(this._pos + lead, this._tf));
                this._tf = Math.max(0, Math.min(m, this._tf));
                let nextT = this._tf >= m - 0.5 ? m : Math.round(this._tf);
                if (!reversed && dir > 0 && nextT <= prevT && prevT < m) nextT = Math.min(m, Math.round(prevT) + 1);
                if (!reversed && dir < 0 && nextT >= prevT && prevT > 0) nextT = Math.max(0, Math.round(prevT) - 1);
                this.target = nextT;
            }
            AppState.lastScroll = now;
            SmoothScroll.start(this);
            return;
        }

        if (!moving) { this._tf = this._pos; this._vel = 0; }
        if (reversed) {
            this._tf = this._pos + (this._tf - this._pos) * C.brake;
            this._vel *= C.brake;
        }
        this._dir = dir;
        this._tf += dir * dist;

        let T = ScrollCfg.settleTime(rev);
        this._T = T;
        let w2 = 5 / T, vmax = C.max * Math.max(1, this.visible) / 1000;
        let lead = vmax * Math.E / w2;
        this._tf = Math.max(this._pos - lead, Math.min(this._pos + lead, this._tf));
        this._tf = Math.max(0, Math.min(m, this._tf));
        this.target = this._tf;

        AppState.lastScroll = now;
        SmoothScroll.start(this);
    }
}

class PopupScroll extends Scrollbar {
    constructor() {
        super(0, 0, 10, 0);
        this.total = 0;
        this.visible = 1;
    }
    draw(gr) {
        if (this.total <= this.visible) return;
        let c = AppState.colors, hnd = this.getHandle();
        roundBox(gr, this.x + Math.floor(this.w / 2) - 2, this.y, 4, this.h, 2, withAlpha(c.border, 120), 0);
        roundBox(gr, this.x + 1, hnd.y, this.w - 2, hnd.h, 4, c.scrollbar, 0);
    }
    wheel(step, rows) {
        if (this.total <= this.visible || !step) return false;
        super.wheel(step, rows || 1);
        return true;
    }
}
