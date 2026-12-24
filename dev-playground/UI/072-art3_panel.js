
function drawArtFill(gr, art, x, y, w, h) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    if (w <= 0 || h <= 0) return;
    let sw = art.Width, sh = art.Height;
    let cw = sw, ch = sh, sx = 0, sy = 0;
    let dstAspect = w / h, srcAspect = sw / sh;
    if (srcAspect > dstAspect) { cw = sh * dstAspect; sx = (sw - cw) / 2; }
    else { ch = sw / dstAspect; sy = (sh - ch) / 2; }
    gr.DrawImage(art, x, y, w, h, sx, sy, cw, ch, 0, 255);
}

const ART3_MODES = ["fill", "fit", "stretch", "center"];
const Art3 = {
    mode: "fill", opacity: 1,
    load() { try { let s = JSON.parse(window.GetProperty("Art3.Cfg", "{}")); if (ART3_MODES.indexOf(s.mode) >= 0) this.mode = s.mode; this.opacity = ART1_clampNum(s.opacity, 0, 1, 1); } catch (e) { ErrLog.note("Art3.load:5580", e); } },
    save() { try { window.SetProperty("Art3.Cfg", JSON.stringify({ mode: this.mode, opacity: this.opacity })); } catch (e) { ErrLog.note("Art3.save:5581", e); } }
};
function setDefaultArt(path) {
    path = String(path || "").replace(/^"|"$/g, "");
    if (ART1_EXTS.indexOf(art1Ext(path)) < 0) return "Only png/jpg/jpeg/bmp/gif.";
    try { if (!art1Fso().FileExists(path)) return "File not found: " + path; } catch (e) { ErrLog.note("setDefaultArt:5586", e); return e.message; }
    let img = null;
    try { img = R.Image(path); } catch (e) { ErrLog.note("setDefaultArt:5588", e); }
    if (!img || !(img.Width > 0)) return "Could not load the image.";
    let oldDef = AppState.defaultArt;
    AppState.defaultArt = img; AppState.defaultArtPath = path;
    if (oldDef && oldDef !== img) { try { oldDef.Dispose(); } catch (e) { ErrLog.note("setDefaultArt:5592", e); } }
    window.SetProperty("Art3.Path", path);
    return "";
}
function drawNoArtPlaceholder(gr, x, y, w, h, c, font) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    let img = AppState.defaultArt;
    if (img) {
        let iw = img.Width, ih = img.Height, alpha = Math.round(255 * Art3.opacity), m = Art3.mode, k, dw, dh;
        if (m === "stretch") gr.DrawImage(img, x, y, w, h, 0, 0, iw, ih, 0, alpha);
        else if (m === "center") drawImageClip(gr, img, x + Math.round((w - iw) / 2), y + Math.round((h - ih) / 2), iw, ih, x, y, w, h, alpha);
        else {
            k = m === "fit" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
            dw = Math.max(1, Math.round(iw * k)); dh = Math.max(1, Math.round(ih * k));
            drawImageClip(gr, img, x + Math.round((w - dw) / 2), y + Math.round((h - dh) / 2), dw, dh, x, y, w, h, alpha);
        }
        return;
    }
    gr.DrawString("\u266A", font || FONTS.NoteLarge, c.textSub, x, y, w, h, DT_CC);
}

function drawArtCell(gr, handle, x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    let art = requestArt(handle);
    if (art) {
        drawArtFill(gr, art, x, y, w, h);
    } else {
        gr.FillSolidRect(x + 1, y + 1, w - 2, h - 2, c.panelBg);
        drawNoArtPlaceholder(gr, x + 1, y + 1, w - 2, h - 2, c, Math.min(w, h) < 100 ? FONTS.NoteSmall : FONTS.NoteLarge);
    }
    gr.DrawRect(x, y, w, h, bdw(1), bdr());
}

function drawArtistMosaic(gr, handles, x, y, s, c) {
    let n = handles.length;
    let half = Math.floor(s / 2);
    if (n <= 1) {
        drawArtCell(gr, handles[0], x, y, s, s, c);
    } else if (n === 2) {
        drawArtCell(gr, handles[0], x, y, half, s, c);
        drawArtCell(gr, handles[1], x + half, y, s - half, s, c);
    } else if (n === 3) {
        drawArtCell(gr, handles[0], x, y, half, s, c);
        drawArtCell(gr, handles[1], x + half, y, s - half, half, c);
        drawArtCell(gr, handles[2], x + half, y + half, s - half, s - half, c);
    } else {
        drawArtCell(gr, handles[0], x, y, half, half, c);
        drawArtCell(gr, handles[1], x + half, y, s - half, half, c);
        drawArtCell(gr, handles[2], x, y + half, half, s - half, c);
        drawArtCell(gr, handles[3], x + half, y + half, s - half, s - half, c);
    }
    gr.DrawRect(x, y, s, s, bdw(2), bdr());
}
