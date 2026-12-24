
const Paint = {
    full: false, r: null, pend: false,
    all() { this.full = true; this.pend = true; window["Repaint"](); },
    rect(x, y, w, h, force) {
		// this.all(); return;
		// if (Date.now() - AppState.lastScroll < 600 && !DragSnap.active) { this.all(); return; } // hey so i did some fucking sorcery in here with 7 hours of solo debugging. i signed up on some claude ai for help but guess what? fucking rate limits, clankers ain't sueful but I AM. fuck you ai. all i needed was to redirect this.all(); return; in the first line wtf
        // just put // on the two above lines here if you actually don't experience disappearing paints
		if (AppState.terminalOpen) { this.all(); return; }
        this.settle();
        try { let e = LayoutMgr.expandDirty(x, y, w, h); x = e.x; y = e.y; w = e.w; h = e.h; } catch (e2) { ErrLog.note("Paint.rect:1366", e2); }
        if (!this.full) {
            let r = this.r;
            if (!r) this.r = { x: x, y: y, w: w, h: h };
            else {
                let x2 = Math.max(r.x + r.w, x + w), y2 = Math.max(r.y + r.h, y + h);
                r.x = Math.min(r.x, x); r.y = Math.min(r.y, y); r.w = x2 - r.x; r.h = y2 - r.y;
            }
        }
        this.pend = true;
        if (force) { try { window["RepaintRect"](x, y, w, h, true); return; } catch (e) { ErrLog.note("Paint.rect:1376", e); } }
        window["RepaintRect"](x, y, w, h);
    },
    wants(px, py, pw, ph) {
        let r = this.r;
        if (this.full || !r) return true;
        return r.x < px + pw && r.x + r.w > px && r.y < py + ph && r.y + r.h > py;
    },
	wantsX(px, pw) {
    let r = this.r;
    if (this.full || !r) return true;
    return r.x < px + pw && r.x + r.w > px;
	},
    done() { this.full = false; this.r = null; },
    costPart: 0, costFull: 0,
    note(ms, wasFull) {
        if (wasFull) this.costFull += (ms - this.costFull) * 0.2;
        else this.costPart += (ms - this.costPart) * 0.1;
    },
    pace(base) { return Math.min(100, Math.max(base, Math.ceil(this.costPart / 0.5))); },
    settleT: null,
    settle() {
        if (this.settleT || typeof setTimeout !== "function") return;
        this.settleT = setTimeout(() => {
            this.settleT = null;
            if (DragSnap.active) return;
            if (Date.now() - AppState.lastScroll < 400) { this.settle(); return; }
            this.all();
        }, 10000);
    }
};
