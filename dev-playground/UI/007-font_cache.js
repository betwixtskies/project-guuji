
const _fontCache = {};
function fontFor(k) {
    let s = FONT_SPEC[k], term = k === "Terminal";
    let name = term ? TermStyle.faceName() : s[0];
    let size = Math.max(6, Math.min(96, Math.round(s[1] * TextScale.get(s[3]) * (term ? TermStyle.fit * TermZoom.cur() : 1)))); //
    let ck = k + "|" + name + "|" + size;
    if (!_fontCache[ck]) _fontCache[ck] = R.Font(name, size, s[2]);
    return _fontCache[ck];
}
function clearFontCache() {
    try { let lf = mainApp.left._lyF; if (lf) { Object.keys(lf).forEach(k => { try { lf[k].Dispose(); } catch (e) { ErrLog.note("clearFontCache:373", e); } }); mainApp.left._lyF = {}; } } catch (e) { ErrLog.note("clearFontCache:373", e); }
    Object.keys(_fontCache).forEach(k => {
        try { if (_fontCache[k] && typeof _fontCache[k].Dispose === "function") _fontCache[k].Dispose(); } catch (e) { ErrLog.note("clearFontCache:375", e); }
        delete _fontCache[k];
    });
}
