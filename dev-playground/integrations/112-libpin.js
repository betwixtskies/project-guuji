const LIB_YEMK_FILES = ["common.ps1", "serve.ps1", "ftpd.ps1", "honeypot.ps1"];
const LibPin = { // i think this could be strong enough. i am not gonna do advanced time gap stuff, but i will definitely rework it when i'm finally gonna upload the skin
    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\lib\\yemk"; },
    get() {
        try {
            let o = JSON.parse(window.GetProperty("Yemk.LibPin", "{}"));
            return o && typeof o === "object" && !Array.isArray(o) ? o : {};
        } catch (e) { ErrLog.note("LibPin.get:17396", e); return {}; }
    },
    save(o) { try { window.SetProperty("Yemk.LibPin", JSON.stringify(o)); } catch (e) { ErrLog.note("LibPin.save:17398", e); } },
    hashAll(cb, dir, names) {
        let d = dir || this.dir(), list = names || LIB_YEMK_FILES;
        if (!pathVarSafe(d)) { cb({}); return; }
        let ps = "$d=" + psq(d) + ";$s=[Security.Cryptography.SHA256]::Create();" +
            "foreach($n in " + list.map(n => "'" + n + "'").join(",") + "){" +
            "$p=Join-Path $d $n;if(Test-Path -LiteralPath $p){" +
            "$h=([BitConverter]::ToString($s.ComputeHash([IO.File]::ReadAllBytes($p)))).Replace('-','').ToLower();" +
            "$n+'='+$h}}";
        runCmdCaptureAsync("powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand " + psEncode(ps), (t) => {
            let out = {};
            String(t || "").split(/\r?\n/).forEach(l => {
                let m = /^([A-Za-z0-9_.\-]+)=([0-9a-f]{64})$/i.exec(l.trim());
                if (m) out[m[1]] = m[2].toLowerCase();
            });
            cb(out);
        }, 15000);
    },
    verify(files, cb) {
        let pin = this.get();
        if (!Object.keys(pin).length) { cb("lib\\yemk scripts are not pinned yet. When you trust them, type: libpin pin", "unset"); return; }
        this.hashAll((cur) => {
            for (let i = 0; i < files.length; i++) {
                let n = files[i];
                if (!pin[n]) { cb("lib\\yemk\\" + n + " is not pinned. Type: libpin pin", "unset"); return; }
                if (!cur[n]) { cb("lib\\yemk\\" + n + " is missing or unreadable", "bad"); return; }
                if (cur[n] !== String(pin[n]).toLowerCase()) { cb("lib\\yemk\\" + n + " changed since you pinned it. If YOU edited it, type: libpin pin", "bad"); return; }
            }
            cb("", "ok");
        });
    }
};
