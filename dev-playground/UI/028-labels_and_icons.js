
function drawLabel(gr, text, font, color, x, y, w, h, o) {
    o = o || {};
    text = String(text === undefined || text === null ? "" : text);
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (text === "" || w <= 4 || h <= 2) return false;
    let centre = !!o.centre;
    let alpha = o.alpha === undefined ? 255 : o.alpha;
    let yOff = o.yOff || 0;
    let animOk = !!o.animate && TxtAnim.active();
    let tw = animOk ? cachedTextWidth(gr, text, font) : 0;
    if (animOk && tw > w && Math.ceil(tw) + MARQUEE_GAP + Math.ceil(w) + 8 <= 8192) {
        let img = Marquee.get(o.key || "lbl", text, font, color, tw, w, h);
        if (img) {
            if (!o.noBg) gr.FillSolidRect(x - 2, y + yOff + 2, w + 4, h - 4, withAlpha(AppState.colors.accent, 30));
            gr.DrawImage(img, x, y + yOff, w, h, marqueeLoopOffset(Math.ceil(tw) + MARQUEE_GAP, o.t0 || 0), 0, w, h, 0, alpha);
            return true;
        }
    }
	let bgOn = BgArt.isActive();
	let flat = !!o.steady || alpha < 255 || (TxtAnim.active() && cachedTextWidth(gr, text, font) > w);
	TextQ.apply(gr, !flat);
	let drawCol = alpha >= 255 ? color : (bgOn ? withAlpha(color, alpha) : mixCol(AppState.colors.bg, color, alpha / 255));
    gr.DrawString(text, font, drawCol, x, y + yOff, w, h, (centre ? DT_CC : DT_VC) | 0x1000 | DT_ELL);
    return false;
}

function drawCentredBlock(gr, items, ax, ay, aw, ah) {
    let rows = [], total = 0;
    for (let n = 0; n < items.length; n++) {
        let it = items[n];
        if (!it.text) {
            let g = it.gap === undefined ? 8 : it.gap;
            rows.push({ gap: g });
            total += g;
            continue;
        }
        let lh = textHeight(gr, it.font) + 2;
        let lines = [String(it.text)];
        try {
            let wrap = gr.EstimateLineWrap(String(it.text), it.font, aw);
            if (wrap && wrap.length >= 2) {
                lines = [];
                for (let i = 0; i < wrap.length; i += 2) lines.push(String(wrap[i]).replace(/\s+$/, ""));
            }
        } catch (e) { ErrLog.note("drawCentredBlock:1985", e); }
        for (let i = 0; i < lines.length; i++) {
            rows.push({ text: lines[i], font: it.font, color: it.color, h: lh });
            total += lh;
        }
    }
    let y = ay + Math.max(0, Math.round((ah - total) / 2));
    for (let i = 0; i < rows.length; i++) {
        let r = rows[i];
        if (r.gap) { y += r.gap; continue; }
        if (y + r.h > ay + ah + 1) break;
        gr.GdiDrawText(r.text, r.font, r.color, ax, y, aw, r.h, DT_CENTRE_ELLIPSIS);
        y += r.h;
    }
}

function drawLockIcon(gr, x, y, s, closed, col) {
    x = Math.round(x); y = Math.round(y);
    let bodyTop = y + Math.round(s * 0.45);
    gr.FillSolidRect(x, bodyTop, s, y + s - bodyTop, col);
    let x1 = x + Math.round(s * 0.22), x2 = x + s - Math.round(s * 0.22);
    gr.DrawLine(x1, bodyTop, x1, y + 2, 1, col);
    gr.DrawLine(x1, y + 1, x2, y + 1, 1, col);
    if (closed) gr.DrawLine(x2, y + 2, x2, bodyTop, 1, col);
    else gr.DrawLine(x2, y + 2, x2, y + Math.round(s * 0.22), 1, col);
}
