const Tunnel = {
    cfgFile() { return stripSlash(F2kEnv.get("PREFIX")) + "\\etc\\cloudflared.yml"; },
    pidFile() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\tunnel.pid"; },
    logFile() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\log\\tunnel.err.log"; },
    credDir() { return stripSlash(winEnv("USERPROFILE")) + "\\.cloudflared"; },
    load() { try { let o = JSON.parse(window.GetProperty("Tunnel.Cfg", "{}")); return (o && typeof o === "object") ? o : {}; } catch (e) { ErrLog.note("Tunnel.load:18173", e); return {}; } },
    save(o) { try { window.SetProperty("Tunnel.Cfg", JSON.stringify(o)); } catch (e) { ErrLog.note("Tunnel.save:18174", e); } },
    valid(c) {
        return !!(c && /^[a-z0-9.\-]{3,253}$/.test(c.host || "") && /^[A-Za-z0-9\-]{1,32}$/.test(c.name || "") &&
            /^[0-9a-f\-]{36}$/.test(c.uuid || "") && /\.exe$/i.test(c.exe || "") && pathVarSafe(c.exe));
    },
    findExe(cb) {
        let fso = art1Fso(), list = [];
        ["ProgramFiles(x86)", "ProgramFiles", "ProgramW6432"].forEach(n => { let b = winEnv(n); if (b) list.push(b + "\\cloudflared\\cloudflared.exe"); });
        for (let i = 0; i < list.length; i++) { try { if (fso.FileExists(list[i]) && pathVarSafe(list[i])) { cb(list[i]); return; } } catch (e) { ErrLog.note("Tunnel.findExe:18182", e); } }
        runCmdCaptureAsync("where cloudflared", t => {
            let l = String(t || "").split(/\r?\n/).map(x => x.trim()).filter(x => /cloudflared\.exe$/i.test(x) && pathVarSafe(x));
            cb(l[0] || "");
        }, 15000);
    },
    running(cb) {
        let pid = 0;
        try { let f = this.pidFile(); if (art1Fso().FileExists(f)) pid = parseInt(art1ReadText(f), 10) || 0; } catch (e) { ErrLog.note("Tunnel.running:18190", e); }
        if (!pid) { cb(0); return; }
        runCmdCaptureAsync('tasklist /FI "PID eq ' + pid + '" /FI "IMAGENAME eq cloudflared.exe" /NH', t => {
            if (new RegExp("\\b" + pid + "\\b").test(t)) { cb(pid); return; }
            try { art1Fso().DeleteFile(this.pidFile(), true); } catch (e) { ErrLog.note("Tunnel.running:18194", e); }
            cb(0);
        }, 15000);
    }
};
