function pickLanIp(text) {
    let cands = [], hdr = "", ip = "", sawMask = false, hasGw = false;
    let flush = () => {
        if (ip && !/^127\./.test(ip) && !/^169\.254\./.test(ip)) {
            let virt = /vEthernet|WSL|Hyper-V|VMware|VirtualBox|Virtual|Loopback|Bluetooth|TAP|TUN|Npcap|Tailscale|ZeroTier|Hamachi/i.test(hdr);
            cands.push({ ip: ip, virt: virt, gw: hasGw });
        }
        ip = ""; sawMask = false; hasGw = false;
    };
    String(text || "").split(/\r?\n/).forEach(ln => {
        if (/^\S/.test(ln) && /:\s*$/.test(ln)) { flush(); hdr = ln; return; }
        let m4 = /IPv4[^\d]*(\d+\.\d+\.\d+\.\d+)/i.exec(ln);
        if (m4) { ip = m4[1]; return; }
        if (/:\s*(255|254|252|248|240|224|192|128)\.\d+\.\d+\.\d+\s*$/.test(ln)) { sawMask = true; return; }
        if (sawMask && /:\s*\d+\.\d+\.\d+\.\d+\s*$/.test(ln)) { hasGw = true; sawMask = false; }
        else if (sawMask && /:\s*$/.test(ln)) sawMask = false;
    });
    flush();
    let pick = arr => arr.filter(x => /^192\.168\./.test(x.ip))[0] || arr.filter(x => /^10\./.test(x.ip))[0] || arr.filter(x => /^172\.(1[6-9]|2\d|3[01])\./.test(x.ip))[0] || arr[0];
    let hit = pick(cands.filter(c => !c.virt && c.gw)) || pick(cands.filter(c => c.gw)) || pick(cands.filter(c => !c.virt)) || pick(cands);
    return hit ? hit.ip : "";
}
function psq(s) { return "'" + String(s).replace(/'/g, "''") + "'"; }
function runPsInline(script, args) {
    let cmd = "& {\n" + script + "\n}" + (args && args.length ? " " + args.map(psq).join(" ") : "");
    return getShell().Run("powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand " + psEncode(cmd), 0, false);
}

// The six helper scripts are installed by yemk-pkg (share\pkg\yemk-ps-helpers\), not kept in this file.
const PS_HELPER_PKG = "yemk-ps-helpers";
function psHelperPath(file) {
    return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\pkg\\" + PS_HELPER_PKG + "\\" + file;
}
function runPsHelper(file, args) {
    let path = psHelperPath(file), there = false;
    try { there = art1Fso().FileExists(path); } catch (e) { ErrLog.note("runPsHelper:" + file, e); }
    if (!there) throw new Error(file + " is not installed. Type: yemk-pkg install " + PS_HELPER_PKG);
    let cmd = "& " + psq(path) + (args && args.length ? " " + args.map(psq).join(" ") : "");
    return getShell().Run("powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand " + psEncode(cmd), 0, false);
}

function psHelperMissing(file) {
    let there = false;
    try { there = art1Fso().FileExists(psHelperPath(file)); } catch (e) { ErrLog.note("psHelperMissing:" + file, e); }
    return there ? "" : file + " is not installed. Type: yemk-pkg install " + PS_HELPER_PKG;
}
