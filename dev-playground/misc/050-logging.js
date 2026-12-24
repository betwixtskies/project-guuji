const LogCfg = {
    maxLines: 500,
    fileOn: true,
    fileMax: 512 * 1024,
    load() {
        try {
            let s = JSON.parse(window.GetProperty("Log.Cfg", "{}"));
            if (!s || typeof s !== "object") return;
            if (typeof s.maxLines === "number" && s.maxLines >= 0) this.maxLines = Math.floor(s.maxLines);
            if (typeof s.fileOn === "boolean") this.fileOn = s.fileOn;
            if (typeof s.fileMax === "number" && s.fileMax >= 0) this.fileMax = Math.floor(s.fileMax);
        } catch (e) { ErrLog.note("LogCfg.load:3761", e); }
    },
    save() { try { window.SetProperty("Log.Cfg", JSON.stringify({ maxLines: this.maxLines, fileOn: this.fileOn, fileMax: this.fileMax })); } catch (e) { ErrLog.note("LogCfg.save:3763", e); } },
    reset() { this.maxLines = 500; this.fileOn = true; this.fileMax = 512 * 1024; this.save(); }
};
LogCfg.load();

const LogFile = {
    queue: [], timer: null,
    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\log"; },
    path() { return this.dir() + "\\console.log"; },
    stamp() { let d = new Date(), p = n => (n < 10 ? "0" : "") + n; return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes()) + ":" + p(d.getSeconds()); },
    append(line) {
        if (!LogCfg.fileOn) return;
        this.queue.push("[" + this.stamp() + "] " + String(line).replace(/[\r\n]+/g, " "));
        if (typeof setTimeout !== "function") { this.flush(); return; }
        if (!this.timer) this.timer = setTimeout(() => { this.timer = null; this.flush(); }, 300);
    },
    flush() {
        if (!this.queue.length) return;
        let q = this.queue.splice(0, this.queue.length);
        try {
            let fso = art1Fso(), p = this.path();
            fsoMkdirP(fso, this.dir());
            if (LogCfg.fileMax > 0 && fso.FileExists(p) && fso.GetFile(p).Size > LogCfg.fileMax) {
                try { if (fso.FileExists(p + ".1")) fso.DeleteFile(p + ".1", true); fso.MoveFile(p, p + ".1"); } catch (e) {}
            }
            let ts = fso.OpenTextFile(p, 8, true, -1);
            ts.Write(q.join("\r\n") + "\r\n");
            ts.Close();
        } catch (e) {}
    },
    size() { try { let fso = art1Fso(), p = this.path(); return fso.FileExists(p) ? fso.GetFile(p).Size : 0; } catch (e) { return 0; } },
    clear() {
        this.queue = [];
        try { let fso = art1Fso(), p = this.path(); [p, p + ".1"].forEach(x => { if (fso.FileExists(x)) fso.DeleteFile(x, true); }); } catch (e) {}
    }
};
