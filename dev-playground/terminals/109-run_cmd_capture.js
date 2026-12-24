
//
function runCmdCaptureAsync(cmd, callback, timeoutMs) {
    let sh, fso, dir;
    try { sh = getShell(); fso = art1Fso(); dir = stripSlash(F2kEnv.get("TMPDIR")); }
    catch (e) { ErrLog.note("runCmdCaptureAsync:17251", e); callback(""); return; }
    if (typeof setInterval !== "function") { callback(""); return; }
    let id = Date.now() + "-" + Math.floor(Math.random() * 1000);
    let bat = dir + "\\cmd-" + id + ".bat";
    let tmp = dir + "\\cmd-" + id + ".txt";
    let flag = dir + "\\cmd-" + id + ".done";
    if (!Perm.check(dir, "w").ok || !pathVarSafe(bat) || !pathVarSafe(tmp) || !pathVarSafe(flag) || /[\r\n\x00]/.test(cmd)) { callback(""); return; }
    try {
        fsoMkdirP(fso, dir);
        try { if (fso.FileExists(bat)) fso.DeleteFile(bat, true); } catch (e) { ErrLog.note("runCmdCaptureAsync:17260", e); }
        try { if (fso.FileExists(tmp)) fso.DeleteFile(tmp, true); } catch (e) { ErrLog.note("runCmdCaptureAsync:17261", e); }
        try { if (fso.FileExists(flag)) fso.DeleteFile(flag, true); } catch (e) { ErrLog.note("runCmdCaptureAsync:17262", e); }
        let batText = "@echo off\r\nchcp 65001 >nul\r\n" + cmd + " > \"" + tmp + "\" 2>&1\r\necho done > \"" + flag + "\"\r\n";
        writeTextFile(bat, batText, true);
        sh.Run('"' + bat + '"', 0, false);
    } catch (e) { ErrLog.note("runCmdCaptureAsync:17266", e); callback(""); return; }
    let t0 = Date.now(), limit = timeoutMs || 60000;
    let timer = setInterval(() => {
        try {
            if (fso.FileExists(flag)) {
                clearInterval(timer);
                let t = "";
                try { t = readTextUtf8(tmp) || ""; } catch (e) { ErrLog.note("timer:17273", e); }
                try { fso.DeleteFile(tmp, true); } catch (e) { ErrLog.note("timer:17274", e); }
                try { fso.DeleteFile(flag, true); } catch (e) { ErrLog.note("timer:17275", e); }
                try { fso.DeleteFile(bat, true); } catch (e) { ErrLog.note("timer:17276", e); }
                callback(t || "");
            } else if (Date.now() - t0 > limit) {
                clearInterval(timer);
                try { fso.DeleteFile(tmp, true); } catch (e) { ErrLog.note("timer:17280", e); }
                try { fso.DeleteFile(flag, true); } catch (e) { ErrLog.note("timer:17281", e); }
                try { fso.DeleteFile(bat, true); } catch (e) { ErrLog.note("timer:17282", e); }
                callback("");
            }
        } catch (e) { ErrLog.note("timer:17285", e); clearInterval(timer); callback(""); }
    }, 100);
}
