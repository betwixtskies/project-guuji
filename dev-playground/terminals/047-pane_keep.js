const PaneKeep = {
    on: false,
    file() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\session-panes.json"; },
    load() { try { this.on = !!window.GetProperty("Session.Panes", false); } catch (e) { ErrLog.note("PaneKeep.load:3604", e); } },
    toggle() { this.on = !this.on; try { window.SetProperty("Session.Panes", this.on); } catch (e) { ErrLog.note("PaneKeep.toggle:3605", e); } },
    shape(node, owner) {
        if (!node) return null;
        if (node.sid !== undefined) return node.sid === owner.id ? { o: 1 } : { p: 1 };
        let a = this.shape(node.a, owner), b = this.shape(node.b, owner);
        return (a && b) ? { d: node.dir, r: node.ratio, a: a, b: b } : null;
    },
    snapshot() {
        let tabs = TermSessions.tabs(), act = TermSessions.ownerTab(TermSessions.active);
        let rows = tabs.map(t => ({ name: String(t.name || "").slice(0, 32), shape: t.layout ? this.shape(t.layout, t) : null }));
        if (rows.length < 2 && !rows.some(r => r.shape)) return null;
        return { v: 2, active: Math.max(0, tabs.indexOf(act)), tabs: rows };
    },
    save() {
        if (!this.on) return;
        try {
            let fso = art1Fso(), f = this.file(), snap = this.snapshot();
            if (!snap) { if (fso.FileExists(f)) fso.DeleteFile(f, true); return; }
            fsoMkdirP(fso, stripSlash(F2kEnv.get("PREFIX")) + "\\var");
            writeTextFile(f, JSON.stringify(snap), true);
        } catch (e) { ErrLog.note("PaneKeep.save:3625", e); }
    },
    take() {
        let f = this.file(), fso = art1Fso(), out = null;
        try { if (fso.FileExists(f)) out = JSON.parse(readTextUtf8(f)); } catch (e) { ErrLog.note("PaneKeep.take:3629", e); }
        try { if (fso.FileExists(f)) fso.DeleteFile(f, true); } catch (e) { ErrLog.note("PaneKeep.take:3630", e); }
        return out;
    },
    valid(n, depth) {
        if (!n || typeof n !== "object" || depth > 16) return false;
        if (n.o || n.p) return true;
        return (n.d === "h" || n.d === "v") && typeof n.r === "number" && this.valid(n.a, depth + 1) && this.valid(n.b, depth + 1);
    },
    countPanes(n) { return !n ? 0 : n.p ? 1 : n.o ? 0 : this.countPanes(n.a) + this.countPanes(n.b); },
    restoreInto() {
        let rec = this.take();
        if (!rec) return;
        let list = rec.v === 2 ? rec.tabs : (rec.v === 1 ? [{ name: "", shape: rec.shape }] : null);
        if (!Array.isArray(list) || !list.length || list.length > 16) return;
        if (!list.every(t => t && typeof t.name === "string" && (t.shape === null || this.valid(t.shape, 0)))) return;
        let T = TermSessions, first = T.tabs()[0];
        if (!first) return;
        let made = [], layouts = [], tabObjs = [];
        const fail = () => { made.forEach(s => T.dropSession(s)); };
        for (let i = 0; i < list.length; i++) {
            let row = list[i], tab = i === 0 ? first : T.create(row.name || ("Session " + (i + 1)), true, false, false);
            if (!tab) { fail(); return; }
            if (i > 0) made.push(tab);
            tabObjs.push(tab);
            if (!row.shape) continue;
            let need = this.countPanes(row.shape), ids = [];
            for (let k = 0; k < need; k++) {
                let p = T.create(tab.name + " pane", true, false, true);
                if (!p) { fail(); return; }
                p.pane = true; p.paneOwner = tab.id;
                made.push(p); ids.push(p.id);
            }
            let k = 0;
            let build = n => {
                if (n.o) return { sid: tab.id };
                if (n.p) return { sid: ids[k++] };
                return { dir: n.d, ratio: Math.max(PANE_MIN_RATIO, Math.min(PANE_MAX_RATIO, n.r)), a: build(n.a), b: build(n.b) };
            };
            layouts.push({ tab: tab, layout: build(row.shape) });
        }
        layouts.forEach(x => { x.tab.layout = x.layout; });
        let target = tabObjs[Math.max(0, Math.min(tabObjs.length - 1, rec.active | 0))];
        if (target && target !== T.active) T.switchTo(target.id, true);
        Paint.all();
    }
};
