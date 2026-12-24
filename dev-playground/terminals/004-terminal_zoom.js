
const TermZoom = {
    MIN: 0.5, MAX: 2.5,
    over: null,
    of(s) { return s && s.termZoom > 0 ? s.termZoom : 1; },
    cur() {
        if (this.over !== null) return this.over;
        return TermSessions.active ? this.of(TermSessions.active) : 1;
    },
    key() { return Math.round(this.cur() * 100); },
    at(z, fn) {
        let prev = this.over;
        this.over = z;
        try { return fn(); } finally { this.over = prev; }
    },
    set(s, z) {
        if (!s) return;
        z = Math.round(Math.max(this.MIN, Math.min(this.MAX, z)) * 100) / 100;
        if (z === this.of(s)) return;
        s.termZoom = z;
        TermZoomKeep.save();
        try { let t = mainApp.terminal; if (t) t.reflow(); } catch (e) { ErrLog.note("TermZoom.set", e); }
        Paint.all();
    },
    step(s, d) { if (s) this.set(s, this.of(s) + d); },
    paneAt(T, x, y) {
        let R = T && T._paneRects;
        if (R && R.length > 1) {
            let hit = R.find(r => pointInRect(x, y, r.x, r.y, r.w, r.h));
            if (hit) return TermSessions.byId(hit.sid) || TermSessions.active;
        }
        return TermSessions.active;
    }
};
const TermZoomKeep = {
    PROP: "Term.Zoom",
    save() {
        try {
            let rows = TermSessions.list.filter(s => !s.helper).map(s => ({ z: s.termZoom > 0 ? s.termZoom : 1, p: !!s.pane }));
            window.SetProperty(this.PROP, JSON.stringify(rows));
        } catch (e) { ErrLog.note("TermZoomKeep.save", e); }
    },
    restore() {
        try {
            let rows = JSON.parse(window.GetProperty(this.PROP, "[]"));
            if (!Array.isArray(rows) || !rows.length) return;
            let clampZ = z => (typeof z === "number" && z > 0) ? Math.round(Math.max(TermZoom.MIN, Math.min(TermZoom.MAX, z)) * 100) / 100 : 1;
            let all = TermSessions.list.filter(s => !s.helper);
            if (rows.length === all.length) all.forEach((s, i) => { s.termZoom = clampZ(rows[i].z); });
            else {
                let tabs = TermSessions.tabs(), k = 0;
                rows.filter(r => !r.p).forEach(r => { if (tabs[k]) tabs[k].termZoom = clampZ(r.z); k++; });
            }
        } catch (e) { ErrLog.note("TermZoomKeep.restore", e); }
    }
};
