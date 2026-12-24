
// ============================================================================================================================
// weewoo component check: f2kspectrum.exe (WASAPI loopback + FFT) writes $PREFIX\var\spectrum.txt ~60x/s
// The skin starts/stops it, and only ever launches an exe with the SHA-256 one has pinned (same rule as the xsh bridge)
// ============================================================================================================================
const SPECTRUM_CFG_KEYS = {
    bands: [8, 128, 48], fps: [10, 144, 60], fft: [512, 16384, 2048], fmin: [10, 2000, 30], fmax: [2000, 22000, 16000],
    floor: [-120, -20, -70], ceil: [-40, 6, -8], gain: [-24, 24, 0], tilt: [-6, 9, 3], attack: [0.01, 1, 0.7], decay: [0.01, 1, 0.18]
};
const SpectrumFeeder = {
    state: "", startTried: false, _chk: 0, _run: false, _starting: 0,
    prefix() { return stripSlash(F2kEnv.get("PREFIX")); },
    exe() { return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\pkg\\f2kspectrum\\f2kspectrum.exe"; },
    out() { return this.prefix() + "\\var\\spectrum.txt"; },
    cfgPath() { return this.prefix() + "\\etc\\spectrum.cfg"; },
    auto() { return !!window.GetProperty("Spectrum.Auto", false); },
    pin() { return String(window.GetProperty("Spectrum.Pin", "")).toLowerCase(); },
    age() {
        try { let fso = art1Fso(), p = this.out(); if (!fso.FileExists(p)) return Infinity; return Date.now() - new Date(fso.GetFile(p).DateLastModified).getTime(); } catch (e) { ErrLog.note("SpectrumFeeder.age:8274", e); return Infinity; }
    },
    running() {
        let n = Date.now();
        if (n - this._chk > 400) { this._chk = n; this._run = this.age() < 3000; if (this._run) this._starting = 0; }
        return this._run || n < this._starting;
    },
    hash(cb) {
        let exe = this.exe();
        if (!pathVarSafe(exe) || !cmdSafe(exe)) { cb(""); return; }
        runCmdCaptureAsync('certutil -hashfile "' + exe + '" SHA256', t => {
            let l = String(t || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
            let h = l.length >= 2 ? l[1].replace(/\s+/g, "").toLowerCase() : "";
            cb(/^[0-9a-f]{64}$/.test(h) ? h : "");
        });
    },
	readCfg() {
		let m = {};
		try {
			let fso = art1Fso(), p = this.cfgPath();
			if (fso.FileExists(p)) art1ReadText(p).split(/\r?\n/).forEach(l => {
				let dm = /^\s*device\s+(.+?)\s*$/i.exec(l);
				if (dm) { m.device = dm[1]; return; }
				let r = /^\s*([a-z]+)\s+(\S+)\s*$/i.exec(l);
				if (r && hasOwn(SPECTRUM_CFG_KEYS, r[1].toLowerCase())) m[r[1].toLowerCase()] = r[2];
			});
		} catch (e) { ErrLog.note("SpectrumFeeder.readCfg:8300", e); }
		return m;
	},
    writeCfg(m) {
        let L = ["# written by the skin; f2kspectrum re-reads this file while it runs"];
        Object.keys(SPECTRUM_CFG_KEYS).forEach(k => { if (hasOwn(m, k)) L.push(k + " " + m[k]); });
		if (m.device) L.push("device " + m.device);
        fsoMkdirP(art1Fso(), this.prefix() + "\\etc");
        writeTextFile(this.cfgPath(), L.join("\r\n") + "\r\n", false);
    },
    setCfg(k, v) {
        k = String(k || "").toLowerCase();
        if (!hasOwn(SPECTRUM_CFG_KEYS, k)) return "unknown setting. Keys: " + Object.keys(SPECTRUM_CFG_KEYS).join(", ");
        let n = Number(v), r = SPECTRUM_CFG_KEYS[k];
        if (!isFinite(n) || String(v).trim() === "") return k + " needs a number";
        if (n < r[0] || n > r[1]) return k + " must be " + r[0] + " .. " + r[1];
        try { let m = this.readCfg(); m[k] = String(n); this.writeCfg(m); } catch (e) { ErrLog.note("SpectrumFeeder.setCfg:8316", e); return e.message; }
        return "";
    },
    start(cb) {
        cb = cb || function () {};
        if (GameMode.holds("spectrum")) { cb("blocked by Game Mode"); return; }
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("SpectrumFeeder.start:8323", e); cb("no file access"); return; }
        if (this.running()) { cb("already running"); return; }
        let exe = this.exe();
        if (!pathVarSafe(exe)) { cb("unsafe path"); return; }
        if (!fso.FileExists(exe)) { cb("f2kspectrum.exe not found at " + exe + ". Type: yemk-pkg install f2kspectrum"); return; }
        let pin = this.pin();
        if (!pin) { cb("exe is not pinned yet. When you trust your build, type: spectrum pin"); return; }
        this._starting = Date.now() + 6000;
        this.hash(h => {
            if (!h) { this._starting = 0; cb("could not hash the exe"); return; }
            if (h !== pin) { this._starting = 0; cb("exe changed since you pinned it. If YOU rebuilt it, type: spectrum pin"); return; }
            try {
                fsoMkdirP(fso, this.prefix() + "\\var");
                if (!fso.FileExists(this.cfgPath())) this.writeCfg({});
                getShell().Run('"' + exe + '" --out "' + this.out() + '" --cfg "' + this.cfgPath() + '"', 0, false);
            } catch (e) { ErrLog.note("SpectrumFeeder.start:8338", e); this._starting = 0; cb(e.message); return; }
            cb("");
        });
    },
    stop() {
        try { art1Fso().CreateTextFile(this.out() + ".stop", true).Close(); } catch (e) { ErrLog.note("SpectrumFeeder.stop:8343", e); return false; }
        this._run = false; this._starting = 0; this._chk = Date.now();
        return true;
    },
    kill() {
        if (!this.running()) return false;
        this.stop();
        if (typeof setTimeout === "function") {
            let outPath = this.out();
            setTimeout(() => {
                try {
                    if (art1Fso().FileExists(outPath)) {
                        let ps = "Get-CimInstance Win32_Process -Filter \"Name='f2kspectrum.exe'\" | Where-Object { $_.CommandLine -like " + psq("*" + outPath + "*") + " } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }";
                        getShell().Run("powershell.exe -NoProfile -WindowStyle Hidden -EncodedCommand " + psEncode(ps), 0, false);
                    }
                } catch (e) { ErrLog.note("SpectrumFeeder.kill:8358", e); }
            }, 500);
        }
        return true;
    },
    doPin(cb) {
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("SpectrumFeeder.doPin:8365", e); cb("no file access"); return; }
        if (!fso.FileExists(this.exe())) { cb("f2kspectrum.exe not found at " + this.exe() + ". Type: yemk-pkg install f2kspectrum"); return; }
        this.hash(h => {
            if (!h) { cb("could not hash the exe"); return; }
            window.SetProperty("Spectrum.Pin", h);
            cb("", h);
        });
    },
    autoStart() {
        if (this.startTried || !this.auto() || this.running()) return;
        this.startTried = true;
        this.start(m => { this.state = m; });
    }
};
