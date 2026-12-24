
// balls
// UNIX-style argument parsing + small helpers (not fixing quirks until i'm finally close to dying)
function unixArgs(tokens, valueOpts) {
    let r = { flags: {}, opts: {}, multi: {}, rest: [] }, end = false;
    valueOpts = valueOpts || [];
    for (let i = 0; i < tokens.length; i++) {
        let t = tokens[i];
        if (end || t === "-" || t.charAt(0) !== "-") { r.rest.push(t); continue; }
        if (t === "--") { end = true; continue; }
        if (t.indexOf("--") === 0) {
            let eq = t.indexOf("="), name = (eq > 0 ? t.slice(2, eq) : t.slice(2)).toLowerCase();
            if (eq > 0) { let v = t.slice(eq + 1); r.opts[name] = v; (r.multi[name] = r.multi[name] || []).push(v); }
            else if (valueOpts.indexOf(name) >= 0 && i + 1 < tokens.length) { let v = tokens[++i]; r.opts[name] = v; (r.multi[name] = r.multi[name] || []).push(v); } // FIXED FIXED FINAL 2
            else r.flags[name] = true;
            continue;
        }
        for (let j = 1; j < t.length; j++) {
            let ch = t.charAt(j);
            if (valueOpts.indexOf(ch) >= 0) {
                let v = t.slice(j + 1);
                if (!v && i + 1 < tokens.length) v = tokens[++i];
                r.opts[ch] = v;
                (r.multi[ch] = r.multi[ch] || []).push(v);
                break;
            }
            r.flags[ch] = true;
        }
    }
    return r;
}
function parseSeconds(s) {
    s = String(s || "").trim().toLowerCase();
    let m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(s);
    if (m) return m[3] !== undefined ? (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) : (+m[1]) * 60 + (+m[2]);
    m = /^(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m)?(?:(\d+(?:\.\d+)?)s?)?$/.exec(s);
    if (!m || (m[1] === undefined && m[2] === undefined && m[3] === undefined)) return null;
    return parseFloat(m[1] || 0) * 3600 + parseFloat(m[2] || 0) * 60 + parseFloat(m[3] || 0);
}
function volToPct(db) { return db <= -99.99 ? 0 : Math.round(100 * Math.pow(10, db / 50)); }
function pctToVol(p) { p = Number(p); if (!(p > 0)) return -100; if (p >= 100) return 0; return Math.max(-99.9, 50 * Math.log(p / 100) / Math.LN10); }
function utf8Len(s) { try { return unescape(encodeURIComponent(s)).length; } catch (e) { ErrLog.note("utf8Len:11722", e); return String(s).length; } }
function stripAnsi(s) {
    return String(s)
        .replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, "")
        .replace(/\x1b\[[0-9;?]*[A-Za-z]/g, "")
        .replace(/\x1b[()*+#][0-9A-Za-z]/g, "");
}
function humanSize(b, human) {
    if (!human) return String(Math.round(b / 1024));
    let u = ["B", "K", "M", "G", "T"], i = 0;
    while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
    return (i === 0 ? String(Math.round(b)) : b.toFixed(b >= 10 ? 0 : 1)) + u[i];
}
