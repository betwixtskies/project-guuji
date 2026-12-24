
let _hwCache = null;
function cleanCpuName(n) {
    return String(n).replace(/\(R\)|\(TM\)|\(C\)/ig, "").replace(/@.*$/, "").replace(/\bwith\b.*$/i, "")
        .replace(/\b\d+-Core\b/ig, "").replace(/\bCore\s+(?=i\d|Ultra)/i, "")
        .replace(/\b(Intel|AMD|Qualcomm|CPU|Processor)\b/ig, "").replace(/\s+/g, " ").trim(); // it would be astonishing once i see qualcomm cpu setup in some neofetch entry LOL
}																							  // can't wait for someone to complain about their neofetch entry not displaying mediatek bullshit. that'd be me once i set my helio g81 ultra phone as my new pc

function cleanGpuName(n) {
    return String(n).replace(/\(R\)|\(TM\)|\(C\)/ig, "").replace(/^\s*(NVIDIA|AMD|ATI|Intel|Qualcomm)\s+/i, "")
        .replace(/\s+/g, " ").trim();
}

function _isVirtualGpu(name, pnpId) {
    if (/Microsoft Basic|Remote Display|Virtual Display|Hyper-V|Parsec|Citrix|Spacedesk|Oculus|Meta Virtual|LuminonCore|IddSampleDriver|AnyDesk|TeamViewer|Indirect Display/i.test(name)) {
        return true;
    }
    if (/^(ROOT|SWD|VMBUS)\\/i.test(pnpId) || /VEN_1414/i.test(pnpId)) return true;
    return false;
}

function _isVmGpu(name, pnpId) {
    return /VMware|VirtualBox|QXL|Red Hat|Bochs/i.test(name) || /VEN_15AD|VEN_80EE|VEN_1AF4/i.test(pnpId);
}

function _wmiProp(obj, name) {
    try { return obj.Properties_.Item(name).Value; } catch (e) { ErrLog.note("_wmiProp:4045", e); }
    try { return obj[name]; } catch (e) { ErrLog.note("_wmiProp:4046", e); }
    return undefined;
}

function _classifyGpu(raw, pnpId, adapterCompat, hasDisplay, driverVer) {
    let name = cleanGpuName(raw);
    let pnp = String(pnpId || "");
    let compat = String(adapterCompat || "");

    let vendor = "Unknown";
    if (/VEN_10DE/i.test(pnp) || /NVIDIA/i.test(raw + " " + compat)) vendor = "NVIDIA";
    else if (/VEN_1002/i.test(pnp) || /\b(AMD|ATI|Advanced Micro Devices)\b/i.test(raw + " " + compat)) vendor = "AMD";
    else if (/VEN_8086/i.test(pnp) || /\bIntel\b/i.test(raw + " " + compat)) vendor = "Intel";
    else if (/VEN_5143|QCOM/i.test(pnp) || /Qualcomm|Adreno/i.test(raw + " " + compat)) vendor = "Qualcomm";

    let role = "gpu";
    if (vendor === "NVIDIA") {
        role = "dgpu";
    } else if (vendor === "AMD") {
        role = /\b(RX\s*\d|Radeon\s*Pro|R[579]\s*\d{3}|Fury|Vega\s*(56|64|Frontier)|FirePro|WX\s*\d|XT\b|XTX\b|GRE\b|\d{4}[MS]\b)/i.test(raw)
            ? "dgpu"
            : "igpu";
    } else if (vendor === "Intel") {
        role = /\bArc\s*([AB]\d{3}|Pro\s*[AB]\d{2,3}|\d{3}M)\b/i.test(raw) ? "dgpu" : "igpu";
    } else if (vendor === "Qualcomm") {
        role = "igpu";
    }

    return {
        raw: String(raw || ""),
        name: name || String(raw || "Unknown GPU"),
        vendor: vendor,
        role: role,
        hasDisplay: !!hasDisplay,
        pnpId: pnp,
        driverVer: String(driverVer || "")
    };
}

function _readUserGpuPref(loc) {
    try {
        if (typeof fb === "undefined" || !fb.FoobarPath) return "";
        let exePath = String(fb.FoobarPath).replace(/^file:\/\//i, "").replace(/\//g, "\\").replace(/\\*$/, "\\") + "foobar2000.exe";
        if (!exePath || exePath === "foobar2000.exe") return "";

        let reg = loc.ConnectServer(".", "root\\default").Get("StdRegProv");
        let inP = reg.Methods_.Item("GetStringValue").InParameters.SpawnInstance_();
        inP.Properties_.Item("hDefKey").Value = 0x80000001; // HKEY_CURRENT_USER
        inP.Properties_.Item("sSubKeyName").Value = "Software\\Microsoft\\DirectX\\UserGpuPreferences";
        inP.Properties_.Item("sValueName").Value = exePath;

        let outP = reg.ExecMethod_("GetStringValue", inP);
        let ret = _wmiProp(outP, "ReturnValue");
        let sVal = _wmiProp(outP, "sValue");
        if (ret === 0 && sVal) {
            let val = String(sVal);
            if (/GpuPreference=2/i.test(val)) return "dgpu";
            if (/GpuPreference=1/i.test(val)) return "igpu";
            if (/GpuPreference=0/i.test(val)) return "auto";
        }
    } catch (e) { ErrLog.note("_readUserGpuPref:4106", e); }
    return "";
}

function _formatGpuList(gpus) {
    if (!gpus.length) return "Unknown GPU";
    let counts = Object.create(null);
    let order = [];
    for (let i = 0; i < gpus.length; i++) {
        let n = gpus[i].name;
        if (!counts[n]) {
            counts[n] = 0;
            order.push(n);
        }
        counts[n]++;
    }
    return order.map(n => (counts[n] > 1 ? counts[n] + "x " : "") + n).join(" / ");
}

function probeGpus(force) {
    if (!force && probeGpus._cache) return probeGpus._cache;

    let cpu = "";
    try {
        let sh = getShell();
        cpu = cleanCpuName(sh.RegRead("HKLM\\HARDWARE\\DESCRIPTION\\System\\CentralProcessor\\0\\ProcessorNameString"));
    } catch (e) { ErrLog.note("probeGpus:4132", e); }

    let gpus = [];
    let vmGpus = [];
    let userPref = "";
    probeGpus._err = "";
    try {
        let loc = new ActiveXObject("WbemScripting.SWbemLocator");
        let svc = loc.ConnectServer(".", "root\\cimv2");
        let items = svc.ExecQuery(
            "SELECT Name, AdapterCompatibility, PNPDeviceID, VideoModeDescription, CurrentHorizontalResolution, ConfigManagerErrorCode, DriverVersion FROM Win32_VideoController"
        );

        let rows = [];
        if (items) {
            try {
                let n = items.Count;
                for (let i = 0; i < n; i++) rows.push(items.ItemIndex(i));
            } catch (e1) { ErrLog.note("probeGpus:4150", e1);
                try {
                    for (let it of items) rows.push(it);
                } catch (e2) { ErrLog.note("probeGpus:4153", e2);
                    if (typeof Enumerator !== "undefined") {
                        try {
                            let e = new Enumerator(items);
                            for (; !e.atEnd(); e.moveNext()) rows.push(e.item());
                        } catch (e3) { ErrLog.note("probeGpus:4158", e3); }
                    }
                }
            }
        }

        for (let i = 0; i < rows.length; i++) {
            let it = rows[i];
            let errCode = _wmiProp(it, "ConfigManagerErrorCode");
            if (typeof errCode === "number" && errCode !== 0) continue;

            let rawVal = _wmiProp(it, "Name");
            let pnpVal = _wmiProp(it, "PNPDeviceID");
            let raw = rawVal == null ? "" : String(rawVal);
            let pnp = pnpVal == null ? "" : String(pnpVal);
            if (!raw || _isVirtualGpu(raw, pnp)) continue;

            let hRes = _wmiProp(it, "CurrentHorizontalResolution");
            let vmdVal = _wmiProp(it, "VideoModeDescription");
            let vmd = vmdVal == null ? "" : String(vmdVal).trim();
            let hasDisplay = (Number(hRes) > 0) || !!vmd;

            let compatVal = _wmiProp(it, "AdapterCompatibility");
            let drvVal = _wmiProp(it, "DriverVersion");
            let entry = _classifyGpu(raw, pnp, compatVal == null ? "" : compatVal, hasDisplay, drvVal == null ? "" : drvVal);
            if (_isVmGpu(raw, pnp)) vmGpus.push(entry);
            else gpus.push(entry);
        }

        if (!gpus.length && vmGpus.length) gpus = vmGpus;
        if (gpus.length > 1) userPref = _readUserGpuPref(loc);
    } catch (e) { ErrLog.note("probeGpus:4189", e);
        probeGpus._err = String(e && e.message ? e.message : e);
    }

    if (!gpus.length) {
        try {
            let sh = getShell();
            let base = "HKLM\\SYSTEM\\CurrentControlSet\\Control\\Class\\{4d36e968-e325-11cd-bfc1-08002be10318}\\";
            let seen = Object.create(null);
            for (let i = 0; i < 64; i++) {
                let sub = base + ("000" + i).slice(-4) + "\\";
                try {
                    let raw = String(sh.RegRead(sub + "DriverDesc") || "");
                    if (!raw || _isVirtualGpu(raw, "")) continue;

                    let matchId = "";
                    try { matchId = String(sh.RegRead(sub + "MatchingDeviceId") || ""); } catch (e2) { ErrLog.note("probeGpus:4205", e2); }
                    if (matchId && /^(swd|root|vmbus|usb)\\/i.test(matchId)) continue;

                    let key = (matchId || raw).toLowerCase();
                    if (seen[key]) continue;
                    seen[key] = true;

                    let drvVer = "";
                    try { drvVer = String(sh.RegRead(sub + "DriverVersion") || ""); } catch (e3) { ErrLog.note("probeGpus:4213", e3); }

                    let entry = _classifyGpu(raw, matchId, "", false, drvVer);
                    if (_isVmGpu(raw, matchId)) vmGpus.push(entry);
                    else gpus.push(entry);
                } catch (e4) { ErrLog.note("probeGpus:4218", e4); }
            }
            if (!gpus.length && vmGpus.length) gpus = vmGpus;
        } catch (e) { ErrLog.note("probeGpus:4221", e); }
    }

    let hasIgpu = gpus.some(g => g.role === "igpu");
    let hasDgpu = gpus.some(g => g.role === "dgpu");
    let isDual = gpus.length > 1;
    let isHybrid = hasIgpu && hasDgpu;

    let displayGpu = gpus.find(g => g.hasDisplay) || gpus[0] || null;
    let renderGpu = displayGpu;

    if (isDual) {
        if (userPref === "dgpu") {
            renderGpu = gpus.find(g => g.role === "dgpu" && g.hasDisplay) || gpus.find(g => g.role === "dgpu") || displayGpu;
        } else if (userPref === "igpu") {
            renderGpu = gpus.find(g => g.role === "igpu" && g.hasDisplay) || gpus.find(g => g.role === "igpu") || displayGpu;
        } else {
            renderGpu = displayGpu || gpus.find(g => g.role === "igpu") || gpus[0];
        }
    }

    let result = {
        cpu: cpu || "Unknown CPU",
        gpus: gpus,
        isDual: isDual,
        isHybrid: isHybrid,
        userPref: userPref,
        displayGpu: displayGpu,
        renderGpu: renderGpu,
        summary: _formatGpuList(gpus)
    };
    probeGpus._cache = result;
    return result;
}

function getHardwareInfo() {
    if (_hwCache) return _hwCache;
    let hw = probeGpus();
    _hwCache = hw.cpu + " + " + hw.summary;
    return _hwCache;
}
