
// $PREFIX\var\radio\<smth stuff>.json
const RadioNet = {
    busy: false,
    countries: [],
    stations: [],
    cfgDir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\radio"; },
    exe() { return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\pkg\\rbfetch\\rbfetch.exe"; },
    pin() { return String(window.GetProperty("Radio.Pin", "")).toLowerCase(); },
    country() { return String(window.GetProperty("Radio.Country", "") || "").toUpperCase(); },
    setCountry(cc) { window.SetProperty("Radio.Country", cc || ""); },
    byCc: {},  
    ver: 0,
    cc2(s) { return /^[A-Za-z]{2}$/.test(String(s || "")) ? String(s).toUpperCase() : ""; },
    ensureDir() { try { fsoMkdirP(art1Fso(), this.cfgDir()); return true; } catch (e) { ErrLog.note("RadioNet.ensureDir", e); return false; } },
    readJson(file) {
        try { let t = readTextUtf8(file); return t ? JSON.parse(t) : null; }
        catch (e) { ErrLog.note("RadioNet.readJson", e); return null; }
    },
    hash(cb) {
        let exe = this.exe();
        if (!pathVarSafe(exe) || !cmdSafe(exe)) { cb(""); return; }
        runCmdCaptureAsync('certutil -hashfile "' + exe + '" SHA256', t => {
            let l = String(t || "").split(/\r?\n/).map(x => x.trim()).filter(Boolean);
            let h = l.length >= 2 ? l[1].replace(/\s+/g, "").toLowerCase() : "";
            cb(/^[0-9a-f]{64}$/.test(h) ? h : "");
        }, 20000);
    },
    doPin(cb) {
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("RadioNet.doPin", e); cb("no file access"); return; }
        if (!fso.FileExists(this.exe())) { cb("rbfetch.exe not found at " + this.exe()); return; }
        this.hash(h => {
            if (!h) { cb("could not hash rbfetch.exe"); return; }
            window.SetProperty("Radio.Pin", h);
            cb("", h);
        });
    },
    run(args, outFile, cb) {
        let exe = this.exe(), fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("RadioNet.run:fso", e); cb("no file access"); return; }
        if (!fso.FileExists(exe)) { cb("rbfetch.exe not found at " + exe); return; }
        if (!this.pin()) { cb("rbfetch.exe is not pinned yet. When you trust your build, type: radio pin"); return; }
        if (!pathVarSafe(exe) || !cmdSafe(exe) || !pathVarSafe(outFile) || !cmdSafe(outFile)) { cb("unsafe path"); return; }
        if (this.busy) { cb("a radio fetch is already running"); return; }
        if (!this.ensureDir()) { cb("cannot create " + this.cfgDir()); return; }
        this.busy = true;
        this.hash(h => {
            if (!h) { this.busy = false; cb("could not hash rbfetch.exe"); return; }
            if (h !== this.pin()) { this.busy = false; cb("rbfetch.exe changed since you pinned it. If YOU rebuilt it: radio pin"); return; }
            let cmd = '"' + exe + '" ' + args + ' "' + outFile + '"';
            runCmdCaptureAsync(cmd, out => {
                this.busy = false;
                let txt = String(out || "");
                // an old cache file may still exist, so trust the exe's own status lines, not just the file (i'm indecisive, alright?)
                let ok = /(saved |up to date)/i.test(txt) && fso.FileExists(outFile);
                cb(ok ? "" : "rbfetch failed: " + txt.trim().slice(0, 160));
            }, 120000);
        });
    },
    setCountries(arr) {
        this.ver++;
        if (!Array.isArray(arr)) { this.countries = []; return; }
        this.countries = arr
            .filter(x => x && x.name && this.cc2(x.iso_3166_1))
            .map(x => ({ name: String(x.name), cc: this.cc2(x.iso_3166_1), count: Number(x.stationcount) || 0 }))
            .sort((a, b) => sortKey(a.name) < sortKey(b.name) ? -1 : 1);
    },
    setStations(arr) {
        this.ver++;
        if (!Array.isArray(arr)) { this.stations = []; return; }
        this.stations = arr
            .filter(x => x && /^https?:\/\//i.test(String(x.url_resolved || "")))
            .map(x => ({
                name: String(x.name || "(no name)").trim(),
                url: String(x.url_resolved),
                codec: String(x.codec || ""),
                bitrate: Number(x.bitrate) || 0,
                state: String(x.state || ""),
                cc: String(x.countrycode || "")
            }));
    },
    loadCached() {
        this.setCountries(this.readJson(this.cfgDir() + "\\countries.json"));
        let cc = this.country();
        if (cc) this.setStations(this.readJson(this.cfgDir() + "\\" + cc + ".json"));
    },
    fetchStations(cc, force, say, done) {
        say = say || (() => {}); done = done || (() => {});
        this.run("stations " + cc + (force ? " -f" : ""), this.cfgDir() + "\\" + cc + ".json", err => {
            if (err) { say(err); done(err); return; }
            this.setStations(this.readJson(this.cfgDir() + "\\" + cc + ".json"));
            this.byCc[cc] = this.stations;
            say("[OK] " + this.stations.length + " stations in " + cc + ".");
            done("");
        });
    },
    refresh(force, say, done) {
        say = say || (() => {}); done = done || (() => {});
        this.run(force ? "countries -f" : "countries", this.cfgDir() + "\\countries.json", err => {
            if (err) { say(err); done(err); return; }
            this.setCountries(this.readJson(this.cfgDir() + "\\countries.json"));
            say("[OK] " + this.countries.length + " countries.");
            let cc = this.country();
            if (!cc) { done(""); return; }
            this.fetchStations(cc, force, say, done);
        });
    },
    pickCountry(cc, done) {
        done = done || (() => {});
        this.setCountry(cc);
        if (this.byCc[cc]) { this.stations = this.byCc[cc]; this.ver++; }          // le memory
        else this.setStations(this.readJson(this.cfgDir() + "\\" + cc + ".json")); // le disk
        this.fetchStations(cc, false, null, done);                                 // le rbfetch
    },
    findCountry(q) {
        q = String(q || "").trim();
        if (!q) return null;
        let l = q.toLowerCase();
        let hit = this.countries.find(c => c.cc.toLowerCase() === l)
               || this.countries.find(c => c.name.toLowerCase() === l)
               || this.countries.find(c => c.name.toLowerCase().indexOf(l) >= 0);
        if (hit) return hit;
        return this.cc2(q) ? { name: q.toUpperCase(), cc: this.cc2(q), count: 0 } : null;
    },
    all() {
        return Radio.all().map(s => ({ name: s.name, url: s.url, codec: "saved", state: "", cc: "" })).concat(this.stations);
    },
    autoRefresh() {
        if (!this.pin()) return;
        this.refresh(false, null, null);
    },
    play(st) {
        if (!st || !st.url) return "";
        let idx = findPlaylistIndex(RADIO_NAME);
        if (idx < 0) idx = plman.CreatePlaylist(plman.PlaylistCount, RADIO_NAME);
        try {
            plman.ClearPlaylist(idx);
            plman.AddLocations(idx, [st.url], false);
        } catch (e) { ErrLog.note("RadioNet.play", e); return e.message; }
        this.buffer = { name: st.name, t0: Date.now(), tries: 0, idx: idx, warned: false };
        this.waitThenPlay();
        return "";
    },
    waitThenPlay() {
        let B = this.buffer;
        if (!B) return;
        let n = 0;
        try { n = plman.PlaylistItemCount(B.idx); } catch (e) { ErrLog.note("RadioNet.waitThenPlay:count", e); }
        if (n > 0) {
            try {
                plman.ExecutePlaylistDefaultAction(B.idx, 0);
            } catch (e) { ErrLog.note("RadioNet.waitThenPlay:play", e); }
            this.buffer = null;
            try { mainApp.radioPanel.setBuffering(null); } catch (e) { ErrLog.note("RadioNet.waitThenPlay:clear", e); }
            Paint.all();
            return;
        }
        let waited = Date.now() - B.t0;
        if (waited >= 10000 && !B.warned) {
            B.warned = true;
            try { mainApp.radioPanel.setBuffering("warn", B.name); } catch (e) { ErrLog.note("RadioNet.waitThenPlay:warn", e); }
        } else if (waited < 10000) {
            try { mainApp.radioPanel.setBuffering("wait", B.name); } catch (e) { ErrLog.note("RadioNet.waitThenPlay:wait", e); }
        }
        if (waited >= 30000) {
            this.buffer = null;
            try { mainApp.radioPanel.setBuffering(null); mainApp.radioPanel.flash("Stream did not load (check the URL or connection)"); } catch (e) { ErrLog.note("RadioNet.waitThenPlay:giveup", e); }
            return;
        }
        if (typeof setTimeout === "function") setTimeout(() => this.waitThenPlay(), 300);
    },
};

function radioMatch(hay, q) {
    if (!q) return true;
    let h = sortKey(hay);
    return q.split(/\s+/).every(w => w && h.indexOf(w) >= 0);
}
