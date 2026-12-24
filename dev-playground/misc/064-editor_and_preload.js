
const Editor = {
    load() {
        try { let o = JSON.parse(window.GetProperty("Editor.Cfg", "{}")); if (o && typeof o.path === "string") return o; } catch (e) { ErrLog.note("Editor.load:4849", e); }
        return { path: "", args: "" };
    },
    save(o) { try { window.SetProperty("Editor.Cfg", JSON.stringify(o)); } catch (e) { ErrLog.note("Editor.save:4852", e); } },
    detect() {
        let fso = art1Fso(), c = [];
        ["ProgramFiles", "ProgramW6432", "ProgramFiles(x86)"].forEach(n => { let b = winEnv(n); if (b) c.push(b + "\\Notepad++\\notepad++.exe"); });
        c.push((winEnv("SystemRoot") || "C:\\Windows") + "\\System32\\notepad.exe");
        for (let i = 0; i < c.length; i++) { try { if (fso.FileExists(c[i])) return c[i]; } catch (e) { ErrLog.note("Editor.detect:4857", e); } }
        return "";
    },
    pick() {
        let o = this.load();
        try { if (o.path && art1Fso().FileExists(o.path)) return { path: o.path, args: o.args || "{file}", custom: true }; } catch (e) { ErrLog.note("Editor.pick:4862", e); }
        let d = this.detect();
        return d ? { path: d, args: "{file}", custom: false } : null;
    }
};

const Preload = {
    autoOn: !!window.GetProperty("Preload.Auto", false),
    setAuto(on) { this.autoOn = !!on; try { window.SetProperty("Preload.Auto", this.autoOn); } catch (e) { ErrLog.note("Preload.setAuto:4870", e); } },
    autoStart() {
        if (!this.autoOn || GameMode.holds("preload") || this.running()) return;
        let items = null;
        try { items = scopeItems("f2k"); } catch (e) { ErrLog.note("Preload.autoStart:4874", e); }
        if (items && items.Count) this.start(items, "f2k", 0);
    },
    timer: null, items: null, idx: 0, best: null, order: null, phase: 0, fi: 0,
    started: 0, scope: "", limit: 0,
    running() { return !!this.timer; },
    say(m) { try { pushTermLine(m); if (mainApp && mainApp.terminal) mainApp.terminal.trimLogs(); if (AppState.terminalOpen) Paint.all(); } catch (e) { ErrLog.note("Preload.say:4880", e); } },
    start(items, scope, limit) {
        this.stop();
        this.items = items; this.idx = 0; this.best = {}; this.order = []; this.phase = 0; this.fi = 0;
        this.started = 0; this.scope = scope; this.limit = limit;
        if (typeof setInterval !== "function") return false;
        this.timer = setInterval(() => this.tick(), 300);
        return true;
    },
    stop() {
        if (this.timer) { clearInterval(this.timer); this.timer = null; }
        this.items = null; this.best = null; this.order = null;
    },
    finish(why) {
        let n = this.started;
        this.stop();
        this.say("[artpreload] " + why + " (" + n + " albums requested).");
    },
    statusText() {
        if (!this.running()) return "artpreload: not running.";
        if (this.phase === 0) return "artpreload: step 1/2, reading albums " + this.idx + "/" + this.items.Count + " tracks.";
        return "artpreload: step 2/2, " + this.fi + "/" + this.order.length + " albums checked, " + this.started + " requested.";
    },
    tick() {
        if (!this.items) { this.stop(); return; }
        if (AppState.terminalOpen || Date.now() - AppState.lastScroll < 400) return;
        let now = Date.now();
        AppState.artPending.forEach((t, p) => { if (now - t > 15000) AppState.artPending.delete(p); });

        if (this.phase === 0) {
            let total = this.items.Count, n = 0;
            while (this.idx < total && n < 2000) {
                let h = this.items[this.idx++]; n++;
                let al = String(TF.album.EvalWithMetadb(h) || "").trim();
                if (!al) continue;
                let aa = TF.albumArtist.EvalWithMetadb(h);
                let key = aa + "\u0001" + al;
                let d = numericTag(TF.discNumber, h), t = numericTag(TF.trackNumber, h);
                let cur = this.best[key];
                if (!cur) { this.best[key] = { h: h, d: d, t: t }; this.order.push(key); }
                else if (d < cur.d || (d === cur.d && t < cur.t)) this.best[key] = { h: h, d: d, t: t };
            }
            if (this.idx >= total) { this.phase = 1; this.fi = 0; }
            return;
        }

        if (AppState.artCacheBytes > AppState.artCacheMax * 0.9) { this.finish("stopped, art cache is almost full (use: cache 512M)"); return; }
        let fso = art1Fso(), budget = 4 - AppState.artPending.size, scanned = 0;
        while (this.fi < this.order.length && budget > 0 && scanned < 300) {
            let h = this.best[this.order[this.fi++]].h;
            scanned++;
            let path = h.Path;
            if (AppState.artCache.has(path) || AppState.artPending.has(path)) continue;
            try { if (artResPx() > 0 && fso.FileExists(ArtDisk.file(path))) continue; } catch (e) { ErrLog.note("Preload.tick:4933", e); }
            startArtFetch(path, h);
            budget--;
            this.started++;
            if (this.limit > 0 && this.started >= this.limit) { this.finish("done, limit reached"); return; }
        }
        if (this.fi >= this.order.length) this.finish("done");
    }
};
