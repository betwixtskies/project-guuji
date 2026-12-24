const TermSessions = {
    nextId: 2,
    list: [],
    active: null,
    nextName() {
        let n = 1;
        while (this.list.some(s => s.name === "Session " + n)) n++;
        return "Session " + n;
    },
    make(name, welcome, forcedId) {
        let id = forcedId !== undefined ? forcedId : (this.list.length ? this.nextId++ : 1);
        let s = {
            id: id,
            name: name || ("Session " + id),
            logs: [],
            buffer: "",
            cursor: 0,
            cwd: "",
            prevCwd: "",
            dirStack: [],
            lsFolder: false,
            welcomeDone: !!welcome,
            welcomeN: 0,
            histIdx: -1,
            histDraft: "",
            pending: null,
            selAnchor: null,
            selHead: null,
            selecting: false,
            inAnchor: null,
            inSelecting: false,
            inRow0: 0,
            userScrolled: false,
            scrollPos: 0,
            wrapCols: 0,
            bridge: null,
            shell: null,
            unread: false,
            termZoom: 1
        };
        if (welcome) {
            s.logs = buildTerminalWelcome();
            s.welcomeN = s.logs.length;
        }
        return s;
    },
    init() {
        if (!this.list.length) {
            let s = this.make("Session 1", false, 1);
            this.list.push(s);
            this.active = s;
        }
        return this.active;
    },
    tabs() { return this.list.filter(s => !s.helper && !s.pane); },
    reorderTabs(order) {
        let k = 0;
        for (let i = 0; i < this.list.length; i++) if (!this.list[i].helper && !this.list[i].pane) this.list[i] = order[k++];
    },
    byId(id) {
        for (let i = 0; i < this.list.length; i++) if (this.list[i].id === id) return this.list[i];
        return null;
    },
    saveActiveUI() {
        let s = this.active;
        if (!s) return;
        try {
            let T = mainApp && mainApp.terminal;
            if (T) {
                s.histIdx = T.histIdx; s.histDraft = T.histDraft; s.pending = T.pending;
                s.selAnchor = T.selAnchor; s.selHead = T.selHead; s.selecting = false;
                s.inAnchor = T.inAnchor; s.inSelecting = false; s.inRow0 = T.inRow0 || 0;
                s.userScrolled = T._userScrolled; s.scrollPos = T.scroll.pos;
                s.wrapCols = T._wrapCols || 0;
                s.buffer = AppState.terminalBuffer; s.cursor = AppState.terminalCursor; s.promptText = T.promptStr();
            }
        } catch (e) { ErrLog.note("TermSessions.saveActiveUI:1096", e); }
        try { s.shell = Shell.snapSession(); } catch (e) { ErrLog.note("TermSessions.saveActiveUI:1097", e); }
    },
    loadActiveUI() {
        let s = this.active;
        if (!s) return;
        s.unread = false;
        AppState.terminalBuffer = s.buffer || ""; AppState.terminalCursor = s.cursor || 0;
        try { Shell.restoreSession(s.shell || Shell.freshSessionSnap()); } catch (e) { ErrLog.note("TermSessions.loadActiveUI:1104", e); }
        try {
            let T = mainApp && mainApp.terminal;
            if (T) {
                T.histIdx = s.histIdx; T.histDraft = s.histDraft; T.pending = s.pending;
                T.selAnchor = s.selAnchor; T.selHead = s.selHead; T.selecting = false;
                T.inAnchor = s.inAnchor; T.inSelecting = false; T.inRow0 = s.inRow0 || 0;
                T._userScrolled = s.userScrolled; T.scroll.pos = s.scrollPos;
                T._wrapCols = s.wrapCols || 0;
                T._tabKey = null;
                if (AppState.terminalOpen && !s.welcomeDone) {
                    s.welcomeDone = true;
                    if (s.logs.length === s.welcomeN) s.logs = buildTerminalWelcome();
                }
                T.reflow();
            }
        } catch (e) { ErrLog.note("TermSessions.loadActiveUI:1120", e); }
        try { if (s.bridge && s.bridge.active) s.bridge.checkSize(true); } catch (e) { ErrLog.note("TermSessions.loadActiveUI:1121", e); }
    },
    switchTo(id, direct) {
        if (Shell.level > 0 || Shell.inTrap) return false;
        let next = this.byId(id);
        if (next && !direct && !next.pane && next.layout && next.lastPane && this.byId(next.lastPane) && paneLeaves(next.layout, []).indexOf(next.lastPane) >= 0) next = this.byId(next.lastPane);
        if (!next || next === this.active) return false;
        this.saveActiveUI();
        this.active = next;
        if (next.pane) { let o = this.byId(next.paneOwner); if (o) o.lastPane = next.id; }
        this.loadActiveUI();
        Paint.all();
        BashrcMgr.runFor(next);
        return true;
    },
    create(name, noSwitch, dedicated, pane) {
        if (Shell.level > 0 || Shell.inTrap) return null;
        if (this.list.length >= HelperCfg.sessionMax()) return null;
        let s = this.make(name || this.nextName(), AppState.terminalOpen && !dedicated && !pane);
        if (dedicated) { s.dedicated = true; s.welcomeDone = true; } if (pane) s.welcomeDone = true;
        s.shell = Shell.freshSessionSnap();
        this.list.push(s);
        if (!noSwitch) {
            this.saveActiveUI();
            this.active = s;
            this.loadActiveUI();
        }
        if (!noSwitch) BashrcMgr.runFor(s);
        Paint.all();
        return s;
    },
    ownerTab(s) {
        if (!s) return null;
        if (s.helper) return this.byId(s.ownerId) || s;
        if (s.pane) return this.byId(s.paneOwner) || s;
        return s;
    },
    paneSessions(tab) { return this.list.filter(s => s.pane && s.paneOwner === tab.id); },
    asciiOk(s) {
        let owner = this.ownerTab(s), R = mainApp.terminal._paneRects;
        if (!s || s.helper || !owner || !owner.layout || !R) return true;
        let ids = paneLeaves(owner.layout, []), best = null;
        R.forEach(r => { if (ids.indexOf(r.sid) >= 0 && (!best || r.w * r.h > best.w * best.h)) best = r; });
        return !best || best.sid === s.id;
    },
    autoSplitPlan(cur) { let g = mainApp.terminal._autoGeom, R = mainApp.terminal._paneRects, r = cur && R ? R.find(x => x.sid === cur.id) : null, owner = this.ownerTab(cur), trail = owner.layout ? paneTrail(owner.layout, cur.id, []) || [] : [], dir = trail.length && trail[trail.length - 1].node.dir === "v" ? "h" : "v", layout = null; if (g && g.cw > 0 && cur === owner && (owner.logs || []).some(e => e && e.neo)) { let w = r ? r.w : g.w, childW = dir === "v" ? (w - PANE_GAP) / 2 : w, cols = Math.floor((childW - 2 * g.pad - 26) / g.cw), sideW = neoRowsWidth("side"), stkW = neoRowsWidth("stacked"); layout = sideW <= cols ? "side" : stkW <= cols ? "stacked" : "side"; } return { dir: dir, layout: layout }; },
    inSplit(s) {
        if (!s || s.helper) return false;
        let t = this.ownerTab(s);
        return !!(t && t.layout && paneLeaves(t.layout, []).indexOf(s.id) >= 0);
    },
    splitFocused(dir0) {
        if (Shell.level > 0 || Shell.inTrap) return false;
        let cur = this.active;
        if (!cur || cur.helper) return false;
        let owner = this.ownerTab(cur), root = owner.layout || { sid: owner.id };
        let plan = dir0 === "auto" || !dir0 ? this.autoSplitPlan(cur) : { dir: dir0, layout: null };
        let p = this.create(owner.name + " pane", true, false, true);
        if (!p) return false;
        p.pane = true; p.paneOwner = owner.id;
        if (cur === owner) owner.paneWelcome = plan.layout ? buildWelcomeRaw(plan.layout) : null;
        owner.layout = paneReplaceLeaf(root, cur.id, { dir: plan.dir, ratio: 0.5, a: { sid: cur.id }, b: { sid: p.id } });
        this.switchTo(p.id);
        return true;
    },
    deferClose(id) {
        if (typeof setTimeout === "function") setTimeout(() => { this.close(id); Paint.all(); }, 0);
        else this.close(id);
    },
    dropSession(s) {
        let i = this.list.indexOf(s);
        if (i >= 0) this.list.splice(i, 1);
        if (s.bridge && s.bridge.active) { try { s.bridge.halt(); } catch (e) { ErrLog.note("TermSessions.dropSession:1193", e); } }
        s.pending = null;
        HelperMgr.dropFor(s.id);
    },
    closePane(s) {
        if (Shell.level > 0 || Shell.inTrap) return false;
        let owner = this.byId(s.paneOwner);
        if (owner && owner.lastPane === s.id) owner.lastPane = null;
        if (!owner || !owner.layout) { this.dropSession(s); Paint.all(); return true; }
        let before = paneLeaves(owner.layout, []), at = before.indexOf(s.id);
        let rest = paneRemoveLeaf(owner.layout, s.id);
        let left = paneLeaves(rest || { sid: owner.id }, []);
        if (this.active === s && !this.switchTo(left[Math.max(0, Math.min(left.length - 1, at - 1))] || owner.id, true)) return false;
        owner.layout = rest && rest.sid === undefined ? rest : null;
        this.dropSession(s);
        Paint.all();
        return true;
    },
    moveFocus(dir) {
        let R = mainApp.terminal._paneRects, cur = R && this.active ? R.find(r => r.sid === this.active.id) : null;
        if (!cur || R.length < 2) return false;
        let cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2, best = null, bestD = Infinity;
        R.forEach(r => {
            if (r === cur) return;
            let dx = r.x + r.w / 2 - cx, dy = r.y + r.h / 2 - cy;
            let ok = dir === "left" ? dx < 0 : dir === "right" ? dx > 0 : dir === "up" ? dy < 0 : dy > 0;
            if (!ok) return;
            let d = (dir === "left" || dir === "right") ? Math.abs(dx) + 2 * Math.abs(dy) : Math.abs(dy) + 2 * Math.abs(dx);
            if (d < bestD) { bestD = d; best = r; }
        });
        return best ? this.switchTo(best.sid, true) : false;
    },
    resizeFocus(dir, step) {
        let owner = this.ownerTab(this.active);
        if (!owner || !owner.layout || !this.active) return false;
        let want = dir === "left" || dir === "right" ? "v" : "h", trail = paneTrail(owner.layout, this.active.id, []) || [];
        for (let k = trail.length - 1; k >= 0; k--) {
            let node = trail[k].node;
            if (node.dir !== want) continue;
            node.ratio = Math.max(PANE_MIN_RATIO, Math.min(PANE_MAX_RATIO, node.ratio + (dir === "right" || dir === "down" ? step : -step)));
            Paint.all();
            return true;
        }
        return false;
    },
    rename(id, name) {
        let s = this.byId(id);
        name = String(name || "").trim().slice(0, 32);
        if (!s || s.id === 1 || !name) return false;
        let old = s.name;
        s.name = name;
        if (old !== name) { let c = TabCol.get(old); if (c) { TabCol.set(name, c); TabCol.set(old, null); } }
        Paint.all();
        return true;
    },
    close(id) {
        if (Shell.level > 0 || Shell.inTrap) return false;
        let s = this.byId(id);
        if (!s) return false;
        if (s.pane) return this.closePane(s);
        if (!s.helper && this.paneSessions(s).length) {
            if (this.active && this.active.pane && this.active.paneOwner === s.id && !this.switchTo(s.id, true)) return false;
            this.paneSessions(s).forEach(p => this.dropSession(p));
            s.layout = null;
        }
        if (s.helper) { let o = this.byId(s.ownerId); if (o && o.attachId === s.id) o.attachId = null; s.mirror = null; }
        HelperMgr.dropFor(s.id);
        if (s.bridge && s.bridge.active) { try { s.bridge.halt(); } catch (e) { ErrLog.note("TermSessions.close:1260", e); } }
        s.pending = null;
        if (!s.helper && (s.id === 1 || this.list.length <= 1)) {
            s.name = "Session 1";
            s.logs = buildTerminalWelcome();
            s.welcomeDone = true; s.welcomeN = s.logs.length;
            s.buffer = ""; s.cursor = 0; s.cwd = ""; s.prevCwd = ""; s.dirStack = []; s.lsFolder = false;
            s.histIdx = -1; s.histDraft = ""; s.inAnchor = null; s.inRow0 = 0;
            s.selAnchor = null; s.selHead = null; s.selecting = false;
            s.userScrolled = false; s.scrollPos = 0; s.unread = false;
            s.shell = Shell.freshSessionSnap();
            if (s === this.active) this.loadActiveUI();
            Paint.all();
            return true;
        }
        let idx = this.list.indexOf(s), tabIdx = this.tabs().indexOf(s);
        let wasActive = (s === this.active); 
        if (wasActive) this.saveActiveUI();
        this.list.splice(idx, 1);
        if (wasActive) {
            let tabs = this.tabs(), owner = s.helper ? this.byId(s.ownerId) : null;
            this.active = (owner && !owner.helper) ? owner : (tabs[Math.max(0, Math.min(tabs.length - 1, tabIdx - 1))] || tabs[0]);
            this.loadActiveUI();
        }
        Paint.all();
        return true;
    }
};
TermSessions.init();
