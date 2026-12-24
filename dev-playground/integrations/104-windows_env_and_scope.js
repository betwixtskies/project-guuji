function winEnv(name) {
    try {
        let v = String(getShell().Environment("PROCESS").Item(name) || "");
        if (v) return v;
    } catch (e) { ErrLog.note("winEnv:11739", e); }
    try {
        let tok = "%" + name + "%";
        let v = String(getShell().ExpandEnvironmentStrings(tok));
        if (v && v !== tok) return v;
    } catch (e) { ErrLog.note("winEnv:11744", e); }
    return "";
}
function scopeItems(scope) {
    if (scope === "f2k") return fb.GetLibraryItems();
    if (scope === "playlist") { let pc = plman.ActivePlaylist; return pc >= 0 ? plman.GetPlaylistItems(pc) : null; }
    return null;
}

function scanComponents() {
    let fso = art1Fso(), out = [], roots = [], seenRoot = {};
    let is64 = false;
    try { is64 = /64-bit/.test(getSystemInfo().client); } catch (e) { ErrLog.note("scanComponents:11756", e); }
    let addRoot = (label, p) => {
        try {
            p = String(p || "").replace(/[\\\/]+$/, "");
            if (!p || seenRoot[p.toLowerCase()]) return;
            seenRoot[p.toLowerCase()] = true;
            roots.push({ label: label, path: p });
        } catch (e) { ErrLog.note("addRoot:11763", e); }
    };
    try { addRoot("user", cleanPath(fb.ProfilePath) + "user-components" + (is64 ? "-x64" : "")); } catch (e) { ErrLog.note("scanComponents:11765", e); }
    try { addRoot("user", cleanPath(fb.ProfilePath) + "user-components"); } catch (e) { ErrLog.note("scanComponents:11766", e); }
    try { addRoot("core", cleanPath(fb.ComponentPath)); } catch (e) { ErrLog.note("scanComponents:11767", e); }
    try { addRoot("core", cleanPath(fb.FoobarPath) + "components"); } catch (e) { ErrLog.note("scanComponents:11768", e); }

    let seen = {};
    let add = (label, dll) => {
        let name = fso.GetBaseName(dll), key = name.toLowerCase();
        if (seen[key]) return;
        seen[key] = true;
        let v = "";
        try { v = trimVersion(fso.GetFileVersion(dll)); } catch (e) { ErrLog.note("add:11776", e); }
        out.push({ name: name, src: label, ver: v || "?" });
    };
    roots.forEach(r => {
        try {
            if (!fso.FolderExists(r.path)) return;
            let folder = fso.GetFolder(r.path);
            for (let e = new Enumerator(folder.Files); !e.atEnd(); e.moveNext()) {
                let f = e.item();
                if (/^foo_.*\.dll$/i.test(f.Name)) add(r.label, f.Path);
            }
            for (let s = new Enumerator(folder.SubFolders); !s.atEnd(); s.moveNext()) {
                let sub = s.item(), main = sub.Path + "\\" + sub.Name + ".dll";
                if (fso.FileExists(main)) { add(r.label, main); continue; }
                for (let e2 = new Enumerator(sub.Files); !e2.atEnd(); e2.moveNext()) {
                    let f2 = e2.item();
                    if (/^foo_.*\.dll$/i.test(f2.Name)) { add(r.label, f2.Path); break; }
                }
            }
        } catch (e) { ErrLog.note("scanComponents:11795", e); }
    });
    out.sort((a, b) => a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1);
    return out;
}
