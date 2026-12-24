
function sbSel(sb) {
    if (sb.anchor === null || sb.anchor === undefined) return null;
    let a = Math.max(0, Math.min(sb.text.length, sb.anchor)), c = Math.max(0, Math.min(sb.text.length, sb.cursorPos));
    if (a === c) return null;
    return a < c ? { s: a, e: c } : { s: c, e: a };
}
function sbDelSel(sb) {
    let r = sbSel(sb);
    sb.anchor = null;
    if (!r) return false;
    sb.text = sb.text.slice(0, r.s) + sb.text.slice(r.e);
    sb.cursorPos = r.s;
    return true;
}
