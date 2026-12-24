
const ANSI_RGB = [null,
    [90,90,100],[225,70,80],[110,200,110],[235,185,75],[100,150,240],[220,110,200],[90,200,210],[220,210,220],
    [130,130,145],[255,110,120],[150,235,150],[255,215,110],[140,185,255],[255,150,230],[130,235,245],[255,255,255]];
const ANSI_PAL = ANSI_RGB.map(c => c ? RGB(c[0], c[1], c[2]) : null);

const _ansiStyles = [null];
const _ansiStyleMap = {};

function ansi256(n) {
    if (isNaN(n) || n < 0 || n > 255) return 0;
    if (n < 16) return n + 1;
    if (n >= 232) { let v = 8 + (n - 232) * 10; return RGB(v, v, v); }
    n -= 16;
    let lv = x => x ? 55 + x * 40 : 0;
    return RGB(lv(Math.floor(n / 36)), lv(Math.floor(n / 6) % 6), lv(n % 6));
}
function ansiSgr(st, params) {
    if (!params.length) params = [0];
    for (let i = 0; i < params.length; i++) {
        let p = params[i]; if (isNaN(p)) p = 0;
        if (p === 0) { st.fg = 0; st.bg = 0; st.bold = false; st.reverse = false; }
        else if (p === 1) st.bold = true;
        else if (p === 22) st.bold = false;
        else if (p === 7) st.reverse = true;
        else if (p === 27) st.reverse = false;
        else if (p >= 30 && p <= 37) st.fg = p - 29;
        else if (p >= 90 && p <= 97) st.fg = p - 81;
        else if (p === 39) st.fg = 0;
        else if (p >= 40 && p <= 47) st.bg = p - 39;
        else if (p >= 100 && p <= 107) st.bg = p - 91;
        else if (p === 49) st.bg = 0;
        else if (p === 38 || p === 48) {
            let k = p === 38 ? "fg" : "bg";
            if (params[i + 1] === 5) { st[k] = ansi256(params[i + 2]); i += 2; }
            else if (params[i + 1] === 2) { st[k] = RGB((params[i + 2] | 0) & 255, (params[i + 3] | 0) & 255, (params[i + 4] | 0) & 255); i += 4; }
        }
    }
}
function ansiAttr(st) {
    if (!st.fg && !st.bg && !st.bold && !st.reverse) return 0;
    let key = st.fg + "|" + st.bg + "|" + (st.bold ? 1 : 0) + "|" + (st.reverse ? 1 : 0);
    if (hasOwn(_ansiStyleMap, key)) return _ansiStyleMap[key];
    if (_ansiStyles.length >= 4095) return 0;
    let id = _ansiStyles.length;
    _ansiStyles.push({ fg: st.fg || 0, bg: st.bg || 0, bold: !!st.bold, reverse: !!st.reverse });
    _ansiStyleMap[key] = id;
    return id;
}
function ansiCode(c) {
    if (!c) return 0;
    let n = c.charCodeAt(0) - 0xE000;
    return n >= 0 && n < 4096 ? n : 0;
}
function ansiCell(ch, a) { return a ? String.fromCharCode(0xE000 + a) + ch : ch; }
function ansiCh(c) { if (c === undefined) return " "; return ansiCode(c) ? c.slice(1) : c; }
function ansiStyleColors(a) {
    let s = _ansiStyles[a];
    if (!s) return { color: COL_TERM_LOG, bg: null };
    let fg = s.fg, bg = s.bg;
    let color = fg === 0 ? COL_TERM_LOG : (fg >= 1 && fg <= 16 ? ANSI_PAL[(s.bold && fg <= 8) ? fg + 8 : fg] : fg);
    let back = bg === 0 ? null : (bg >= 1 && bg <= 16 ? ANSI_PAL[bg] : bg);
    if (s.reverse) { let old = color; color = back || COL_TERM_BG_RGB; back = old; }
    return { color: color, bg: back };
}
function parseAnsiRuns(s) {
    let st = { fg: 0, bg: 0, bold: false, reverse: false }, runs = [], out = "", last = 0, m, re = /\x1b\[([0-9;]*)([A-Za-z])/g;
    let push = seg => {
        seg = seg.replace(/\x1b/g, "");
        if (!seg) return;
        let a = ansiAttr(st), prev = runs[runs.length - 1];
        if (prev && prev.a === a) prev.text += seg; else runs.push({ a: a, text: seg, col: out.length });
        out += seg;
    };
    while ((m = re.exec(s)) !== null) {
        push(s.slice(last, m.index));
        if (m[2] === "m") ansiSgr(st, m[1] === "" ? [0] : m[1].split(";").map(x => parseInt(x, 10)));
        last = re.lastIndex;
    }
    push(s.slice(last));
    return { text: out, runs: runs.map(r => { let c = ansiStyleColors(r.a); return { text: r.text, col: r.col, color: c.color, bg: c.bg }; }) };
}
