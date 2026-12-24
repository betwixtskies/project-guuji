
function drawRoundedToggle(gr, x, y, w, h, on, c) {
    let r = Math.floor(h / 2);
    roundBox(gr, x, y, w, h, r, on ? withAlpha(c.accent, 220) : withAlpha(c.border, 160), on ? c.accent : c.border);
    let d = Math.max(8, h - 6);
    let kx = on ? (x + w - d - 3) : (x + 3);
    let ky = y + Math.round((h - d) / 2);
    try { gr.SetSmoothingMode(4); } catch (e) { ErrLog.note("drawRoundedToggle:28134", e); }
    gr.FillEllipse(kx, ky, d, d, on ? c.bg : c.textSub);
    try { gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("drawRoundedToggle:28136", e); }
}

function drawRoundedSlider(gr, x, y, w, h, frac, active, c) {
    frac = clamp01(frac);
    let cy = y + Math.round(h / 2);
    roundBox(gr, x, cy - 3, w, 6, 3, withAlpha(c.border, 190), 0);
    let fw = Math.round(w * frac);
    if (fw > 4) roundBox(gr, x, cy - 3, fw, 6, 3, active ? c.accent : withAlpha(c.textSub, 140), 0);
    let tx = x + fw, d = 14;
    try { gr.SetSmoothingMode(4); } catch (e) { ErrLog.note("drawRoundedSlider:28146", e); }
    gr.FillEllipse(tx - 7, cy - 7, d, d, active ? c.accent : c.textSub);
    gr.DrawEllipse(tx - 7, cy - 7, d, d, 1.5, c.bg);
    try { gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("drawRoundedSlider:28149", e); }
}
