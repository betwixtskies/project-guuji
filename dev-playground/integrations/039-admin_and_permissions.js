
let _wiped = false;
function fsoMkdirP(fso, dir) {
    if (_wiped) return;
    if (!dir || fso.FolderExists(dir)) return;
    let parent = fso.GetParentFolderName(dir);
    if (parent && parent !== dir) fsoMkdirP(fso, parent);
    fso.CreateFolder(dir);
}

const Root = { on: false, admin: false, enter() { this.on = true; invalidateTermBackdrop(); }, leave() { this.on = false; invalidateTermBackdrop(); } };
const SU_RECYCLE_PS = [
    "$ErrorActionPreference='Continue'",
    "Add-Type -AssemblyName Microsoft.VisualBasic",
    "$enc=New-Object Text.UTF8Encoding($false)",
    "$ok=0;$fail=0",
    "foreach($p in [IO.File]::ReadAllLines($args[0],$enc)){",
    "  if(-not $p){continue}",
    "  try{ [Microsoft.VisualBasic.FileIO.FileSystem]::DeleteFile($p,'OnlyErrorDialogs','SendToRecycleBin'); $ok++ }",
    "  catch{ $fail++; 'FAIL: '+$p+' : '+$_.Exception.Message }",
    "}",
    "'DONE '+$ok+' '+$fail"
].join("\r\n");

const UiHint = {
    K: "Ui.GridHint",
    _r: /^(?=\x2d{2}[\u0066\u0067])(?=.{9,12}$)(?!.*[^\x2d\x5f\w])(?!(?:.*\x2d){4})\x2d{2}(?:(?:\u0067([\x75])\1\x6a[\x69\x31](?=[\x2d\x5f]?\x62)[\x2d\x5f]?\x62([\x6f\x30])\2\x74)|(?:\u0066[\x6f\x30]\x78(?=[\x2d\x5f]?[\x6f\x30]\x61)[\x2d\x5f]?[\x6f\x30]\x61\x74\x68))$/i,
    _v() {
        let p = "";
        try { p = String(fb.ProfilePath || "").toLowerCase(); } catch (e) { ErrLog.note("UiHint._v:3014", e); }
        return "\x67\x31:" + art1Hash("\x73\x68\x72\x69\x6e\x65|\x70|" + p + "|\x6b\x69\x74\x73\x75\x6e\x65");
    },
    m(s) { return this._r.test(String(s || "")); },
    ok() {
        try {
            let v = String(window.GetProperty(this.K, "") || "");
            return /^\x67\x31:[0-9a-f]{1,16}$/i.test(v) && v === this._v();
        } catch (e) { ErrLog.note("UiHint.ok:3022", e); return false; }
    },
    set(on) { try { window.SetProperty(this.K, on ? this._v() : ""); } catch (e) { ErrLog.note("UiHint.set:3024", e); } }
};
const SuTools = {
    protEdit: true,
    load() { try { this.protEdit = !!window.GetProperty("Su.ProtEdit", true); } catch (e) { ErrLog.note("SuTools.load:3028", e); } },
    setProtEdit(v) { this.protEdit = !!v; try { window.SetProperty("Su.ProtEdit", this.protEdit); } catch (e) { ErrLog.note("SuTools.setProtEdit:3029", e); } },
    canEditProtected() { return !!(Root.on && this.protEdit); },
    flash(m) { try { mainApp.left.flash(m); } catch (e) { ErrLog.note("SuTools.flash:3031", e); } },
    pathOf(h) { return String(h.Path || "").replace(/^file:\/\//i, ""); },
    collect(handles) {
        let seen = {}, paths = [], skipped = 0;
        for (let i = 0; i < handles.Count; i++) {
            let p = this.pathOf(handles[i]);
            if (!/^([A-Za-z]:\\|\\\\)/.test(p)) { skipped++; continue; } // streams, cdda, etc.
            let k = p.toLowerCase();
            if (seen[k]) continue;
            seen[k] = 1; paths.push(p);
        }
        return { paths: paths, skipped: skipped };
    },
    copyPaths(handles) {
        let c = this.collect(handles);
        if (!c.paths.length) { this.flash("No local files in the selection."); return; }
        this.flash(clipboardSet(c.paths.join("\r\n")) ? "Copied " + c.paths.length + " path(s)" : "Clipboard is not available.");
    },
    removeFromActive(handles, gone) {
        let pc = plman.ActivePlaylist;
        if (pc < 0 || isLockedPlaylist(pc)) return;
        let all = plman.GetPlaylistItems(pc), idx = [];
        for (let i = 0; i < all.Count; i++) if (gone[this.pathOf(all[i]).toLowerCase()]) idx.push(i);
        if (!idx.length) return;
        try { plman.ClearPlaylistSelection(pc); plman.SetPlaylistSelection(pc, idx, true); plman.RemovePlaylistSelection(pc); } catch (e) { ErrLog.note("SuTools.removeFromActive:3055", e); }
    },
    deleteFlow(handles, permanent) {
        if (!Root.on) return;
        let c = this.collect(handles), okList = [], bad = [], fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("SuTools.deleteFlow:3060", e); this.flash("File access is unavailable."); return; }
        c.paths.forEach(p => {
            let r = Perm.check(p, "w");
            if (!r.ok) bad.push(p + " (" + r.why + ")");
            else if (/[\x00-\x1f]/.test(p)) bad.push(p + " (bad characters)");
            else okList.push(p);
        });
        let n = okList.length;
        if (!n) { this.flash("Nothing deletable" + (c.skipped ? " (" + c.skipped + " non-file items)" : "") + (bad.length ? ", " + bad.length + " not allowed" : "") + "."); return; }
        let first = okList[0].replace(/^.*[\\\/]/, "");
        let msg = (permanent ? "PERMANENTLY delete " : "Send to the Recycle Bin: ") + (n === 1 ? first : n + " files (first: " + first + ")") + "?" +
                  (bad.length ? "\n\n" + bad.length + " more skipped (not allowed)." : "") + (permanent ? "\n\nThis cannot be undone." : "");
        let yes = false;
        try { yes = getShell().Popup(msg, 0, permanent ? "Delete permanently" : "Delete files", 4 + (permanent ? 48 : 32) + 256) === 6; } catch (e) { ErrLog.note("SuTools.deleteFlow:3073", e); }
        if (!yes) return;
        if (permanent && n > 1) {
            let t = "";
            try { t = String(utils.InputBox(window.ID, "Type DELETE to permanently delete " + n + " files:", "Confirm", "", true) || ""); } catch (e) { ErrLog.note("SuTools.deleteFlow:3077", e); return; }
            if (t.trim() !== "DELETE") { this.flash("Cancelled."); return; }
        }
        try {   // a playing file is locked by foobar2000 sooooo
            if (fb.IsPlaying) {
                let np = fb.GetNowPlaying();
                if (np && okList.some(p => p.toLowerCase() === this.pathOf(np).toLowerCase())) fb.Stop();
            }
        } catch (e) { ErrLog.note("SuTools.deleteFlow:3085", e); }
        let done = (deleted, failed) => {
            let T = mainApp.terminal, gone = {};
            deleted.forEach(p => { gone[p.toLowerCase()] = 1; });
            T.log("[su] " + (permanent ? "deleted " : "recycled ") + deleted.length + " file(s)" + (failed.length ? ", " + failed.length + " failed" : ""));
            failed.slice(0, 5).forEach(f => T.log("[!] " + f));
            this.removeFromActive(handles, gone);
            try { TagIndex.clear(); } catch (e) { ErrLog.note("SuTools.done:3092", e); }
            this.flash((permanent ? "Deleted " : "Recycled ") + deleted.length + " file(s)" + (failed.length ? " (" + failed.length + " failed, see terminal)" : "") + ". Rescan the library to drop other dead items.");
            try { mainApp.center.updateList(); } catch (e) { ErrLog.note("SuTools.done:3094", e); }
            Paint.all();
        };
        if (permanent) {
            let del = [], fail = [];
            okList.forEach(p => { try { fso.DeleteFile(p, true); del.push(p); } catch (e) { ErrLog.note("SuTools.deleteFlow:3099", e); fail.push(p + ": " + e.message); } });
            done(del, fail);
            return;
        }
        let tmp = stripSlash(F2kEnv.get("TMPDIR")), lf = tmp + "\\su-del-" + Date.now() + ".txt";
        try { fsoMkdirP(fso, tmp); writeTextFile(lf, okList.join("\r\n") + "\r\n", true); } catch (e) { ErrLog.note("SuTools.deleteFlow:3104", e); this.flash("Could not write the temp list: " + e.message); return; }
        this.flash("Moving " + n + " file(s) to the Recycle Bin...");
        runCmdCaptureAsync("powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand " + psEncode("& {\n" + SU_RECYCLE_PS + "\n} " + psq(lf)), (t) => {
            try { fso.DeleteFile(lf, true); } catch (e) { ErrLog.note("SuTools.deleteFlow:3107", e); }
            let fail = String(t || "").split(/\r?\n/).map(x => x.trim()).filter(l => /^FAIL:/.test(l));
            let del = okList.filter(p => { try { return !fso.FileExists(p); } catch (e) { ErrLog.note("SuTools.del:3109", e); return false; } }); // verify, don't trust output (source: trust me bro)
            done(del, fail);
        }, 120000);
    }
};
const Perm = {
    PROP: "Perm.Grants",
    grants: [],
    key(p) { return stripSlash(String(p || "")).toLowerCase(); },
    inside(p, root) {
        let a = this.key(p), b = this.key(root);
        return !!b && (a === b || a.indexOf(b + "\\") === 0);
    },
    netDenyFor(root) {
        if (Root.on) return [];
        let out = [];
        [F2kEnv.defaults().HOME, F2kEnv.get("HOME")].forEach(h => {
            h = stripSlash(h || "");
            if (h && this.inside(h, root) && this.key(h) !== this.key(root) && out.indexOf(h) < 0) out.push(h);
        });
        return out;
    },
    clean(p) {
        p = String(p || "");
        if (!p || /^\\\\[?.]\\/.test(p) || /[<>"|]/.test(p)) return "";
        if (p.replace(/^[A-Za-z]:/, "").indexOf(":") >= 0) return "";
        try { let fso = art1Fso(), ap = fso.GetAbsolutePathName(p); if (/~\d/.test(ap)) { let cur = ap, tail = ""; for (let g = 0; g < 40 && cur; g++) { if (fso.FolderExists(cur)) { ap = stripSlash(fso.GetFolder(cur).Path) + tail; break; } let par = fso.GetParentFolderName(cur); if (!par || par === cur) break; tail = "\\" + fso.GetFileName(cur) + tail; cur = par; } } if (/~\d/.test(ap)) return ""; return ap; } catch (e) { ErrLog.note("Perm.clean:3135", e); return ""; }
    },
	zone() {
		let d = F2kEnv.defaults();
		return [ { p: d.PREFIX, n: false }, { p: d.PREFIX + "\\share", n: true },
				 { p: d.HOME, n: false },
				 { p: d.HOME + "\\playlists", n: false },
				 { p: d.HOME + "\\.config", n: false } ];
	},
    hardDenied(p) {
        let roots = [winEnv("SystemRoot"), winEnv("ProgramFiles"), winEnv("ProgramFiles(x86)"), winEnv("ProgramW6432"),
                     winEnv("ProgramData"), winEnv("APPDATA"), winEnv("LOCALAPPDATA")];
        // hardcoded fallbacks in case the shell can't resolve env vars!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!
        let sys = (winEnv("SystemDrive") || "C:").replace(/[\\\/].*$/, "");
        if (!winEnv("SystemRoot"))         roots.push(sys + "\\Windows");
        if (!winEnv("ProgramFiles"))       roots.push(sys + "\\Program Files");
        if (!winEnv("ProgramFiles(x86)"))  roots.push(sys + "\\Program Files (x86)");
        if (!winEnv("ProgramData"))        roots.push(sys + "\\ProgramData");
        try { roots.push(cleanPath(fb.FoobarPath)); } catch (e) { ErrLog.note("Perm.hardDenied:3153", e); }
        if (roots.some(r => r && this.inside(p, r))) return true;
        return /(^|\\)(\.ssh|\.gnupg|\.aws|\.azure|\.kube)(\\|$)/i.test(p);
    },
    grantable(p) {
        let s = stripSlash(p);
        if (/^[A-Za-z]:$/.test(s) || /^\\\\[^\\]+(\\[^\\]+)?$/.test(s)) return false;   // drive/network roots. i know, it's almost unreadable. thanks mr. eich
        if (this.hardDenied(p)) return false;
        let d = F2kEnv.defaults();
        let list = [winEnv("USERPROFILE"), d.PREFIX, winEnv("SystemRoot"), winEnv("ProgramFiles"), winEnv("ProgramData")];
        try { list.push(cleanPath(fb.ProfilePath), cleanPath(fb.FoobarPath)); } catch (e) { ErrLog.note("Perm.grantable:3163", e); }
        return !list.some(x => x && this.inside(x, p)); // p must not BE or CONTAIN a protected folder (but i'm deciding whether i can just pull access for p for broadcasting info but but but but)
    },
    reparse(p, upTo) { // true if p (or a parent below upTo) is a junction/symlink. le reminder
        try {
            let fso = art1Fso(), cur = p, guard = 0;
            while (cur && guard++ < 40 && this.inside(cur, upTo)) {
                let it = fso.FolderExists(cur) ? fso.GetFolder(cur) : (fso.FileExists(cur) ? fso.GetFile(cur) : null);
                if (it && (it.Attributes & 1024)) return true;
                if (this.key(cur) === this.key(upTo)) break;
                let par = fso.GetParentFolderName(cur);
                if (!par || par === cur) break;
                cur = par;
            }
        } catch (e) { ErrLog.note("Perm.reparse:3177", e); return true; }
        return false;
    },
    treeHasReparse(dir, cap) {   // fails closed (unreadable/too big = "yes". i mean it. yes)
        cap = cap || { n: 5000 };
        try {
            let f = art1Fso().GetFolder(dir);
            for (let e = new Enumerator(f.SubFolders); !e.atEnd(); e.moveNext()) {
                let s = e.item();
                if (--cap.n < 0 || (s.Attributes & 1024) || this.treeHasReparse(s.Path, cap)) return true;
            }
        } catch (e) { ErrLog.note("Perm.treeHasReparse:3188", e); return true; }
        return false;
    },
    check(path, need) {
        if (Root.on) { let q = this.clean(path); if (q && this.zone().some(z => this.inside(q, z.p))) return { ok: true }; return (q && this.hardDenied(q) && !Root.admin) ? { ok: false, why: "protected location, needs Administrator" } : { ok: true }; }
        let p = this.clean(path);
        if (!p) return { ok: false, why: "unsafe path form" };
        let fso = art1Fso();
        try { if (/[*?]/.test(fso.GetFileName(p))) p = fso.GetParentFolderName(p) || p; } catch (e) { ErrLog.note("Perm.check:3196", e); }
        let zones = this.zone();
        for (let i = 0; i < zones.length; i++) {
            let z = zones[i];
            if ((need !== "n" || z.n) && this.inside(p, z.p))
                return this.reparse(p, z.p) ? { ok: false, why: "goes through a junction/symlink" } : { ok: true };
        }
        if (this.hardDenied(p)) return { ok: false, why: "protected location" };
		if (need === "n" && (this.inside(p, F2kEnv.defaults().HOME) || this.inside(p, stripSlash(F2kEnv.get("HOME") || ""))))
			return { ok: false, why: "network sharing is disabled inside $HOME" };
        for (let i = 0; i < this.grants.length; i++) {
            let g = this.grants[i];
            if (g[need] && this.inside(p, g.path))
                return this.reparse(p, g.path) ? { ok: false, why: "goes through a junction/symlink" } : { ok: true };
        }
        let dir = p;
        try { if (!fso.FolderExists(dir)) dir = fso.GetParentFolderName(dir) || dir; } catch (e) { ErrLog.note("Perm.check:3212", e); }
        return { ok: false, why: "not granted",
                 hint: this.grantable(dir) ? 'yemk-setup-storage grant "' + dir + '"' + (need === "w" ? " --rw" : need === "n" ? " --net" : "") : "" };
    },
    load() {
        try {
            let a = JSON.parse(window.GetProperty(this.PROP, "[]"));
            if (Array.isArray(a)) a.forEach(g => {
                if (g && typeof g.path === "string" && this.grantable(g.path))
                    this.grants.push({ path: stripSlash(g.path), r: true, w: !!g.w, n: !!g.n });
            });
        } catch (e) { ErrLog.note("Perm.load:3223", e); }
    },
    save() { try { window.SetProperty(this.PROP, JSON.stringify(this.grants.filter(g => !g.s))); } catch (e) { ErrLog.note("Perm.save:3225", e); } },
    add(path, w, n, s) {
        let k = this.key(path);
        this.grants = this.grants.filter(g => this.key(g.path) !== k);
        this.grants.push({ path: stripSlash(path), r: true, w: !!w, n: !!n, s: !!s });
        this.save();
    },
    revoke(path) {
        let k = this.key(path), b = this.grants.length;
        this.grants = this.grants.filter(g => this.key(g.path) !== k);
        this.save();
        return b !== this.grants.length;
    }
};
Perm.load();
