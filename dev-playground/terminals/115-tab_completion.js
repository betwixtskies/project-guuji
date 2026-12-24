
const TAB_CMDS = ["albumview", "aa", "annihilate", "alias", "albumres", "art", "artscrape", "audio", "cache", "cat", "cd", "chmod", "clear", "colors", "columns", "console", // i give up alphabetising this shit LOL (literally basic python fix and i wont do shi)
    "cp", "date", "db", "df", "dsp", "du", "echo", "host", "env", "exit", "export", "f2k-art1", "f2k-art2", "f2k-art3", "f2k-comp", "yemk-pkg", "guuji",
    "find", "fortune", "fps", "ftpd", "fs", "grep", "head", "help", "history", "honeypot", "gamemode", "hotkey", "ifconfig", "killservers", "layout", "libpin", "logbuf", "lrc", "ls",
    "mem", "mkdir", "mv", "neofetch", "neolive", "next", "np", "nowplaying", "notepad", "npad", "pause", "selftest", "bashrc", "play", "playlist", "prev", "profile", "pwd", "sed", "eval", "set", "trap", "readonly", "declare", "typeset", "let", "mapfile", "readarray", "getopts", "command", "wait", "expr", "read", "test", "shift", "return", "local",
    "queue", "radio", "reload", "reset", "rg", "rm", "rmdir", "roll", "scroll", "seek", "serve", "sh", "sharedir", "shortcut", "sleep", "sleepy", "smb", "sort", "spectrum",
    "dirs", "popd", "pushd", "realpath", "stat", "stats", "stop", "tac", "tail", "tee", "textq", "textsize", "theme", "time", "tls", "touch", "tr", "tunnel", "txtanim", "type", "uname", "unalias", "unset",
    "upnp", "uptime", "volume", "wc", "which", "whoami", "xargs", "xsh", "yemk-api", "yemk-setup-storage", "base64", "basename", "builtin", "dirname", "md5sum", "nl", "printf", "rev", "sha1sum", "sha256sum", "previous", "source", "bash", "cut", "uniq", "artpreload", "libtime", "sudo", "su", "root", "vol", "lyrics", "printenv", "setup-storage",
    "awk", "paste", "join", "comm", "diff", "fold", "fmt", "column", "expand", "od", "xxd", "strings", "split", "cmd", "powershell", "gb", "shuf", "yes", "mktemp", "ln", "readlink", "file", "tput", "stty", "jobs", "bg", "fg", "kill", "ps", "pgrep", "base32", "basenc", "csplit", "pr", "ptx", "tsort", "unexpand", "factor", "numfmt", "sum", "cksum", "dd", "install", "link", "unlink", "truncate", "shred", "vdir", "pathchk", "sync", "chown", "id", "logname", "groups", "users", "who", "nproc", "hostid", "ident", "pastelimit", "sha384sum", "sha512sum", "ulimit", "umask", "true", "false", "seq", "shopt", "hash", "conlog", "break", "continue", "md5", "sha1", "sha256", "cygpath", "caller", "times"];
const TAB_SUBS = {
    helper: ["cmd", "powershell", "gb", "status", "setup", "on", "off", "hidden", "ask", "default"],
    session: ["max"],
    playlist: ["list", "create", "rename", "delete", "add", "pos", "lock", "unlock", "export", "import", "reload", "backup", "backups", "restore"],
    radio: ["list", "add", "remove", "play"],
    fs: ["cd", "pwd", "ls", "cat", "mkdir", "rmdir", "rm", "cp", "mv", "touch", "stat", "head", "tail", "find", "du", "base64", "md5", "sha1", "sha256"],
    theme: ["light", "dark"],
    profile: ["list", "load", "delete", "export", "import", "--ascii", "--save"],
    lrc: ["status", "show", "reload", "offset", "import", "lead", "fetch", "batch", "auto", "delete"],
    upnp: ["scan", "list", "use", "output", "cast", "sync", "mute", "unmute", "play", "pause", "stop", "next", "prev", "vol", "send", "status"],
    xsh: ["list", "add", "rm", "attach", "attachmode", "run", "put", "get", "bridge", "keyhelp"], libpin: ["status", "pin", "unpin"],
    mem: ["level", "set", "idle", "now", "reset"],
    gamemode: ["on", "off", "toggle", "auto", "games", "status"],
    "yemk-api": ["serve", "stop", "status", "get", "post", "tcp", "udp", "serial"],
    "honeypot": ["on", "off", "start", "stop", "status", "bans", "clear"],
    serve: ["start", "stop", "status", "logs"],
    ftpd: ["start", "stop", "status", "logs"],
    smb: ["list", "share", "unshare"],
    "yemk-setup-storage": ["setup", "status", "grant", "revoke", "lock"],
    tls: ["reset"],
	host: ["auto","smp","jsplitter","probe"],
    dsp: ["eq", "reverb", "dspm", "test", "reset", "settings", "list", "show", "hide", "path", "add", "rm"],
    shortcut: ["list", "fns", "add", "rm", "run", "reset"],
    hotkey: ["list", "f2k", "add", "rm", "run", "reset"],
    spectrum: ["start", "stop", "status", "pin", "auto", "cfg", "reset", "devices", "device"],
    console: ["open", "clear", "save", "path", "status"],
    logbuf: ["file", "reset", "unlimited"],
    volume: ["up", "down", "mute", "unmute"],
    tunnel: ["quick", "install", "setup", "start", "stop", "status", "logs"],
    "guuji": ["status", "check", "update", "apply", "source", "target", "help"],
    "yemk-pkg": ["source", "list", "list-all", "list-installed", "search", "show", "info", "files", "expert", "install", "reinstall", "upgrade", "uninstall", "remove", "autoclean", "update"],
    vol: ["up", "down", "mute", "unmute"],
    reset: ["skin", "profiles", "directories", "permissions", "radio", "locks", "cache", "dsp", "logs", "history", "favourites", "all"],
    cache: ["clear"],
	root: ["protected","admin","status"],
    albumres: ["auto", "small", "medium", "large", "original"],
    textq: ["sharp", "crisp", "smooth", "system"],
	textsize: ["auto", "reset"],
    sharedir: ["show", "set", "clear"],
    scroll: ["mode", "reset"],
    sort: ["title", "artist", "album", "duration"],
    colors: ["list", "set", "reset"]
};
const TAB_DIRS_ONLY = ["cd", "rmdir"];

const ShareDir = {
    file() { return stripSlash(F2kEnv.get("PREFIX")) + "\\etc\\sharedir.txt"; },
    get() {
        try {
            let f = this.file(), fso = art1Fso();
            if (!fso.FileExists(f)) return "";
            let p = String(readTextUtf8(f) || "").replace(/[\r\n]+/g, "").trim();
            return (p && pathVarSafe(p)) ? p : "";
        } catch (e) { ErrLog.note("ShareDir.get:18154", e); return ""; }
    },
    set(p) {
        fsoMkdirP(art1Fso(), stripSlash(F2kEnv.get("PREFIX")) + "\\etc");
        writeTextFile(this.file(), p, true);
    },
    clear() { try { let f = this.file(); if (art1Fso().FileExists(f)) art1Fso().DeleteFile(f, true); } catch (e) { ErrLog.note("ShareDir.clear:18160", e); } }
};

function serversNoPass(s) {
    let o = {};
    Object.keys(s || {}).forEach(k => { o[k] = Object.assign({}, s[k], { pass: "" }); });
    return JSON.stringify(o);
}
