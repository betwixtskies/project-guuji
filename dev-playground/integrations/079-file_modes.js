
const EXEC_EXTS = ["exe", "bat", "cmd", "com", "ps1", "sh", "msi"];
function modeBitsOf(name, dir, attr) {
    let ro = !!(attr & 1), x = dir || EXEC_EXTS.indexOf(art1Ext(name)) >= 0;
    let rwx = 4 | (ro ? 0 : 2) | (x ? 1 : 0);
    return (rwx << 6) | (rwx << 3) | rwx;
}
function modeRwx(m) { let s = ""; for (let i = 8; i >= 0; i--) s += ((m >> i) & 1) ? "rwxrwxrwx".charAt(8 - i) : "-"; return s; }
function modeString(name, dir, attr) { return (dir ? "d" : "-") + modeRwx(modeBitsOf(name, dir, attr)); }
function modeOct(m) { let o = m.toString(8); while (o.length < 4) o = "0" + o; return o; }
function chmodApply(spec, cur, isDir) {
    spec = String(spec);
    if (/^[0-7]{3,4}$/.test(spec)) return parseInt(spec.slice(-3), 8);
    let mode = cur, shifts = { u: 6, g: 3, o: 0 }, clauses = spec.split(",");
    for (let ci = 0; ci < clauses.length; ci++) {
        let mm = /^([ugoa]*)((?:[-+=][rwxXstugo]*)+)$/.exec(clauses[ci]);
        if (!mm) return null;
        let who = (mm[1] || "a").replace(/a/g, "ugo").split("");
        let ops = mm[2].match(/[-+=][rwxXstugo]*/g);
        for (let oi = 0; oi < ops.length; oi++) {
            let sign = ops[oi].charAt(0), perms = ops[oi].slice(1), p = 0;
            for (let k = 0; k < perms.length; k++) {
                let ch = perms.charAt(k);
                if (ch === "r") p |= 4; else if (ch === "w") p |= 2; else if (ch === "x") p |= 1;
                else if (ch === "X") { if (isDir || (mode & 73)) p |= 1; }
                else if (shifts[ch] !== undefined) p |= (mode >> shifts[ch]) & 7;
            }
            who.forEach(w => {
                let sh = shifts[w];
                if (sign === "+") mode |= p << sh;
                else if (sign === "-") mode &= ~(p << sh);
                else mode = (mode & ~(7 << sh)) | (p << sh);
            });
        }
    }
    return mode & 511;
}
