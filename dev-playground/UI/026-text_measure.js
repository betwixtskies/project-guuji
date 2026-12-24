
// calculator: box height = max(old default, real font height + padding), so text always fits and stays centred (reminder) (reminder 2) (update go back to calc) (ok damn i fixed it)
function fitH(key, base, pad) {
    let h = 0;
    try { h = FONTS[key].Height; } catch (e) { ErrLog.note("fitH:1840", e); }
    return Math.max(base, Math.round(h + pad));
}
// will probably make more auto calculator before i die (and they're like, the EASIEST to do compared to all these TwT)

function sortKey(s) {
    s = String(s || "").toLowerCase();
    try { s = s.normalize("NFKD").replace(/[\u0300-\u036f]/g, ""); } catch (e) { ErrLog.note("sortKey:1847", e); }
    return s;
}

function drawStringClipped(gr, text, font, color, x, y, w, h, top, bottom) {
    let y0 = Math.max(y, top), y1 = Math.min(y + h, bottom);
    if (y1 - y0 < 2) return;
    if (y0 === y && y1 === y + h) { gr.DrawString(text, font, color, x, y, w, h, DT_CC); return; }
    gr.DrawString(text, font, color, x, y0, w, y1 - y0, y0 > y ? 0x12000000 : 0x10000000);
}

function textHeight(gr, font) {
    try { let h = gr.CalcTextHeight("Ag", font); if (h > 0) return h; } catch (e) { ErrLog.note("textHeight:1859", e); }
    return (font && font.Height) ? font.Height : 16;
}
