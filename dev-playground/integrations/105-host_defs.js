const HOST_DEFS = [
    { id: "smp",       name: "Spider Monkey Panel", short: "SMP",       re: /^foo_spider_monkey_panel$/i },
    { id: "jsplitter", name: "JSplitter",           short: "JSplitter", re: /jsplit/i }
];
const Host = {
    id: "", ver: "", _done: false, found: [],
    forced() { try { let v = String(window.GetProperty("Host.Force", "auto")); return v === "smp" || v === "jsplitter" ? v : ""; } catch (e) { ErrLog.note("Host.forced:11806", e); return ""; } },
    setForce(v) { try { window.SetProperty("Host.Force", v); } catch (e) { ErrLog.note("Host.setForce:11807", e); } this._done = false; },
    // runtime tie-break for when both are installed so yep; i'll just fill in once ik a reliable difference
    probe() { return typeof d2d !== "undefined" ? "jsplitter" : "smp"; },
    detect() {
        if (this._done) return this;
        this._done = true;
        this.id = ""; this.ver = ""; this.found = [];
        let comps = [];
        try { comps = scanComponents(); } catch (e) { ErrLog.note("Host.detect:11815", e); }
        HOST_DEFS.forEach(d => {
            let hit = comps.filter(c => d.re.test(c.name))[0];
            if (hit) this.found.push({ id: d.id, ver: hit.ver, name: hit.name });
        });
        let f = this.forced();
        if (f) { let h = this.found.filter(x => x.id === f)[0]; this.id = f; this.ver = h ? h.ver : ""; }
        else if (this.found.length === 1) { this.id = this.found[0].id; this.ver = this.found[0].ver; }
        else if (this.found.length > 1) {
            let p = this.probe(), h = this.found.filter(x => x.id === p)[0];
            if (h) { this.id = h.id; this.ver = h.ver; }
        }
        if (!this.id) this.id = "smp";
        return this;
    },
    def() { return HOST_DEFS.filter(d => d.id === this.id)[0] || HOST_DEFS[0]; },
    label() {
        this.detect();
        let amb = !this.forced() && this.found.length > 1 && !this.probe();
        return this.def().short + (this.ver ? " " + this.ver : "") + (amb ? " (?)" : "");
    }
};
RenderMode.load(); RenderMode.apply();
