
let _outUpnpCache = null;
function hasOutUpnp() {
    if (_outUpnpCache !== null) return _outUpnpCache;
    try {
        let comps = scanComponents();
        _outUpnpCache = !!(comps && comps.some(c => String(c.name).toLowerCase() === "foo_out_upnp"));
    } catch (e) { ErrLog.note("hasOutUpnp:11845", e); _outUpnpCache = false; }
    return _outUpnpCache;
}

const SPECTRUM_PATHS = ["View/Visualizations/Spectrum", "View/Visualisations/Spectrum", "View/Spectrum",
    "Playback/Visualizations/Spectrum", "View/Musical Spectrum", "View/Visualizations/Spectrogram"];

function entryText(entry) {
    if (entry && typeof entry === "object") {
        if (entry.prompt) return (entry.cont ? "" : (entry.ps || "")) + entry.text;
        return String(entry.text);
    }
    return String(entry);
}
function isContRow(e) { return !!(e && typeof e === "object" && e.cont); }
function logLines(logs) {
    let out = [];
    logs.forEach(e => {
        let t = (e && e.priv) ? "[private line omitted]" : entryText(e);
        if (isContRow(e) && out.length) out[out.length - 1] += t; else out.push(t);
    });
    return out;
}

// ifconfig
const LOCAL_IP = "127.0.0.1";
const IFC_PS = [
    "$ErrorActionPreference='SilentlyContinue'",
    "$dst=$args[0]; $list=@()",
    "foreach($a in Get-NetAdapter){",
    "  $i=$a.ifIndex",
    "  $ip=@(Get-NetIPAddress -InterfaceIndex $i)",
    "  $f=Get-NetIPInterface -InterfaceIndex $i -AddressFamily IPv4 | Select-Object -First 1",
    "  $s=Get-NetAdapterStatistics -Name $a.Name",
    "  $gw=@(Get-NetRoute -InterfaceIndex $i -DestinationPrefix '0.0.0.0/0' | ForEach-Object { $_.NextHop })",
    "  $dns=@(Get-DnsClientServerAddress -InterfaceIndex $i -AddressFamily IPv4 | ForEach-Object { $_.ServerAddresses })",
    "  $list+=[pscustomobject]@{",
    "    name=$a.Name; desc=$a.InterfaceDescription; up=($a.Status -eq 'Up'); mac=$a.MacAddress;",
    "    media=[string]$a.PhysicalMediaType; speed=[string]$a.LinkSpeed; mtu=$f.NlMtu; dhcp=[string]$f.Dhcp;",
    "    v4=@($ip | Where-Object { $_.AddressFamily -eq 'IPv4' } | ForEach-Object { @{ a=$_.IPAddress; p=$_.PrefixLength } });",
    "    v6=@($ip | Where-Object { $_.AddressFamily -eq 'IPv6' } | ForEach-Object { @{ a=($_.IPAddress -replace '%.*$',''); p=$_.PrefixLength } });",
    "    gw=$gw; dns=$dns; rxb=$s.ReceivedBytes; txb=$s.SentBytes;",
    "    rxp=($s.ReceivedUnicastPackets+$s.ReceivedMulticastPackets+$s.ReceivedBroadcastPackets);",
    "    txp=($s.SentUnicastPackets+$s.SentMulticastPackets+$s.SentBroadcastPackets);",
    "    rxe=$s.ReceivedPacketErrors; txe=$s.OutboundPacketErrors; rxd=$s.ReceivedDiscardedPackets; txd=$s.OutboundDiscardedPackets",
    "  }",
    "}",
    "$json=ConvertTo-Json -InputObject @($list) -Depth 5 -Compress",
    "[IO.File]::WriteAllText(($dst+'.tmp'),$json,(New-Object Text.UTF8Encoding($false)))",
    "Move-Item -Force ($dst+'.tmp') $dst"
].join("\r\n");

const IFC_LO = { id: "lo", name: "Loopback", desc: "Software Loopback", loop: true, up: true, mtu: 65536,
    v4: [{ a: LOCAL_IP, p: 8 }], v6: [{ a: "::1", p: 128 }], gw: [], dns: [], rxb: 0, txb: 0, rxp: 0, txp: 0, rxe: 0, txe: 0, rxd: 0, txd: 0 };

const Ifc = {
    fetch(cb) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Ifc.fetch:11903", e); cb("file / shell access is unavailable here."); return; }
        if (typeof setInterval !== "function") { cb("timers are not available in this panel."); return; }
        let dir = stripSlash(F2kEnv.get("TMPDIR")), ps = dir + "\\ifconfig.ps1", dst = dir + "\\ifconfig-" + Date.now() + ".json";
        try {
            fsoMkdirP(fso, dir);
            runPsInline(IFC_PS, [dst]);
        } catch (e) { ErrLog.note("Ifc.fetch:11909", e); cb(e.message); return; }
        let t0 = Date.now(), timer = setInterval(() => {
            let done = false, err = "", list = null;
            try {
                if (fso.FileExists(dst)) {
                    done = true;
                    let raw = readTextUtf8(dst);
                    try { fso.DeleteFile(dst, true); } catch (e) { ErrLog.note("Ifc.timer:11916", e); }
                    let o = JSON.parse(raw); list = (Array.isArray(o) ? o : [o]).filter(Boolean);
                } else if (Date.now() - t0 > 20000) { done = true; err = "PowerShell did not answer within 20 s."; }
            } catch (e) { ErrLog.note("Ifc.timer:11919", e); done = true; err = "could not read adapter data: " + e.message; }
            if (done) { clearInterval(timer); cb(err, list); }
        }, 150);
    }
};

function ipToInt(s) { let p = String(s).split(".").map(Number); return ((p[0] << 24) | (p[1] << 16) | (p[2] << 8) | p[3]) >>> 0; }
function intToIp(n) { return [n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join("."); }
function prefixToMask(p) { return p <= 0 ? 0 : (0xFFFFFFFF << (32 - p)) >>> 0; }
function ifcBytes(b) {
    let u = ["B", "KiB", "MiB", "GiB", "TiB"], i = 0; b = Number(b) || 0;
    while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
    return b.toFixed(1) + " " + u[i];
}
function ifcNames(list) {
    let cnt = {};
    list.forEach(a => {
        let t = a.media + " " + a.name + " " + a.desc, k;
        if (/Virtual|Hyper-V|VMware|VirtualBox|TAP|vEthernet/i.test(t)) k = "veth";
        else if (/802.?11|wi-?fi|wireless|wlan/i.test(t)) k = "wlan";
        else if (/802.?3|ethernet/i.test(t)) k = "eth";
        else k = "net";
        cnt[k] = cnt[k] || 0; a.id = k + cnt[k]++;
        a.v4 = a.v4 || []; a.v6 = a.v6 || []; a.gw = a.gw || []; a.dns = a.dns || [];
    });
    return list;
}
function ifcBlock(a, verbose) {
    let L = [], loop = !!a.loop;
    let flags = loop ? "73<UP,LOOPBACK,RUNNING>" : (a.up ? "4163<UP,BROADCAST,RUNNING,MULTICAST>" : "4098<BROADCAST,MULTICAST>");
    L.push(a.id + ": flags=" + flags + "  mtu " + (a.mtu || 1500));
    a.v4.forEach(x => {
        let m = prefixToMask(x.p), s = "        inet " + x.a + "  netmask " + intToIp(m);
        if (!loop && x.p < 31) s += "  broadcast " + intToIp((ipToInt(x.a) | ~m) >>> 0);
        L.push(s);
    });
    a.v6.forEach(x => {
        let scope = x.a === "::1" ? "0x10<host>" : (/^fe80/i.test(x.a) ? "0x20<link>" : "0x0<global>");
        L.push("        inet6 " + x.a + "  prefixlen " + x.p + "  scopeid " + scope);
    });
    if (loop) L.push("        loop  txqueuelen 1000  (Local Loopback)");
    else if (a.mac) L.push("        ether " + String(a.mac).toLowerCase().replace(/-/g, ":") + "  txqueuelen 1000  (Ethernet)");
    if (verbose && !loop) {
        L.push("        (" + a.name + " - " + a.desc + (a.speed ? ", " + a.speed : "") + (a.dhcp ? ", DHCP " + a.dhcp : "") + ")");
        if (a.gw.length || a.dns.length) L.push("        gateway " + (a.gw.join(", ") || "-") + "  dns " + (a.dns.join(", ") || "-"));
    }
    L.push("        RX packets " + (a.rxp || 0) + "  bytes " + (a.rxb || 0) + " (" + ifcBytes(a.rxb) + ")",
           "        RX errors " + (a.rxe || 0) + "  dropped " + (a.rxd || 0) + "  overruns 0  frame 0",
           "        TX packets " + (a.txp || 0) + "  bytes " + (a.txb || 0) + " (" + ifcBytes(a.txb) + ")",
           "        TX errors " + (a.txe || 0) + "  dropped " + (a.txd || 0) + " overruns 0  carrier 0  collisions 0", "");
    return L;
}
function ifcShort(list) {
    let L = ["Iface".padEnd(9) + "MTU".padStart(6) + "RX-OK".padStart(10) + "RX-ERR".padStart(7) + "RX-DRP".padStart(7) + "RX-OVR".padStart(7) +
             "TX-OK".padStart(10) + "TX-ERR".padStart(7) + "TX-DRP".padStart(7) + "TX-OVR".padStart(7) + " Flg"];
    list.forEach(a => L.push(a.id.padEnd(9) + String(a.mtu || 1500).padStart(6) + String(a.rxp || 0).padStart(10) + String(a.rxe || 0).padStart(7) +
        String(a.rxd || 0).padStart(7) + "0".padStart(7) + String(a.txp || 0).padStart(10) + String(a.txe || 0).padStart(7) +
        String(a.txd || 0).padStart(7) + "0".padStart(7) + " " + (a.loop ? "LRU" : (a.up ? "BMRU" : "BM"))));
    return L;
}
