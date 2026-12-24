
function pointInRect(x, y, rx, ry, rw, rh) { return x >= rx && x <= rx + rw && y >= ry && y <= ry + rh; }

function formatTime(seconds) {
    if (isNaN(seconds) || seconds < 0) return "00:00";
    let m = Math.floor(seconds / 60);
    let s = Math.floor(seconds % 60);
    return (m < 10 ? "0" + m : m) + ":" + (s < 10 ? "0" + s : s);
}

function parseUpnpTime(s) {
    let m = /^(\d+):(\d{2}):(\d{2})(?:\.(\d+))?$/.exec(String(s || "").trim());
    if (!m) return null;
    let ms = m[4] ? parseFloat("0." + m[4]) : 0;
    return (+m[1]) * 3600 + (+m[2]) * 60 + (+m[3]) + ms;
}

function wordLeftBoundary(text, pos) {
    if (pos <= 0) return 0;
    let i = pos;
    while (i > 0 && /\s/.test(text[i - 1])) i--;
    while (i > 0 && !/\s/.test(text[i - 1])) i--;
    return i;
}
function wordRightBoundary(text, pos) {
    if (pos >= text.length) return text.length;
    let i = pos;
    while (i < text.length && /\s/.test(text[i])) i++;
    while (i < text.length && !/\s/.test(text[i])) i++;
    return i;
}

function tokenizeCommand(str) {
    let tokens = [];
    let re = /"([^"]*)"|'([^']*)'|(\S+)/g;
    let m;
    while ((m = re.exec(str)) !== null) {
        tokens.push(m[1] !== undefined ? m[1] : (m[2] !== undefined ? m[2] : m[3]));
    }
    return tokens;
}
