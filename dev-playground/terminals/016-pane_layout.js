
const PANE_GAP = 6, PANE_MIN_RATIO = 0.15, PANE_MAX_RATIO = 0.85, PANE_EDGE = 10;
function paneLeaves(node, out) {
    if (!node) return out;
    if (node.sid !== undefined) { out.push(node.sid); return out; }
    paneLeaves(node.a, out);
    paneLeaves(node.b, out);
    return out;
}
function paneRects(node, r, out) {
    if (node.sid !== undefined) { out.push({ sid: node.sid, x: r.x, y: r.y, w: r.w, h: r.h }); return out; }
    if (node.dir === "v") {
        let aw = Math.round((r.w - PANE_GAP) * node.ratio);
        paneRects(node.a, { x: r.x, y: r.y, w: aw, h: r.h }, out);
        paneRects(node.b, { x: r.x + aw + PANE_GAP, y: r.y, w: r.w - aw - PANE_GAP, h: r.h }, out);
    } else {
        let ah = Math.round((r.h - PANE_GAP) * node.ratio);
        paneRects(node.a, { x: r.x, y: r.y, w: r.w, h: ah }, out);
        paneRects(node.b, { x: r.x, y: r.y + ah + PANE_GAP, w: r.w, h: r.h - ah - PANE_GAP }, out);
    }
    return out;
}
function paneReplaceLeaf(node, sid, repl) {
    if (node.sid !== undefined) return node.sid === sid ? repl : node;
    return { dir: node.dir, ratio: node.ratio, a: paneReplaceLeaf(node.a, sid, repl), b: paneReplaceLeaf(node.b, sid, repl) };
}
function paneRemoveLeaf(node, sid) {
    if (node.sid !== undefined) return node.sid === sid ? null : node;
    let a = paneRemoveLeaf(node.a, sid), b = paneRemoveLeaf(node.b, sid);
    if (!a) return b;
    if (!b) return a;
    return { dir: node.dir, ratio: node.ratio, a: a, b: b };
}
function paneTrail(node, sid, trail) {
    if (node.sid !== undefined) return node.sid === sid ? trail : null;
    return paneTrail(node.a, sid, trail.concat([{ node: node, side: "a" }])) || paneTrail(node.b, sid, trail.concat([{ node: node, side: "b" }]));
}
function termFixedFont() {
    let s = FONT_SPEC.Terminal, name = TermStyle.faceName();
    let size = Math.max(6, Math.min(96, Math.round(s[1] * TextScale.get(s[3]))));
    let ck = "TerminalFixed|" + name + "|" + size;
    if (!_fontCache[ck]) _fontCache[ck] = R.Font(name, size, s[2]);
    return _fontCache[ck];
}
function termFontScaled(scale) {
    if (!(scale < 1)) return FONTS.Terminal;
    let s = FONT_SPEC.Terminal, name = TermStyle.faceName();
    let size = Math.max(6, Math.min(96, Math.round(s[1] * TextScale.get(s[3]) * TermStyle.fit * TermZoom.cur() * scale)));
    let ck = "Terminal|" + name + "|" + size;
    if (!_fontCache[ck]) _fontCache[ck] = R.Font(name, size, s[2]);
    return _fontCache[ck];
}
