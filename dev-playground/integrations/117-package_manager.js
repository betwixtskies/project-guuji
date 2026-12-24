
const PKG_TYPES = ["theme", "ascii", "script", "ps1", "exe"];
const PKG_SUSSY = ["ps1", "exe"];
const PKG_DEFAULT_SOURCE = "https://raw.githubusercontent.com/betwixtskies/project-guuji-components/main/index.json";
const PKG_MIRRORS = ["https://cdn.jsdelivr.net/gh/betwixtskies/project-guuji-components@main/index.json"];
const PKG_MAX_FILE = 20 * MB;

const PKG_PROBE_PS = `
param([string]$Req)
$ErrorActionPreference = 'Stop'
$enc = New-Object System.Text.UTF8Encoding($false)
$dst = $Req.Substring(0, $Req.Length - 9) + '.res.json'
try {
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch {}
  $r = [IO.File]::ReadAllText($Req, $enc) | ConvertFrom-Json
  $rows = @()
  foreach ($u in @($r.urls)) {
    $ok = $false
    $ms = -1
    try {
      $sw = [Diagnostics.Stopwatch]::StartNew()
      $w = Invoke-WebRequest -UseBasicParsing -Method Head -TimeoutSec 8 -MaximumRedirection 5 -Uri ([string]$u) -Headers @{ 'User-Agent' = 'yemk-pkg/1.0' }
      $sw.Stop()
      if ([int]$w.StatusCode -eq 200) { $ok = $true; $ms = [int]$sw.ElapsedMilliseconds }
    } catch { }
    $rows += @{ url = [string]$u; ok = $ok; ms = $ms }
  }
  $o = @{ ok = $true; results = @($rows) }
  [IO.File]::WriteAllText($dst + '.tmp', ($o | ConvertTo-Json -Compress -Depth 4), $enc)
  Move-Item -Force ($dst + '.tmp') $dst
} catch {
  $o = @{ ok = $false; error = [string]$_.Exception.Message }
  [IO.File]::WriteAllText($dst + '.tmp', ($o | ConvertTo-Json -Compress), $enc)
  Move-Item -Force ($dst + '.tmp') $dst
}
`;

const PKG_INDEX_PS = `
param([string]$Req)
$ErrorActionPreference = 'Stop'
$enc = New-Object System.Text.UTF8Encoding($false)
$dst = $Req.Substring(0, $Req.Length - 9) + '.res.json'
function Done($o) {
  [IO.File]::WriteAllText($dst + '.tmp', ($o | ConvertTo-Json -Compress -Depth 4), $enc)
  Move-Item -Force ($dst + '.tmp') $dst
}
try {
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch {}
  $r = [IO.File]::ReadAllText($Req, $enc) | ConvertFrom-Json
  $u = [string]$r.url
  if ($u -notmatch '^https://') { throw 'refused: https only' }
  $w = Invoke-WebRequest -UseBasicParsing -TimeoutSec 20 -MaximumRedirection 0 -Uri $u -Headers @{ 'User-Agent' = 'yemk-pkg/1.0' }
  $bytes = $w.RawContentStream.ToArray()
  if ($bytes.Length -gt 1048576) { throw 'index is over 1 MB, refused' }
  Done @{ ok = $true; text = $enc.GetString($bytes) }
} catch {
  Done @{ ok = $false; error = $_.Exception.Message }
}
`.replace(/\r?\n/g, "\r\n");

const PKG_GET_PS = `
param([string]$Req)
$ErrorActionPreference = 'Stop'
$enc = New-Object System.Text.UTF8Encoding($false)
$dst = $Req.Substring(0, $Req.Length - 9) + '.res.json'
$prog = $dst + '.prog'
function Done($o) {
  [IO.File]::WriteAllText($dst + '.tmp', ($o | ConvertTo-Json -Compress -Depth 4), $enc)
  Move-Item -Force ($dst + '.tmp') $dst
}
function Prog($got, $total) {
  [IO.File]::WriteAllText($prog + '.tmp', ("$got $total"), $enc)
  Move-Item -Force ($prog + '.tmp') $prog
}
$part = $null
try {
  try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch {}
  $r = [IO.File]::ReadAllText($Req, $enc) | ConvertFrom-Json
  $u = [string]$r.url
  if ($u -notmatch '^https://') { throw 'refused: https only' }
  $out = [string]$r.out
  $part = $out + '.part'
  New-Item -ItemType Directory -Force -Path ([IO.Path]::GetDirectoryName($out)) | Out-Null
  $allow = @('github.com', 'objects.githubusercontent.com', 'release-assets.githubusercontent.com', 'raw.githubusercontent.com')
  $cur = $u
  for ($hop = 0; $hop -lt 5; $hop++) {
    $q = [Net.HttpWebRequest]::Create($cur)
    $q.UserAgent = 'yemk-pkg/1.0'
    $q.AllowAutoRedirect = $false
    $q.Timeout = 30000
    $q.ReadWriteTimeout = 30000
    $resp = $q.GetResponse()
    $code = [int]$resp.StatusCode
    if ($code -ge 300 -and $code -lt 400) {
      $loc = [string]$resp.Headers['Location']
      $resp.Close()
      $next = New-Object System.Uri -ArgumentList @([Uri]$cur, $loc)
      if ($next.Scheme -ne 'https' -or ($allow -notcontains $next.Host.ToLower())) { throw ('redirect to ' + $next.Host + ' refused') }
      $cur = $next.AbsoluteUri
      continue
    }
    break
  }
  if ([int]$resp.StatusCode -ne 200) { $resp.Close(); throw ('HTTP ' + [int]$resp.StatusCode) }
  $total = [long]$resp.ContentLength
  $in = $resp.GetResponseStream()
  $fs = [IO.File]::Create($part)
  $sha = [Security.Cryptography.SHA256]::Create()
  $buf = New-Object byte[] 65536
  $got = [long]0
  $clock = [Diagnostics.Stopwatch]::StartNew()
  try {
    while (($n = $in.Read($buf, 0, $buf.Length)) -gt 0) {
      $fs.Write($buf, 0, $n)
      [void]$sha.TransformBlock($buf, 0, $n, $null, 0)
      $got += $n
      if ($got -gt 20971520) { throw 'file is over 20 MB, refused' }
      if ($clock.ElapsedMilliseconds -ge 150) { Prog $got $total; $clock.Restart() }
    }
    Prog $got $total
  } finally { $fs.Dispose(); $in.Dispose(); $resp.Close() }
  [void]$sha.TransformFinalBlock([byte[]]::new(0), 0, 0)
  $h = ([BitConverter]::ToString($sha.Hash)).Replace('-', '').ToLower()
  if ($h -ne ([string]$r.sha256).ToLower()) {
    Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue
    Done @{ ok = $false; error = 'hash mismatch. got ' + $h + ' but the index says ' + $r.sha256 }
    return
  }
  if (Test-Path -LiteralPath $out) { Remove-Item -LiteralPath $out -Force }
  Move-Item -Force -LiteralPath $part -Destination $out
  Done @{ ok = $true; sha256 = $h; size = $got }
} catch {
  if ($part) { Remove-Item -LiteralPath $part -Force -ErrorAction SilentlyContinue }
  Done @{ ok = $false; error = $_.Exception.Message }
}
`.replace(/\r?\n/g, "\r\n");

function pkgShowPath(p) {
    let pfx = stripSlash(F2kEnv.get("PREFIX")), s = String(p || "");
    if (pfx && s.toLowerCase().indexOf(pfx.toLowerCase() + "\\") === 0) s = "$PREFIX/" + s.slice(pfx.length + 1);
    return s.replace(/\\/g, "/");
}

function pkgBar(pct, cols) {
    let w = Math.max(4, Math.min(20, (cols || 80) - 20)), fill = pct === null ? 0 : Math.round(pct * w / 100);
    let tag = "Progress: [" + (pct === null ? " --" : String(pct).padStart(3)) + "%] ";
    let bar = "[" + "#".repeat(fill) + ".".repeat(w - fill) + "]";
    return { text: tag + bar, runs: [{ text: tag, col: 0, color: COL_TERM_PINK }, { text: bar, col: tag.length, color: COL_TERM_TEXT }], color: COL_TERM_TEXT };
}

const Pkg = {
    cfg: null, index: null, busy: false, jobs: 0,
    get() {
        if (!this.cfg) {
            this.cfg = { source: "", expert: false };
            try {
                let s = JSON.parse(window.GetProperty("Pkg.Cfg", "{}"));
                if (s && typeof s.source === "string" && this.urlOk(s.source)) this.cfg.source = s.source;
                if (s && s.expert === true) this.cfg.expert = true;
            } catch (e) { ErrLog.note("Pkg.get:18267", e); }
        }
        return this.cfg;
    },
    save() { try { window.SetProperty("Pkg.Cfg", JSON.stringify(this.get())); } catch (e) { ErrLog.note("Pkg.save:18271", e); } },
    source() { return this.get().source || PKG_DEFAULT_SOURCE; },
    urlOk(u) {
        u = String(u || "");
        return u.length <= 300 && /^https:\/\/[A-Za-z0-9.\-]+(:\d{1,5})?\/[^\s"'<>`^%|&]*$/.test(u) && pathVarSafe(u);
    },
    hostOf(u) { let m = /^https:\/\/([^\/:]+)/.exec(String(u)); return m ? m[1].toLowerCase() : ""; },
    pathOk(p) {
        p = String(p || "");
        if (!p || p.length > 120 || p.indexOf("..") >= 0 || /[. ](\/|$)/.test(p)) return false;
        if (!/^[A-Za-z0-9_\-][A-Za-z0-9_.\- ]*(\/[A-Za-z0-9_\-][A-Za-z0-9_.\- ]*)*$/.test(p)) return false;
        return !p.split("/").some(s => /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(s.trim())); // heh prn, porn xd xd xd xd 
    },
    validate(obj) {
        if (!obj || obj.format !== "yemk-pkg-index" || obj.version !== 1 || !Array.isArray(obj.packages)) return { err: "not an yemk-pkg-index (version 1) file" };
        if (obj.packages.length > 300) return { err: "too many packages" };
        let host = this.hostOf(this.source()), out = [], seen = {};
        for (let i = 0; i < obj.packages.length; i++) {
            let p = obj.packages[i], tag = "package #" + (i + 1);
            if (!p || typeof p !== "object") return { err: tag + " is not an object" };
            if (typeof p.name !== "string" || !/^[A-Za-z0-9_\-]{1,32}$/.test(p.name)) return { err: tag + ": bad name" };
            tag = "package '" + p.name + "'";
            if (seen[p.name.toLowerCase()]) return { err: tag + " is listed twice" };
            seen[p.name.toLowerCase()] = 1;
            if (typeof p.version !== "string" || !/^[0-9A-Za-z.\-]{1,20}$/.test(p.version)) return { err: tag + ": bad version" };
            if (PKG_TYPES.indexOf(p.type) < 0) return { err: tag + ": type must be one of " + PKG_TYPES.join(", ") };
            let desc = typeof p.description === "string" ? p.description.replace(/[\x00-\x1f]/g, " ").slice(0, 200) : "";
            let src = "";
            if (PKG_SUSSY.indexOf(p.type) >= 0) {
                if (typeof p.source !== "string" || !this.urlOk(p.source)) return { err: tag + ": exe / ps1 packages MUST have an https 'source' link" };
                src = p.source;
            }
            if (!Array.isArray(p.files) || p.files.length < 1 || p.files.length > 20) return { err: tag + ": needs 1 to 20 files" };
            let files = [];
            for (let k = 0; k < p.files.length; k++) {
                let f = p.files[k];
                if (!f || !this.pathOk(f.path)) return { err: tag + ": unsafe file path" };
                if (!this.urlOk(f.url) || !this.hostAllowed(f.url, host)) return { err: tag + ": file url must be https on " + host + ", github.com or jsDelivr" };
                if (typeof f.sha256 !== "string" || !/^[0-9a-fA-F]{64}$/.test(f.sha256)) return { err: tag + ": bad sha256 for " + f.path };
                let mirrors = [];
                if (f.mirrors !== undefined) {
                    if (!Array.isArray(f.mirrors) || f.mirrors.length > 5) return { err: tag + ": bad mirrors for " + f.path };
                    for (let m of f.mirrors) { if (!this.urlOk(m) || !this.hostAllowed(m, host)) return { err: tag + ": mirror url not allowed for " + f.path }; mirrors.push(m); }
                }
                files.push({ path: f.path, url: f.url, sha256: f.sha256.toLowerCase(), mirrors: mirrors });
            }
            let deps = p.depends === undefined ? [] : p.depends;
            if (!Array.isArray(deps) || deps.length > 10 || deps.some(d => typeof d !== "string" || !/^[A-Za-z0-9_\-]{1,32}$/.test(d))) return { err: tag + ": bad depends" };
            out.push({ name: p.name, version: p.version, type: p.type, description: desc, source: src, files: files, depends: deps });
        }
        return { list: out };
    },
    find(name) {
        let l = String(name).toLowerCase(), a = this.index || [];
        for (let i = 0; i < a.length; i++) if (a[i].name.toLowerCase() === l) return a[i];
        return null;
    },
	fetchIndex(cb, note) {
		let all = [this.source()].concat(
			PKG_MIRRORS.filter(m => m !== this.source())
		);
		let tryAt = (order, i, lastErr) => {
			if (i >= order.length) {
				cb(lastErr || "no answer");
				return;
			}
			this.fetchOne(order[i], (err, found) => {
				if (err) {
					tryAt(order, i + 1, err);
				} else {
					cb("", found);
				}
			});
		};
		if (note) {
			note("[*] Using configured package source ...");
		}
		tryAt(all, 0, "");
	},
    fetchOne(url, cb) {
        if (this.busy) { cb("already downloading the index"); return; }
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Pkg.fetchIndex:18325", e); cb("file / shell access is unavailable"); return; }
        if (typeof setInterval !== "function") { cb("timers are not available"); return; }
        let tmp = stripSlash(F2kEnv.get("TMPDIR")), prefix = stripSlash(F2kEnv.get("PREFIX"));
        let id = Date.now() + "" + Math.floor(Math.random() * 1000000);
        let rq = tmp + "\\pkg-" + id + ".req.json", rs = tmp + "\\pkg-" + id + ".res.json", ps = prefix + "\\etc\\pkg-index.ps1";
        try {
            fsoMkdirP(fso, tmp); fsoMkdirP(fso, prefix + "\\etc");
            writeTextFile(rq, JSON.stringify({ url: url }), true);
            runPsInline(PKG_INDEX_PS, [rq]);
        } catch (e) { ErrLog.note("Pkg.fetchIndex:18334", e); cb(e.message); return; }
        this.busy = true; this.jobs++;
        let self = this, t0 = Date.now();
        let timer = setInterval(() => {
            let fin = false, res = null, msg = "";
            try {
                if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); }
                else if (Date.now() - t0 > 30000) { fin = true; msg = "timed out"; }
            } catch (e) { ErrLog.note("Pkg.timer:18342", e); fin = true; msg = e.message; }
            if (!fin) return;
            clearInterval(timer);
            self.busy = false; self.jobs--;
            try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Pkg.timer:18346", e); }
            try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Pkg.timer:18347", e); }
            if (msg || !res || !res.ok) { cb(msg || (res && res.error) || "no answer"); return; }
            let obj;
            try { obj = JSON.parse(res.text); } catch (e) { ErrLog.note("Pkg.timer:18350", e); cb("the index is not valid JSON"); return; }
            let v = self.validate(obj);
            if (v.err) { cb("index refused: " + v.err); return; }
            self.index = v.list;
            cb("", v.list);
        }, 200);
    },
	    dir() { return stripSlash(F2kEnv.get("PREFIX")) + "\\share\\pkg"; },
    hostAllowed(u, idxHost) {
        let h = this.hostOf(u);
        return h !== "" && [idxHost, "github.com", "raw.githubusercontent.com", "objects.githubusercontent.com", "release-assets.githubusercontent.com", "cdn.jsdelivr.net"].indexOf(h) >= 0;
    },
    probe(urls, cb) {
        let fso, id = Date.now() + "" + Math.floor(Math.random() * 1000000);
        let tmp = stripSlash(F2kEnv.get("TMPDIR"));
        let rq = tmp + "\\pkg-" + id + ".req.json", rs = tmp + "\\pkg-" + id + ".res.json";
        try { fso = art1Fso(); fsoMkdirP(fso, tmp); writeTextFile(rq, JSON.stringify({ urls: urls }), true); runPsInline(PKG_PROBE_PS, [rq]); }
        catch (e) { ErrLog.note("Pkg.probe:start", e); cb(null); return; }
        this.jobs++;
        let t0 = Date.now();
        let timer = setInterval(() => {
            let fin = false, res = null;
            try {
                if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); }
                else if (Date.now() - t0 > 90000) fin = true;
            } catch (e) { ErrLog.note("Pkg.probe:timer", e); fin = true; }
            if (!fin) return;
            clearInterval(timer); this.jobs--;
            try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Pkg.probe:rq", e); }
            try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Pkg.probe:rs", e); }
            if (!res || !res.ok) { cb(null); return; }
            let list = Array.isArray(res.results) ? res.results : (res.results ? [res.results] : []);
            cb(list.map(r => ({ url: String(r.url), ok: r.ok === true, ms: Number(r.ms) || 0 })));
        }, 200);
    },
    exists(name) {
        try { return art1Fso().FolderExists(this.dir() + "\\" + name); } catch (e) { ErrLog.note("Pkg.exists", e); return false; }
    },
    record(name) {
        if (!this.exists(name)) return null;
        let f = this.dir() + "\\" + name + "\\yemk-pkg.json";
        try { if (art1Fso().FileExists(f)) { let o = JSON.parse(readTextUtf8(f)); if (o && typeof o === "object") return o; } } catch (e) { ErrLog.note("Pkg.record", e); }
        return { version: null, files: null, type: "" };
    },
    writeRecord(p) {
        let text = JSON.stringify({ name: p.name, version: p.version, type: p.type, installed: new Date().toISOString(), depends: p.depends || [], files: p.files.map(f => f.path) }, null, 2);
        writeTextFile(this.dir() + "\\" + p.name + "\\yemk-pkg.json", text, true);
    },
    installedNames() {
        let out = [], fso = art1Fso(), d = this.dir();
        try { if (!fso.FolderExists(d)) return out; for (let e = new Enumerator(fso.GetFolder(d).SubFolders); !e.atEnd(); e.moveNext()) out.push(String(e.item().Name)); } catch (e) { ErrLog.note("Pkg.installedNames", e); }
        return out;
    },
    verCmp(a, b) {
        let x = String(a || "0").split(/[.\-]/), y = String(b || "0").split(/[.\-]/);
        for (let i = 0; i < Math.max(x.length, y.length); i++) {
            let p = x[i] || "0", q = y[i] || "0";
            if (/^\d+$/.test(p) && /^\d+$/.test(q)) { if (+p !== +q) return +p < +q ? -1 : 1; }
            else if (p !== q) return p < q ? -1 : 1;
        }
        return 0;
    },
    getFile(pkgName, f, cb, onTick, outOverride) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Pkg.getFile:18360", e); cb("file / shell access is unavailable"); return; }
        if (typeof setInterval !== "function") { cb("timers are not available"); return; }
        let tmp = stripSlash(F2kEnv.get("TMPDIR")), prefix = stripSlash(F2kEnv.get("PREFIX"));
        let id = Date.now() + "" + Math.floor(Math.random() * 1000000);
        let out = outOverride || (this.dir() + "\\" + pkgName + "\\" + f.path.replace(/\//g, "\\"));
        let rq = tmp + "\\pkgget-" + id + ".req.json", rs = tmp + "\\pkgget-" + id + ".res.json", pg = rs + ".prog", ps = prefix + "\\etc\\pkg-get.ps1";
        if (!pathVarSafe(out)) { cb("unsafe output path"); return; }
        try {
            fsoMkdirP(fso, tmp); fsoMkdirP(fso, prefix + "\\etc");
            writeTextFile(rq, JSON.stringify({ url: f.url, sha256: f.sha256, out: out }), true);
            runPsInline(PKG_GET_PS, [rq]);
        } catch (e) { ErrLog.note("Pkg.getFile:18371", e); cb(e.message); return; }
        let t0 = Date.now();
        let timer = setInterval(() => {
            let fin = false, res = null, msg = "";
            try {
                if (onTick && fso.FileExists(pg)) { let q = readTextUtf8(pg).trim().split(" "); onTick(Number(q[0]) || 0, Number(q[1]) || 0); }
            } catch (e) { ErrLog.note("Pkg.tick", e); }
            try {
                if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); }
                else if (Date.now() - t0 > 300000) { fin = true; msg = "timed out"; }
            } catch (e) { ErrLog.note("Pkg.timer:18378", e); fin = true; msg = e.message; }
            if (!fin) return;
            clearInterval(timer);
            try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Pkg.timer:18381", e); }
            try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Pkg.timer:18382", e); }
            try { if (fso.FileExists(pg)) fso.DeleteFile(pg, true); } catch (e) { ErrLog.note("Pkg.timer:18383", e); }
            if (msg || !res || !res.ok) { cb(msg || (res && res.error) || "no answer"); return; }
            cb("", out);
        }, 200);
    },
};
