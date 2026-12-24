
function parseLimit(s) {
    s = String(s || "").trim().toLowerCase();
    if (/^(0|unlimited|inf|infinite|none|nolimit|no-limit)$/.test(s)) return 0;
    let m = /^(\d+(?:\.\d+)?)\s*(k|kb|m|mb|g|gb)?$/.exec(s);
    if (!m) return null;
    let u = (m[2] || "").charAt(0), mult = u === "k" ? 1024 : u === "m" ? MB : u === "g" ? 1024 * MB : 1;
    return Math.round(parseFloat(m[1]) * mult);
}

const PL_EXTS = ["fpl", "m3u8", "m3u"];
function plSafeFileName(n) {
    let s = String(n).replace(/[\x00-\x1f\\\/:*?"<>|]/g, "_").replace(/^[. ]+|[. ]+$/g, "");
    if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(s)) s = "_" + s;
    if (s.length > 120) s = s.slice(0, 120).replace(/[. ]+$/, "");
    return s || "playlist";
}
function plIsExt(e) { return PL_EXTS.indexOf(String(e).toLowerCase()) >= 0; }
function plDefaultDir() { return F2kEnv.pathDirs()[0] || (stripSlash(F2kEnv.get("HOME")) + "\\playlists"); }

function plFindFile(spec, fso) {
    let p = toWinPath(spec), tried = [];
    let bases = isAbsWinPath(p) ? [p] : F2kEnv.pathDirs().map(d => d + "\\" + p);
    let list = [];
    bases.forEach(b => { if (plIsExt(art1Ext(b))) list.push(b); else PL_EXTS.forEach(e => list.push(b + "." + e)); });
    for (let i = 0; i < list.length; i++) {
        tried.push(list[i]);
        try { if (fso.FileExists(list[i])) return { path: list[i], tried: tried }; } catch (e) { ErrLog.note("plFindFile:3359", e); }
    }
    return { path: null, tried: tried };
}

function plExportTarget(spec, plName, fmt, fso) {
    let p;
    if (!spec) p = plDefaultDir() + "\\" + plSafeFileName(plName);
    else {
        p = toWinPath(spec);
        if (!isAbsWinPath(p)) p = plDefaultDir() + "\\" + p;
        try { if (fso.FolderExists(p)) p += "\\" + plSafeFileName(plName); } catch (e) { ErrLog.note("plExportTarget:3370", e); }
    }
    if (plIsExt(art1Ext(p))) p = p.replace(/\.[^.\\\/]+$/, "");
    return p + "." + fmt;
}

function plCanWriteFpl() { return typeof plman.SavePlaylist === "function"; }

function writeTextFile(path, text, utf8) {
    if (text === "") { art1Fso().CreateTextFile(path, true, false).Close(); return; }
    let s = new ActiveXObject("ADODB.Stream");
    s.Type = 2; s.Charset = utf8 ? "utf-8" : "windows-1252"; s.Open(); s.WriteText(text);
    if (utf8) {
        s.Position = 0; s.Type = 1;
        s.Position = s.Size >= 3 ? 3 : s.Size;
        let b = new ActiveXObject("ADODB.Stream");
        b.Type = 1; b.Open(); s.CopyTo(b); b.SaveToFile(path, 2); b.Close();
    } else s.SaveToFile(path, 2);
    s.Close();
}

function plBuildM3u(idx) {
    let items = plman.GetPlaylistItems(idx), lines = ["#EXTM3U"];
    let one = s => String(s || "").replace(/[\r\n]+/g, " ");
    for (let i = 0; i < items.Count; i++) {
        let h = items[i];
        let secs = Math.round(h.Length); if (isNaN(secs) || secs <= 0) secs = -1;
        let a = one(TF.artist.EvalWithMetadb(h)), t = one(TF.title.EvalWithMetadb(h));
        lines.push("#EXTINF:" + secs + "," + (a ? a + " - " : "") + t);
        lines.push(String(h.Path || "").replace(/^file:\/\/\/(?=[A-Za-z]:)/i, "").replace(/^file:\/\//i, "")); // peepeepoopoo important
    }
    return lines.join("\r\n") + "\r\n";
}

function plLocations(path, fso) {
    if (art1Ext(path) === "fpl") return [path];
    let txt = readTextUtf8(path);
    if (txt === null) return null;
    let base = fso.GetParentFolderName(path), out = [];
    out.blocked = 0;
    txt.split(/\r?\n/).forEach(l => {
        l = l.trim();
        if (!l || l.charAt(0) === "#") return;
        if (/^file:\/\/\/[A-Za-z]:/i.test(l)) l = l.slice(8);
        else if (/^[A-Za-z][A-Za-z0-9+.\-]+:\/\//.test(l)) { // peepeepoopoo important 2
            if (/^(https?|mms|rtsp):\/\//i.test(l)) out.push(l);
            else out.blocked++;
            return;
        }
        l = l.replace(/\//g, "\\");
        if (/^\\\\/.test(l)) { out.blocked++; return; }
        if (!isAbsWinPath(l)) l = base + "\\" + l;
        try { l = fso.GetAbsolutePathName(l); } catch (e) { ErrLog.note("plLocations:3422", e); }
        if (/^\\\\/.test(l) || !/^[A-Za-z]:\\/.test(l)) { out.blocked++; return; }
        out.push(l);
    });
    return out;
}

const PlaylistFiles = {
    map: {},
    load() { try { let o = JSON.parse(window.GetProperty("Playlist.Files", "{}")); if (o && typeof o === "object") this.map = o; } catch (e) { ErrLog.note("PlaylistFiles.load:3431", e); } },
    save() { try { window.SetProperty("Playlist.Files", JSON.stringify(this.map)); } catch (e) { ErrLog.note("PlaylistFiles.save:3432", e); } },
    get(name) { return hasOwn(this.map, name) ? this.map[name] : ""; },
    set(name, path) { this.map[name] = path; this.save(); },
    remove(name) { if (hasOwn(this.map, name)) { delete this.map[name]; this.save(); } },
    rename(a, b) { if (hasOwn(this.map, a)) { this.map[b] = this.map[a]; delete this.map[a]; this.save(); } }
};
PlaylistFiles.load();
const PlaylistBackup = {
    keep: 10,
    root() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\playlist-backup"; },
    stamp() {
        let d = new Date(), p = (n, w) => ("000" + n).slice(-(w || 2));
        return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + "-" + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) + "-" + p(d.getMilliseconds(), 3);
    },
    snapshot(reason, idx) {
        let res = { ok: false, targetOk: false, dir: "", saved: 0, failed: [], error: "" };
        let fso, root, dir;
        try {
            fso = art1Fso();
            root = this.root();
            dir = root + "\\" + this.stamp() + "-" + plSafeFileName(reason);
            fsoMkdirP(fso, dir);
        } catch (e) { ErrLog.note("PlaylistBackup.snapshot:3454", e); res.error = "cannot create the backup folder (" + e.message + ")"; return res; }
        res.dir = dir;
        let okIdx = {};
        for (let i = 0; i < plman.PlaylistCount; i++) {
            let base = dir + "\\" + (i + 1) + "-" + plSafeFileName(plman.GetPlaylistName(i)), ok = false;
            if (plCanWriteFpl()) { try { plman.SavePlaylist(i, base + ".fpl"); ok = fso.FileExists(base + ".fpl"); } catch (e) { ErrLog.note("PlaylistBackup.snapshot:3459", e); ok = false; } }
            if (!ok) { try { writeTextFile(base + ".m3u8", plBuildM3u(i), true); ok = fso.FileExists(base + ".m3u8"); } catch (e) { ErrLog.note("PlaylistBackup.snapshot:3460", e); ok = false; } }
            if (ok) { res.saved++; okIdx[i] = true; } else res.failed.push(plman.GetPlaylistName(i));
        }
        res.ok = res.failed.length === 0;
        res.targetOk = idx === undefined ? res.ok : !!okIdx[idx];
        this.prune(fso, root);
        return res;
    },
    prune(fso, root) {
        try {
            let names = [];
            for (let e = new Enumerator(fso.GetFolder(root).SubFolders); !e.atEnd(); e.moveNext()) {
                let n = e.item().Name;
                if (/^\d{8}-\d{6}-\d{3}-/.test(n)) names.push(n);
            }
            names.sort();
            for (let i = 0; i < names.length - this.keep; i++) {
                try { fso.DeleteFolder(root + "\\" + names[i], true); } catch (e) { ErrLog.note("PlaylistBackup.prune:3477", e); }
            }
        } catch (e) { ErrLog.note("PlaylistBackup.prune:3479", e); }
    },
    enabled() { return String(window.GetProperty("Playlist.Backup", "on")) !== "off"; },
    setEnabled(v) { window.SetProperty("Playlist.Backup", v ? "on" : "off"); },
    gate(reason, idx, say) {
        if (!this.enabled()) return true;
        let r = this.snapshot(reason, idx);
        if (!r.targetOk) { say("[!] Backup failed" + (r.error ? " (" + r.error + ")" : "") + ". Nothing was changed."); return false; }
        if (r.failed.length) say("[~] " + r.failed.length + " other playlist(s) could not be backed up.");
        say("[OK] Backed up " + r.saved + " playlist(s) to " + r.dir);
        return true;
    },
    daily() {
        if (!this.enabled()) return;
        let today = this.stamp().slice(0, 8);
        if (String(window.GetProperty("Playlist.BackupDay", "")) === today) return;
        let go = () => {
            let r = this.snapshot("daily");
            if (r.saved > 0) window.SetProperty("Playlist.BackupDay", today);
        };
        if (typeof setTimeout === "function") setTimeout(go, 3000); else go();
    }
};

const PlaylistRestore = {
    stampLabel(st) { return st.slice(0, 4) + "-" + st.slice(4, 6) + "-" + st.slice(6, 8) + " " + st.slice(9, 11) + ":" + st.slice(11, 13) + ":" + st.slice(13, 15); },
    snapshots(fso) {
        let out = [], root = PlaylistBackup.root();
        try {
            if (!fso.FolderExists(root)) return out;
            for (let e = new Enumerator(fso.GetFolder(root).SubFolders); !e.atEnd(); e.moveNext()) {
                let f = e.item(), name = String(f.Name), m = /^(\d{8}-\d{6})-\d{3}-(.+)$/.exec(name);
                if (!m) continue;
                let files = [];
                for (let k = new Enumerator(f.Files); !k.atEnd(); k.moveNext()) {
                    let p = k.item(), fm = /^(\d+)-(.+)\.(fpl|m3u8|m3u)$/i.exec(String(p.Name));
                    if (fm) files.push({ path: String(p.Path), safe: fm[2], ext: fm[3].toLowerCase() });
                }
                if (files.length) out.push({ id: name, stamp: m[1], reason: m[2], files: files });
            }
        } catch (e) { ErrLog.note("PlaylistRestore.snapshots:3519", e); }
        out.sort((a, b) => (a.id < b.id ? 1 : a.id > b.id ? -1 : 0));
        return out;
    }
};
