const BashrcMgr = {
    busy: false,
    path() { return stripSlash(F2kEnv.get("HOME") || "") + "\\.bashrc"; },
    pin() { return String(window.GetProperty("Bashrc.Pin", "")).toLowerCase(); },
    exists() { try { return art1Fso().FileExists(this.path()); } catch (e) { ErrLog.note("BashrcMgr.exists:3680", e); return false; } },
    hashFile(cb) {
        let p = this.path();
        if (!pathVarSafe(p) || !cmdSafe(p)) { cb(""); return; }
        runCmdCaptureAsync('certutil -hashfile "' + p + '" SHA256', t => {
            let l = String(t || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
            let h = l.length >= 2 ? l[1].replace(/\s+/g, "").toLowerCase() : "";
            cb(/^[0-9a-f]{64}$/.test(h) ? h : "");
        });
    },
    check(cb) {
        if (!this.exists()) { cb("none"); return; }
        let pin = this.pin();
        if (!pin) { cb("unpinned"); return; }
        this.hashFile(h => cb(!h ? "unhashable" : (h === pin ? "ok" : "changed")));
    },
    reason(state) {
        return { none: "no file", unpinned: "not pinned yet. Read it, then type: bashrc pin",
                 changed: "changed since you pinned it. If YOU edited it, type: bashrc pin",
                 unhashable: "could not hash it", ok: "pinned and unchanged" }[state] || state;
    },
    runFor(s) {
        if (!s || s.helper || s.dedicated || s.rcDone || this.busy) return;
        s.rcDone = true;
        this.check(state => {
            if (TermSessions.active !== s || Shell.level > 0 || Shell.inTrap) { s.rcDone = false; return; }
            if (state === "ok") { this.source(mainApp.terminal); return; }
            if (state !== "none") mainApp.terminal.log("[~/.bashrc] not run: " + this.reason(state));
        });
    },
    source(T) {
        let p = this.path();
        if (!pathVarSafe(p) || p.indexOf("'") >= 0) { T.log("[!] ~/.bashrc: unsafe path"); return; }
        this.busy = true;
        try { Shell.run("[ -n \"$PS1\" ] || PS1='\\u@\\h:\\w\\$ '; source '" + p + "'", "sh", [], false); }
        catch (e) { ErrLog.note("BashrcMgr.source:3715", e); T.log("[!] ~/.bashrc: " + e.message); }
        finally { this.busy = false; }
    }
};
