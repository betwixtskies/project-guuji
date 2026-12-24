const HELPER_SHELLS = ["cmd", "powershell", "gb"];
const HELPER_LABEL = { cmd: "cmd", powershell: "PowerShell", gb: "Git Bash" };
const HELPER_COL = { cmd: RGB(255, 255, 255), powershell: RGB(83, 145, 254), gb: RGB(240, 80, 51) };
function helperExe(kind) {
    let fso;
    try { fso = art1Fso(); } catch (e) { ErrLog.note("helperExe:739", e); return ""; }
    const pick = list => {
        for (let i = 0; i < list.length; i++) {
            try { if (list[i] && fso.FileExists(list[i])) return list[i]; } catch (e) { ErrLog.note("pick:742", e); }
        }
        return "";
    };
    let root = winEnv("SystemRoot") || "C:\\Windows";
    if (kind === "cmd") return pick([root + "\\System32\\cmd.exe"]);
    if (kind === "powershell") return pick([root + "\\System32\\WindowsPowerShell\\v1.0\\powershell.exe"]);
    if (kind === "gb") {
        let c = [];
        ["ProgramFiles", "ProgramW6432", "ProgramFiles(x86)"].forEach(v => { let b = winEnv(v); if (b) c.push(b + "\\Git\\bin\\bash.exe"); });
        let la = winEnv("LOCALAPPDATA");
        if (la) c.push(la + "\\Programs\\Git\\bin\\bash.exe");
        return pick(c);
    }
    return "";
}

const HELPER_PREVIEW_LINES = 12;
const TreeState = {
    PROP: "Term.TreeOpen",
    map: null,
    load() {
        if (!this.map) {
            try { let o = JSON.parse(window.GetProperty(this.PROP, "{}")); this.map = o && typeof o === "object" && !Array.isArray(o) ? o : {}; }
            catch (e) { ErrLog.note("TreeState.load:766", e); this.map = {}; }
        }
        return this.map;
    },
    get(k) { return !!this.load()[k]; },
    toggle(k) {
        let m = this.load();
        if (m[k]) delete m[k]; else m[k] = true;
        try { window.SetProperty(this.PROP, JSON.stringify(m)); } catch (e) { ErrLog.note("TreeState.toggle:774", e); }
    },
    tabKey(t) { return "tab:" + t.name; },
    helperKey(owner, h) { return "helper:" + owner.name + ":" + h.helper; }
};
