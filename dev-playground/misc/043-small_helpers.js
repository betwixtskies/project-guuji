function pathVarSafe(p) { return !/[\x00-\x1f"%]/.test(String(p)); }

function fmtDate(d) {
    try {
        let t = (d instanceof Date) ? d : new Date(d);
        if (isNaN(t.getTime())) return String(d);
        let p = n => (n < 10 ? "0" : "") + n;
        return t.getFullYear() + "-" + p(t.getMonth() + 1) + "-" + p(t.getDate()) + " " + p(t.getHours()) + ":" + p(t.getMinutes());
    } catch (e) { ErrLog.note("fmtDate:3309", e); return String(d); }
}
function cmdSafe(s) { return !/[&|<>^%"\r\n]/.test(String(s)); }
function csprngBytesAsync(n, cb) {
    if (typeof crypto !== "undefined" && crypto && typeof crypto.getRandomValues === "function") {
        let a = new Uint8Array(n); crypto.getRandomValues(a); cb(Array.from(a)); return;
    }
    let ps = "$b=New-Object byte[] " + n + ";[System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b);$b -join ','";
    runCmdCaptureAsync("powershell.exe -NoProfile -WindowStyle Hidden -EncodedCommand " + psEncode(ps), (t) => {
        let nums = String(t || "").trim().split(",").map(x => parseInt(x, 10)).filter(x => !isNaN(x) && x >= 0 && x <= 255);
        if (nums.length < n) { nums = []; for (let i = 0; i < n; i++) nums.push(Math.floor(Math.random() * 256)); }
        cb(nums);
    }, 10000);
}
function randPin(bytes) {
    let v = bytes && bytes.length >= 2 ? ((bytes[0] << 8) | bytes[1]) % 9000 : Math.floor(Math.random() * 9000);
    return String(1000 + v);
}
function randPass(n, bytes) {
    let c = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789", s = "", m = c.length;
    for (let i = 0; i < n; i++) s += c.charAt(bytes && i < bytes.length ? bytes[i] % m : Math.floor(Math.random() * m));
    return s;
}
