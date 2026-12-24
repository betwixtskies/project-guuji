
function readBinaryBytes(path) {
    let stream = null;
    try {
        stream = new ActiveXObject("ADODB.Stream");
        stream.Type = 1;
        stream.Open();
        stream.LoadFromFile(path);
        let data = stream.Read();
        let bytes = new VBArray(data).toArray();
        stream.Close();
        return bytes;
    } catch (e) { ErrLog.note("readBinaryBytes:2813", e);
        try { if (stream) stream.Close(); } catch (x) { ErrLog.note("readBinaryBytes:2814", x); }
        return null;
    }
}
function readTextUtf8(path) {
    try { if (art1Fso().GetFile(path).Size > 32 * MB) return null; } catch (e) { ErrLog.note("readTextUtf8:2819", e); }
    try {
        let s = new ActiveXObject("ADODB.Stream");
        s.Type = 2; s.Charset = "utf-8"; s.Open(); s.LoadFromFile(path);
        let t = s.ReadText(); s.Close();
if (t && t.indexOf("\u0000") >= 0) {
    let s2 = new ActiveXObject("ADODB.Stream");
    s2.Type = 2; s2.Charset = "unicode"; s2.Open(); s2.LoadFromFile(path);
    t = s2.ReadText(); s2.Close();
}
        if (t === null || t === undefined) return "";
        return String(t).replace(/^\uFEFF/, "");
    } catch (e) { ErrLog.note("readTextUtf8:2831", e); }
    try { return art1ReadText(path); } catch (e) { ErrLog.note("readTextUtf8:2832", e); }
    return null;
}

function readAsciiFile(path) {
    try {
        let fso = art1Fso();
        if (!path || !fso.FileExists(path) || fso.GetFile(path).Size > 262144) return null;
    } catch (e) { ErrLog.note("readAsciiFile:2840", e); return null; }
    let t = readTextUtf8(path);
    if (t === null) return null;
    let lines = asciiClean(t.replace(/\t/g, "    ").split(/\r?\n/));
    if (!lines.length) return null;
    return lines.slice(0, 150).map(l => l.slice(0, 220));
}
function asciiWidth(lines) { return lines.reduce((m, l) => Math.max(m, l.length), 0); }
