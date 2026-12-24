
const ART1_MODES = ["fit", "fill", "stretch", "center", "tile"];
const ART1_BLENDS = ["normal", "multiply", "screen", "overlay"];
const ART1_EXTS = ["png", "jpg", "jpeg", "bmp", "gif"];
const ART1_MAX_SIDE = 1600;
const ART1_GIF_SIDE = 480;
const ART1_GIF_BUDGET = 96 * MB;
const ART1_MIN_TILE = 24;

let _fso = null, _sh = null;
function art1Fso() { return _fso || (_fso = new ActiveXObject("Scripting.FileSystemObject")); }
function getShell() { return _sh || (_sh = new ActiveXObject("WScript.Shell")); }

function secureTempBase() { // a bit deprecated
    let base = "";
    try {
        let sh = getShell();
        let local = String(sh.ExpandEnvironmentStrings("%LOCALAPPDATA%"));
        if (!local || local.indexOf("%") === 0) local = String(sh.ExpandEnvironmentStrings("%TEMP%"));
        if (!local || local.indexOf("%") === 0) return "";
        base = local + "\\f2k-shimeji";	// yum
    } catch (e) { ErrLog.note("secureTempBase:2086", e); return ""; }
    try {
        let fso = art1Fso();
        if (!fso.FolderExists(base)) {
            try { fsoMkdirP(fso, base); } catch (e) { ErrLog.note("secureTempBase:2090", e); }
        }
        return base;
    } catch (e) { ErrLog.note("secureTempBase:2093", e); return ""; }
}

function art1Ext(p) { let m = /\.([^.\\\/]+)$/.exec(String(p)); return m ? m[1].toLowerCase() : ""; }
function art1Hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(16);
}

function art1Image(a) {
    if (!a) return null;
    if (a.kind === "gif" && a.frames.length > 1) return a.frames[a.idx % a.frames.length];
    return a.img;
}

function art1LoadStatic(path) {
    if (/^\\/.test(String(path))) return null;
    let img = null;
    try { img = R.Image(path); } catch (e) { ErrLog.note("art1LoadStatic:2112", e); img = null; }
    if (!img || !(img.Width > 0) || !(img.Height > 0)) return null;
    let m = Math.max(img.Width, img.Height);
    if (m > ART1_MAX_SIDE) {
        try {
            let k = ART1_MAX_SIDE / m;
            let old = img; img = old.Resize(Math.max(1, Math.round(old.Width * k)), Math.max(1, Math.round(old.Height * k)), 7); try { old.Dispose(); } catch (e2) { ErrLog.note("art1LoadStatic:2118", e2); }
        } catch (e) { ErrLog.note("art1LoadStatic:2119", e); }
    }
    return img;
}

// i will try my best to make this at least readable. we know http is a bit too basic, looking for other maintainers (still me)
// inf while ($true) type shi (will fix)

function art1ReadText(path) {
    let ts = art1Fso().OpenTextFile(path, 1);
    let t = ts.ReadAll();
    ts.Close();
    return t;
}

function ART1_clampNum(v, lo, hi, def) {
    v = Number(v);
    if (isNaN(v)) return def;
    return Math.max(lo, Math.min(hi, v));
}

const ART_ZOOM_MIN = 0.25, ART_ZOOM_MAX = 8, ART_ZOOM_STEP = 1.25, ART_ZOOM_WHEEL = 1.12;
