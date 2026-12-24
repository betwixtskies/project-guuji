
const R = (function () {
    let probed = null;
    function d2dOn() { try { return typeof d2d !== "undefined" && RenderMode.active === "d2d"; } catch (e) { ErrLog.note("d2dOn:42", e); return false; } }
    return {
        get isD2D() { return d2dOn(); },
        Font: function (n, sz, st) { return d2dOn() ? d2d.Font(n, sz, st | 0) : gdi.Font(n, sz, st | 0); },
        Image: function (p) { return d2dOn() ? d2d.Image(p) : gdi.Image(p); },
        CreateImage: function (w, h) { return d2dOn() ? d2d.CreateImage(w, h) : gdi.CreateImage(w, h); },
        adopt: function (bmp) {
            if (!bmp || !d2dOn() || probed === false) return bmp;
            if (probed === null) {
                try {
                    let t = d2d.CreateImage(2, 2), g = t.GetGraphics();
                    g.DrawImage(bmp, 0, 0, 2, 2, 0, 0, bmp.Width, bmp.Height, 0, 255);
                    t.ReleaseGraphics(g); try { t.Dispose(); } catch (e) { ErrLog.note("adopt:54", e); }
                    probed = false; return bmp;
                } catch (e) { ErrLog.note("adopt:56", e); probed = true; }
            }
            let p = fb.ProfilePath + "art_conv_" + Date.now() + ".png", out = null;
            try { bmp.SaveAs(p, "image/png"); out = d2d.Image(p); } catch (e) { ErrLog.note("adopt:59", e); out = null; }
            try { new ActiveXObject("Scripting.FileSystemObject").DeleteFile(p); } catch (e) { ErrLog.note("adopt:60", e); }
            if (out) { try { bmp.Dispose(); } catch (e) { ErrLog.note("adopt:61", e); } return out; }
            return bmp;
        }
    };
})();
