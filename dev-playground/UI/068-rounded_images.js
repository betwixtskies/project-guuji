function drawRoundedImage(gr, img, x, y, w, h, r, alpha, sx, sy) {
    if (!img || w <= 0 || h <= 0) return;
    alpha = alpha === undefined ? 255 : alpha;
    sx = sx === undefined ? 0 : sx;
    sy = sy === undefined ? 0 : sy;
    r = Math.max(0, Math.min(r, Math.floor(Math.min(w, h) / 2)));
    let clipDraw = (dx, dy, dw, dh) => {
        if (dw <= 0 || dh <= 0) return;
        let cx1 = Math.max(0, sx + dx), cy1 = Math.max(0, sy + dy);
        let cx2 = Math.min(img.Width, sx + dx + dw), cy2 = Math.min(img.Height, sy + dy + dh);
        let cw = cx2 - cx1, ch = cy2 - cy1;
        if (cw <= 0 || ch <= 0) return;
        gr.DrawImage(img, x + (cx1 - sx), y + (cy1 - sy), cw, ch, cx1, cy1, cw, ch, 0, alpha);
    };
    if (r <= 1) { clipDraw(0, 0, w, h); return; }
    clipDraw(0, r, w, h - 2 * r);
    for (let dy = 0; dy < r; dy++) {
        let yy = r - dy - 0.5;
        let dx = Math.ceil(r - Math.sqrt(Math.max(0, r * r - yy * yy)));
        let sw = w - 2 * dx;
        if (sw > 0) {
            clipDraw(dx, dy, sw, 1);
            clipDraw(dx, h - 1 - dy, sw, 1);
        }
    }
}
