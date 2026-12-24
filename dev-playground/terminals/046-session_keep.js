
const SessionKeep = {
    on: false,
    file() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\session-restore.json"; },
    load() { try { this.on = !!window.GetProperty("Session.Keep", false); } catch (e) { ErrLog.note("SessionKeep.load:3556", e); } },
    toggle() { this.on = !this.on; try { window.SetProperty("Session.Keep", this.on); } catch (e) { ErrLog.note("SessionKeep.toggle:3557", e); } },
    snapshot(logs) {
        let rec = [], start = -1, skip = false, neo = false;
        for (let i = 0; i < logs.length; i++) { if (logs[i] && logs[i].prompt === true) { start = i; break; } }
        if (start < 0) return rec;
        for (let i = start; i < logs.length; i++) {
            let e = logs[i], isNeo = !!(e && typeof e === "object" && e.neo);
            if (neo && !isNeo) { rec.push({ k: "u", t: uptimeEndText() }); neo = false; }
            if (isNeo) { neo = true; if (!skip && e.text) rec.push({ k: "o", t: redactCmd(String(e.text)) }); continue; }
            if (e && e.prompt === true) {
                let cmd = String(e.text || "");
                skip = /^\s*(env|printenv|set|export)\b/i.test(cmd);
                if (!skip) rec.push({ k: "p", ps: redactCmd(String(e.ps || "")), t: redactCmd(cmd) });
                continue;
            }
            if (skip) continue;
            let t = typeof e === "string" ? e : (e && typeof e.text === "string" ? e.text : "");
            if (t) rec.push({ k: "o", t: redactCmd(t) });
        }
        if (neo) rec.push({ k: "u", t: uptimeEndText() });
        return rec.slice(-400);
    },
    save(logs) {
        try {
            fsoMkdirP(art1Fso(), stripSlash(F2kEnv.get("PREFIX")) + "\\var");
            let rec = this.snapshot(logs);
            rec.unshift({ k: "n", v: logs.some(e => e && e.neo) ? 1 : 0 });
            writeTextFile(this.file(), JSON.stringify(rec), true);
        } catch (e) { ErrLog.note("SessionKeep.save:3580", e); }
    },
    take() {
        let f = this.file(), fso = art1Fso(), out = [];
        try { if (fso.FileExists(f)) { let arr = JSON.parse(readTextUtf8(f)); if (Array.isArray(arr)) out = arr; } } catch (e) { ErrLog.note("SessionKeep.take:3584", e); }
        try { fso.DeleteFile(f, true); } catch (e) { ErrLog.note("SessionKeep.take:3585", e); }
        return out;
    },
    restoreInto() {
        let rec = this.take(), mark = rec.find(r => r && r.k === "n");
        rec = rec.filter(r => r && r.k !== "n");
        let showNeo = !mark || mark.v === 1;
        if (!rec.length) { if (mark && !showNeo) { AppState.terminalLogs = buildClearedWelcome(); AppState.welcomeN = AppState.terminalLogs.length; } return; }
        let T = null; try { T = mainApp.terminal; } catch (e) { ErrLog.note("SessionKeep.restoreInto:3591", e); }
        let out = showNeo ? buildTerminalWelcome() : buildClearedWelcome();
        out.push("-- restored after reload (background servers were stopped) --", "");
        rec.forEach(r => {
            let e = r.k === "p" ? { prompt: true, text: String(r.t || ""), ps: String(r.ps || "") } : (r.k === "u" ? { text: String(r.t || ""), color: COL_TERM_RED } : String(r.t || ""));
            (T ? T.wrappyWrap(e) : [e]).forEach(x => out.push(x));
        });
        AppState.terminalLogs = out;
    }
};
