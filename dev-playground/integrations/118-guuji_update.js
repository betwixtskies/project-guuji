
const GUUJI_VERSION = "1.0.1";
const GUUJI_DEFAULT_MANIFEST = "https://raw.githubusercontent.com/betwixtskies/project-guuji/main/index.json";
const GUUJI_HOSTS = ["raw.githubusercontent.com", "github.com", "cdn.jsdelivr.net"];

const Guuji = {
    cfg: null,
    get() {
        if (!this.cfg) {
            this.cfg = { manifest: "", target: "" };
            try {
                let s = JSON.parse(window.GetProperty("Guuji.Cfg", "{}"));
                if (s && typeof s.manifest === "string" && Pkg.urlOk(s.manifest)) this.cfg.manifest = s.manifest;
                if (s && typeof s.target === "string" && s.target.length <= 260 && pathVarSafe(s.target)) this.cfg.target = s.target;
            } catch (e) { ErrLog.note("Guuji.get", e); }
        }
        return this.cfg;
    },
    save() { try { window.SetProperty("Guuji.Cfg", JSON.stringify(this.get())); } catch (e) { ErrLog.note("Guuji.save", e); } },
    manifest() { return this.get().manifest || GUUJI_DEFAULT_MANIFEST; },
    stageDir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\guuji\\staged"; },
    stagedManifest() { return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\guuji\\staged.json"; },
    fetchText(url, cb) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Guuji.fetchText:access", e); cb("file / shell access is unavailable"); return; }
        if (typeof setInterval !== "function") { cb("timers are not available"); return; }
        let tmp = stripSlash(F2kEnv.get("TMPDIR")), prefix = stripSlash(F2kEnv.get("PREFIX"));
        let id = Date.now() + "" + Math.floor(Math.random() * 1000000);
        let rq = tmp + "\\guuji-" + id + ".req.json", rs = tmp + "\\guuji-" + id + ".res.json";
        try {
            fsoMkdirP(fso, tmp); fsoMkdirP(fso, prefix + "\\etc");
            writeTextFile(rq, JSON.stringify({ url: url }), true);
            runPsInline(PKG_INDEX_PS, [rq]);
        } catch (e) { ErrLog.note("Guuji.fetchText:start", e); cb(e.message); return; }
        let t0 = Date.now();
        let timer = setInterval(() => {
            let fin = false, res = null, msg = "";
            try {
                if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); }
                else if (Date.now() - t0 > 30000) { fin = true; msg = "timed out"; }
            } catch (e) { ErrLog.note("Guuji.fetchText:timer", e); fin = true; msg = e.message; }
            if (!fin) return;
            clearInterval(timer);
            try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Guuji.fetchText:rq", e); }
            try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Guuji.fetchText:rs", e); }
            if (msg || !res || !res.ok) { cb(msg || (res && res.error) || "no answer"); return; }
            cb("", res.text);
        }, 200);
    },
    validate(text) {
        let obj;
        try { obj = JSON.parse(text); } catch (e) { ErrLog.note("Guuji.validate", e); return { err: "the manifest is not valid JSON" }; }
        if (!obj || obj.format !== "guuji-manifest" || obj.version !== 1) return { err: "not a guuji manifest (version 1)" };
        if (typeof obj.release !== "string" || !/^[0-9A-Za-z.\-]{1,20}$/.test(obj.release)) return { err: "bad release number" };
        if (!Array.isArray(obj.files) || obj.files.length < 1 || obj.files.length > 50) return { err: "needs 1 to 50 files" };
        let files = [];
        for (let i = 0; i < obj.files.length; i++) {
            let f = obj.files[i], tag = "file #" + (i + 1);
            if (!f || !Pkg.pathOk(f.path)) return { err: tag + ": unsafe path" };
            if (!Pkg.urlOk(f.url) || GUUJI_HOSTS.indexOf(Pkg.hostOf(f.url)) < 0) return { err: tag + ": url must be https on " + GUUJI_HOSTS.join(", ") };
            if (typeof f.sha256 !== "string" || !/^[0-9a-fA-F]{64}$/.test(f.sha256)) return { err: tag + ": bad sha256" };
            files.push({ path: f.path, url: f.url, sha256: f.sha256.toLowerCase() });
        }
        return { release: obj.release, files: files, notes: typeof obj.notes === "string" ? obj.notes.replace(/[\x00-\x1f]/g, " ").slice(0, 300) : "" };
    },
    fetchManifest(cb) {
        this.fetchText(this.manifest(), (err, text) => {
            if (err) { cb(err); return; }
            let v = this.validate(text);
            if (v.err) { cb("manifest refused: " + v.err); return; }
            cb("", v);
        });
    },
    fetchFiles(list, i, cb) {
        if (i >= list.length) { cb(""); return; }
        let f = list[i], out = this.stageDir() + "\\" + f.path.replace(/\//g, "\\");
        Pkg.getFile(null, f, (err) => {
            if (err) cb(f.path + ": " + err);
            else this.fetchFiles(list, i + 1, cb);
        }, null, out);
    },
    stage(m, cb) {
        let fso = art1Fso();
        try {
            if (fso.FolderExists(this.stageDir())) fso.DeleteFolder(this.stageDir(), true);
            fsoMkdirP(fso, this.stageDir());
        } catch (e) { ErrLog.note("Guuji.stage:prep", e); cb("could not prepare the staging folder"); return; }
        this.fetchFiles(m.files, 0, (err) => {
            if (err) { cb(err); return; }
            try {
                writeTextFile(this.stagedManifest(), JSON.stringify({ release: m.release, notes: m.notes, files: m.files.map(f => ({ path: f.path })) }, null, 2), true);
            } catch (e) { ErrLog.note("Guuji.stage:write", e); cb("could not record the staged update"); return; }
            cb("");
        });
    },
    readStaged() {
        try {
            if (!art1Fso().FileExists(this.stagedManifest())) return null;
            let o = JSON.parse(readTextUtf8(this.stagedManifest()));
            return o && typeof o.release === "string" && Array.isArray(o.files) ? o : null;
        } catch (e) { ErrLog.note("Guuji.readStaged", e); return null; }
    },
    apply(st) {
        let fso = art1Fso(), target = (this.get().target || "").replace(/\//g, "\\");
        if (!target || !fso.FileExists(target)) return { err: "install file not found: " + target };
        let cut = target.lastIndexOf("\\");
        if (cut < 0) return { err: "invalid install path: " + target };
        let dir = target.substring(0, cut), base = target.substring(cut + 1);
        if (st.files.map(f => f.path).indexOf(base) < 0) return { err: "the update has no " + base + " file" };
        for (let i = 0; i < st.files.length; i++) {
            let rel = st.files[i].path.replace(/\//g, "\\");
            if (!fso.FileExists(this.stageDir() + "\\" + rel)) return { err: "staged file missing: " + st.files[i].path };
        }
        try {
            fso.CopyFile(target, target + ".bak", true);
            st.files.forEach(f => {
                let rel = f.path.replace(/\//g, "\\");
                let dst = dir + "\\" + rel;
                let parent = dst.substring(0, dst.lastIndexOf("\\"));
                fsoMkdirP(fso, parent);
                fso.CopyFile(this.stageDir() + "\\" + rel, dst, true);
            });
        } catch (e) { ErrLog.note("Guuji.apply", e); return { err: "copy failed: " + e.message }; }
        return { ok: true };
    }
};
