
// =====================================================================================
//
// Brace yourself, this shit is organised like I'm a UI dev
//
// f2k shell environment: $HOME/$PREFIX/$PATH mapped onto Windows
//
//   $HOME    your Windows profile folder                (default %USERPROFILE%)
//   $PREFIX  private "usr" root of this panel           (default <foobar profile>\f2k)
//   $TMPDIR  scratch folder                             (default $PREFIX\tmp)
//   $PATH    ';'-separated folders searched by "playlist import" for bare file
//            names; the FIRST one is where "playlist export" writes by default
//            (default $HOME\playlists;$PREFIX\share\playlists;$PREFIX\bin)
//
// Paths typed in the terminal may use $VAR, ${VAR}, a leading ~ (= $HOME), and
// forward slashes. A leading "/" means "inside $PREFIX".
// Change values with:  export NAME=value   |   unset NAME   |   env --reset
// =====================================================================================
const F2K_ENV_PROP = "F2k.Env";
const F2K_VAR_RE = /\$(?:\{([A-Za-z_][A-Za-z0-9_]*)\}|([A-Za-z_][A-Za-z0-9_]*))/g;

function envWinVar(name) {
    try {
        let tok = "%" + name + "%";
        let v = String(getShell().ExpandEnvironmentStrings(tok));
        return v === tok ? "" : v;
    } catch (e) { ErrLog.note("envWinVar:2874", e); return ""; }
}
function stripSlash(p) { return String(p || "").replace(/[\\\/]+$/, ""); }

const F2kEnv = {
    user: {},
    load() {
        try {
            let o = JSON.parse(window.GetProperty(F2K_ENV_PROP, "{}"));
            if (o && typeof o === "object" && !Array.isArray(o)) { this.user = o; ["HOME", "MUSIC", "PREFIX", "TMPDIR", "PATH"].forEach(k => { if (hasOwn(o, k) && !pathVarSafe(String(o[k]))) delete o[k]; }); }
        } catch (e) { ErrLog.note("F2kEnv.load:2884", e); this.user = {}; }
    },
    save() { try { window.SetProperty(F2K_ENV_PROP, JSON.stringify(this.user)); } catch (e) { ErrLog.note("F2kEnv.save:2886", e); } },
	defaults() {
		let profile = stripSlash(cleanPath(fb.ProfilePath));
		let base    = stripSlash(envWinVar("USERPROFILE")) || profile;
		let home    = base + "\\Music\\YEMK";
		let prefix  = profile + "\\f2k";
		return {
			HOME:   home,
			PREFIX: prefix,
			MUSIC:  base + "\\Music",
			TMPDIR: prefix + "\\tmp",
			PATH:   home + "\\playlists;" + prefix + "\\share\\playlists;" + prefix + "\\bin"
		};
	},
    initDirs() {
        try {
            let fso = art1Fso();
            let prefix = stripSlash(this.get("PREFIX"));
            let home   = stripSlash(this.get("HOME"));
            [ prefix, prefix + "\\bin", prefix + "\\etc", prefix + "\\lib",
              prefix + "\\var", prefix + "\\var\\log", prefix + "\\var\\radio",
              prefix + "\\tmp", prefix + "\\share", prefix + "\\share\\playlists",
              home + "\\playlists", home + "\\.config" ].forEach(d => {
                try { fsoMkdirP(fso, d); } catch (e) { ErrLog.note("F2kEnv.initDirs:2909", e); }
            });
            return true;
        } catch (e) { ErrLog.note("F2kEnv.initDirs:2912", e); return false; }
    },
    raw(name) {
        if (hasOwn(this.user, name)) return this.user[name];
        let d = this.defaults();
        return hasOwn(d, name) ? d[name] : null;
    },
    get(name, depth) {
        depth = depth || 0;
        let r = this.raw(name);
        if (r === null) { let w = envWinVar(name); return w === "" ? null : w; }
        return depth > 8 ? r : this.expand(r, depth + 1);
    },
    expand(str, depth) {
        depth = depth || 0;
        let s = String(str);
        if (/^~(?=$|[\\\/])/.test(s)) s = "$HOME" + s.slice(1);
        return s.replace(F2K_VAR_RE, (m, a, b) => { let v = this.get(a || b, depth); return v === null ? m : v; });
    },
    set(name, value) {
        let v = this.expand(value);
        if (["HOME", "MUSIC", "PREFIX", "TMPDIR", "PATH"].indexOf(name) >= 0 && !pathVarSafe(v)) return false;
        this.user[name] = v; this.save(); return true;
    },
    unset(name) { delete this.user[name]; this.save(); },
    reset() { this.user = {}; this.save(); },
    names() {
        let seen = {}, out = [];
        Object.keys(this.defaults()).concat(Object.keys(this.user)).forEach(n => { if (!seen[n]) { seen[n] = 1; out.push(n); } });
        return out;
    },
    pathDirs() {
        return String(this.get("PATH") || "").split(";").map(s => toWinPath(s)).filter(Boolean);
    }
};
F2kEnv.load();

function isAbsWinPath(p) { return /^[A-Za-z]:[\\\/]/.test(p) || /^\\\\[^\\]/.test(p); }

function fsoResolvePath(p) {
    let fso = art1Fso();
    let name = "";
    try { name = fso.GetFileName(p); } catch (e) { ErrLog.note("fsoResolvePath:2954", e); }
    if (name && /[*?]/.test(name)) {
        let parent = "";
        try { parent = fso.GetParentFolderName(p) || ""; } catch (e) { ErrLog.note("fsoResolvePath:2957", e); }
        if (parent) { try { parent = fso.GetAbsolutePathName(parent); } catch (e) { ErrLog.note("fsoResolvePath:2958", e); } }
        if (parent) return stripSlash(parent) + "\\" + name;
        return p;
    }
    try { return fso.GetAbsolutePathName(p); } catch (e) { ErrLog.note("fsoResolvePath:2962", e); return p; }
}

function toWinPath(p) {
    p = F2kEnv.expand(String(p || "").trim());
    if (!p) return "";
    if (/^[A-Za-z]:$/.test(p)) p += "\\";
    if (/^[\\\/]{2}[^\\\/]/.test(p)) {
        p = "\\\\" + p.slice(2).replace(/[\\\/]+/g, "\\");
    } else {
        let mDrv = /^\/([A-Za-z])(?:\/(.*))?$/.exec(p);
        if (mDrv) {
            let pfx = stripSlash(F2kEnv.get("PREFIX")), sub = pfx + "\\" + mDrv[1];
            let hasPfx = false; try { hasPfx = art1Fso().FolderExists(sub); } catch (e) { ErrLog.note("toWinPath:2975", e); }
            if (!hasPfx) p = mDrv[1].toUpperCase() + ":\\" + (mDrv[2] || "").replace(/\//g, "\\");
        }
        p = p.replace(/\//g, "\\");
        if (p.charAt(0) === "\\") p = stripSlash(F2kEnv.get("PREFIX")) + p;
        p = p.replace(/\\{2,}/g, "\\");
    }
    if (isAbsWinPath(p)) { try { p = fsoResolvePath(p); } catch (e) { ErrLog.note("toWinPath:2982", e); } }
    return p.length > 3 ? p.replace(/\\+$/, "") : p;
}
