const Bio = {
    text: "", title: "", url: "", artist: "", source: "", err: "", fetching: false, tried: {},
    tf: fb.TitleFormat("$meta(artist,0)"), tfAA: fb.TitleFormat("$meta(album artist,0)"),
    clean(a) {
        a = String(a || "").replace(/\s*[\(\[]?\s*\b(feat\.?|ft\.?|featuring)\b.*$/i, "").trim();
        return /^(various(\s+artists)?|va|unknown artist)$/i.test(a) ? "" : a;
    },
    auto: !!window.GetProperty("Bio.Auto", false),
    setAuto(v) { this.auto = !!v; try { window.SetProperty("Bio.Auto", this.auto); } catch (e) { ErrLog.note("Bio.setAuto:8672", e); } },
    dirs() { return [stripSlash(F2kEnv.get("HOME")) + "\\bio", stripSlash(F2kEnv.get("PREFIX")) + "\\share\\bio"]; },
    load() {
        this.text = this.title = this.url = this.source = this.err = "";
        let h = nowPlayingHandle();
        let a0 = h ? this.clean(this.tf.EvalWithMetadb(h)) : "";
        if (!a0 && h) a0 = this.clean(this.tfAA.EvalWithMetadb(h));
        this.artist = a0;
        if (this.artist) {
            let n = plSafeFileName(this.artist), d = this.dirs();
            try {
                let fso = art1Fso(), mine = d[0] + "\\" + n + ".txt", cache = d[1] + "\\" + n + ".json";
                if (fso.FileExists(mine)) { let t = readTextUtf8(mine); if (t && t.trim()) { this.text = t.trim(); this.source = "your file"; } }
                if (!this.text && fso.FileExists(cache)) {
                    let o = JSON.parse(readTextUtf8(cache));
                    if (o && typeof o.text === "string") { this.text = o.text; this.title = o.title || ""; this.url = o.url || ""; this.source = o.src || "Wikipedia"; }
                }
            } catch (e) { ErrLog.note("Bio.load:8689", e); }
            if (!this.text && this.auto && !GameMode.holds("lyrics") && !this.tried[this.artist]) { this.tried[this.artist] = 1; this.fetchOnline(); }
        }
        try { mainApp.bioPanel.invalidate(); } catch (e) { ErrLog.note("Bio.load:8692", e); }
    },
    fetchOnline() {
        if (this.fetching || !this.artist || typeof setInterval !== "function") return;
        let artist = this.artist, fso, tmp = stripSlash(F2kEnv.get("TMPDIR")), id = Date.now() + "" + Math.floor(Math.random() * 1e6);
        let rq = tmp + "\\bio-" + id + ".req.json", rs = tmp + "\\bio-" + id + ".res.json";
        try {
            fso = art1Fso(); fsoMkdirP(fso, tmp);
            writeTextFile(rq, JSON.stringify({ artist: artist, names: [artist + " (band)", artist + " (musician)", artist + " (singer)", artist] }), true);
            runPsHelper("bio-fetch.ps1", [rq]);
        } catch (e) { ErrLog.note("Bio.fetchOnline:8702", e); this.err = e.message; return; }
        this.fetching = true; this.err = "";
        let t0 = Date.now(), self = this, timer = setInterval(() => {
            let fin = false, res = null, msg = "";
            try { if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); } else if (Date.now() - t0 > 45000) { fin = true; msg = "timed out"; } }
            catch (e) { ErrLog.note("Bio.timer:8707", e); fin = true; msg = e.message; }
            if (!fin) return;
            clearInterval(timer); self.fetching = false;
            try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Bio.timer:8710", e); } try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Bio.timer:8710", e); }
            if (msg || !res || !res.ok) self.err = msg || (res && res.error) || "no answer";
            else {
                let text = String(res.text).replace(/[\x00-\x08\x0b-\x1f]/g, "").slice(0, 6000);
                let url = /^https:\/\/en\.wikipedia\.org\//.test(String(res.url || "")) ? res.url : "";
                let bsrc = res.src === "TheAudioDB" ? "TheAudioDB" : "Wikipedia";
                try { let dir = self.dirs()[1]; fsoMkdirP(fso, dir); writeTextFile(dir + "\\" + plSafeFileName(artist) + ".json", JSON.stringify({ title: String(res.title), text: text, url: url, src: bsrc }), true); } catch (e) { ErrLog.note("Bio.timer:8716", e); }
                if (self.artist === artist) { self.text = text; self.title = String(res.title); self.url = url; self.source = bsrc; }
            }
            try { mainApp.bioPanel.invalidate(); } catch (e) { ErrLog.note("Bio.timer:8719", e); }
        }, 250);
    }
};
