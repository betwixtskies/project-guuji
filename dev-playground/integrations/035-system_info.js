
let _sysInfoCache = null;








function cleanPath(p) {
    p = String(p || "").replace(/^file:\/\//i, "");
    if (p && !/[\\\/]$/.test(p)) p += "\\";
    return p;
}
function trimVersion(v) { return String(v || "").replace(/\.0$/, ""); }

function _readProcEnv(sh, varName) {
    try {
        let v = String(sh.ExpandEnvironmentStrings("%" + varName + "%") || "");
        if (v && v !== "%" + varName + "%") return v;
    } catch (e) { ErrLog.note("_readProcEnv:2612", e); }
    return "";
}

function getComponentVersion(dllName, folderName) {
    try {
        let fso = new ActiveXObject("Scripting.FileSystemObject");
        let procArch = "";
        try { procArch = _readProcEnv(getShell(), "PROCESSOR_ARCHITECTURE"); } catch (e) { ErrLog.note("getComponentVersion:2620", e); }
        let prof = "";
        try { prof = cleanPath(fb.ProfilePath); } catch (e) { ErrLog.note("getComponentVersion:2622", e); }

        let dirs = [];
        if (prof) {
            if (procArch === "AMD64") {
                dirs.push(prof + "user-components-x64\\" + folderName + "\\");
                dirs.push(prof + "user-components\\" + folderName + "\\");
            } else if (procArch === "ARM64") {
                dirs.push(prof + "user-components-arm64\\" + folderName + "\\");
                dirs.push(prof + "user-components-x64\\" + folderName + "\\");
                dirs.push(prof + "user-components\\" + folderName + "\\");
            } else {
                dirs.push(prof + "user-components\\" + folderName + "\\");
                dirs.push(prof + "user-components-x64\\" + folderName + "\\");
            }
        }
        try { dirs.push(cleanPath(fb.ComponentPath)); } catch (e) { ErrLog.note("getComponentVersion:2638", e); }
        try { dirs.push(cleanPath(fb.FoobarPath) + "components\\"); } catch (e) { ErrLog.note("getComponentVersion:2639", e); }

        for (let i = 0; i < dirs.length; i++) {
            let p = dirs[i] + dllName;
            if (fso.FileExists(p)) {
                let v = fso.GetFileVersion(p);
                if (v) return trimVersion(v);
            }
        }
    } catch (e) { ErrLog.note("getComponentVersion:2648", e); }
    return "";
}

function getSystemInfo() {
    if (_sysInfoCache) return _sysInfoCache;
    if (typeof Host !== "undefined" && typeof Host.detect === "function") Host.detect();

    let os = "Windows (unknown)";
    let osArch = "";
    let fbBits = "";

    try {
        let sh = getShell();
        let key = "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\";
        let name = String(sh.RegRead(key + "ProductName"));
        let build = parseInt(sh.RegRead(key + "CurrentBuild"), 10) || 0;
        let disp = "";
        try { disp = String(sh.RegRead(key + "DisplayVersion")); }
        catch (e1) { ErrLog.note("getSystemInfo:2667", e1); try { disp = String(sh.RegRead(key + "ReleaseId")); } catch (e2) { ErrLog.note("getSystemInfo:2667", e2); disp = ""; } }

        if (build >= 22000 && name.indexOf("Windows 10") !== -1) name = name.replace("Windows 10", "Windows 11");

        let procArch = _readProcEnv(sh, "PROCESSOR_ARCHITECTURE");
        let wowArch = _readProcEnv(sh, "PROCESSOR_ARCHITEW6432");
        let realArch = wowArch !== "" ? wowArch : procArch;

        if (realArch === "AMD64") osArch = "x64";
        else if (realArch === "ARM64") osArch = "ARM64";
        else if (realArch === "x86") osArch = "x86";
        else osArch = realArch;

        if (procArch === "x86") fbBits = "32-bit";
        else if (procArch === "ARM64") fbBits = "ARM64";
        else if (procArch) fbBits = "64-bit";

        os = name + (disp ? " " + disp : "") + (build ? " (build " + build + ")" : "") + (osArch ? " " + osArch : "");
    } catch (e) { ErrLog.note("getSystemInfo:2685", e);
        os = "Windows (could not read registry)";
    }

    let fbVer = "";
    try { fbVer = String(TF.fbVersion.Eval() || ""); } catch (e) { ErrLog.note("getSystemInfo:2690", e); }
    fbVer = fbVer.replace(/^foobar2000\s*/i, "").replace(/\s*\[?(x86|x64|ARM64|32-bit|64-bit)\]?/ig, "").replace(/^v/i, "").trim();

    let ui = "";
    let isCui = false;
    try { isCui = (window.InstanceType === 0); } catch (e) { ErrLog.note("getSystemInfo:2695", e); }
    if (isCui) {
        let cv = getComponentVersion("foo_ui_columns.dll", "foo_ui_columns");
        ui = "CUI" + (cv ? " " + cv : "");
    } else {
        ui = "DUI";
    }

    let isJsplitter = (typeof Host !== "undefined" && Host.id === "jsplitter") ||
        (typeof d2d !== "undefined") ||
        (typeof window.DrawMode !== "undefined");

    let hostVer = "";
    if (isJsplitter) {
        hostVer = getComponentVersion("foo_uie_jsplitter.dll", "foo_uie_jsplitter");
    } else {
        try { if (typeof utils.Version === "string" || typeof utils.Version === "number") hostVer = String(utils.Version); } catch (e) { ErrLog.note("getSystemInfo:2711", e); }
        if (!hostVer) hostVer = getComponentVersion("foo_spider_monkey_panel.dll", "foo_spider_monkey_panel");
    }

    let hostLabel = isJsplitter
        ? "JSplitter" + (hostVer ? " " + hostVer : "")
        : ((typeof Host !== "undefined" && typeof Host.label === "function") ? Host.label() : "SMP");

    let client = "foobar2000" + (fbVer ? " v" + fbVer : "") + (fbBits ? " (" + fbBits + ")" : "") +
        " + " + ui + " + " + hostLabel;

    let hw = (typeof probeGpus === "function") ? probeGpus() : null;

    _sysInfoCache = {
        os: os,
        client: client,
        arch: osArch || fbBits,
        cpu: hw ? hw.cpu : "",
        gpu: hw ? hw.summary : "",
        gpus: hw ? hw.gpus : [],
        isDualGpu: hw ? hw.isDual : false,
        isHybridGpu: hw ? hw.isHybrid : false,
        displayGpu: hw ? hw.displayGpu : null,
        renderGpu: hw ? hw.renderGpu : null
    };
    return _sysInfoCache;
}
