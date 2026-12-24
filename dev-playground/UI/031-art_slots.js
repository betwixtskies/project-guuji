
function createArtSlot(cfg) {
    let timer = null, poll = null; // what the shit it runs whenever and forever bye
    const get = () => AppState[cfg.prop];
    function repaint() { try { cfg.repaint(); } catch (e) { ErrLog.note("repaint:2197", e); try { Paint.all(); } catch (e2) { ErrLog.note("repaint:2197", e2); } } }

    function save() {
        let a = get();
        try {
            if (!a) { window.SetProperty(cfg.key, ""); return; }
            window.SetProperty(cfg.key, JSON.stringify({ path: a.path, opacity: a.opacity, mode: a.mode, fps: a.fps,
                blend: a.blend, drag: a.drag, fx: a.fx, fy: a.fy, zoom: a.zoom, on: a.on }));
        } catch (e) { ErrLog.note("save:2205", e); }
    }
    function stop() {
        if (timer) { clearTimeout(timer); timer = null; }
        if (poll) { clearInterval(poll); poll = null; }
    }
    function delay(a) {
        let d = a.fps > 0 ? 1000 / a.fps : (a.delays[a.idx] || 100);
        return Math.max(15, Math.round(d));
    }
    function tick() {
        timer = null;
        let a = get();
        if (!a || !a.on || a.kind !== "gif" || a.frames.length < 2) return;
        a.idx = (a.idx + 1) % a.frames.length;
        if (cfg.visible()) repaint();
        timer = setTimeout(tick, delay(a));
    }
    function sync() {
        let a = get();
        if (timer) { clearTimeout(timer); timer = null; }
        if (a && a.on && a.kind === "gif" && a.frames.length > 1 && typeof setTimeout === "function") {
            timer = setTimeout(tick, delay(a));
        }
    }

    function loadFrames(a, dir, say) {
        let meta = art1ReadText(dir + "\\meta.txt").split(/\r?\n/);
        let count = parseInt(meta[0], 10) || 0;
        let delays = String(meta[1] || "").split(",").map(n => parseInt(n, 10) || 100);
        let frames = [];
        for (let i = 0; i < count; i++) {
            let im = null;
            try { im = R.Image(dir + "\\f" + ("0000" + i).slice(-4) + ".png"); } catch (e) { ErrLog.note("loadFrames:2238", e); im = null; }
            if (!im || !(im.Width > 0)) break;
            frames.push(im);
        }
        a.loading = false;
        if (frames.length > 1) {
            delays.length = frames.length;
            for (let i = 0; i < delays.length; i++) if (!delays[i]) delays[i] = 100;
            a.frames = frames;
            a.delays = delays;
            a.idx = 0;
            if (say) say("[OK] GIF ready: " + frames.length + " frames.");
            sync();
        } else {
            frames.forEach(f => disposeImg(f));
            if (say) say("[!] GIF frames could not be read, showing the first frame only.");
        }
        repaint();
    }

    function startPoll(a, dir, say) {
        if (typeof setInterval !== "function") return;
        if (poll) clearInterval(poll);
        let t0 = Date.now();
        poll = setInterval(() => {
            let end = (msg) => {
                clearInterval(poll); poll = null;
                a.loading = false;
                if (msg && say) say(msg);
            };
            if (get() !== a) { end(null); return; }
            try {
                let fso = art1Fso();
                if (fso.FileExists(dir + "\\error.txt")) {
                    let why = ""; try { why = art1ReadText(dir + "\\error.txt").replace(/\s+$/, ""); } catch (e) { ErrLog.note("startPoll:2272", e); }
                    end("[!] GIF extraction failed (" + why + "). Showing the first frame only.");
                } else if (fso.FileExists(dir + "\\done.flag")) {
                    end(null);
                    loadFrames(a, dir, say);
                } else if (Date.now() - t0 > 120000) {
                    end("[!] GIF extraction timed out. Showing the first frame only.");
                }
            } catch (e) { ErrLog.note("startPoll:2280", e); end("[!] GIF extraction error: " + e.message); }
        }, 400);
    }

    function extractGif(a, say, info) {
        try {
            let fso = art1Fso();
            let sh = getShell();
            let base = secureTempBase(); if (!base) throw new Error("no safe temp folder");
            if (!fso.FolderExists(base)) fso.CreateFolder(base);
            if (!pathVarSafe(a.path)) throw new Error('the file path contains " or %'); let f = fso.GetFile(a.path);
            let dir = base + "\\" + art1Hash(cfg.folder + "|" + a.path + "|" + f.Size + "|" + f.DateLastModified);
            a.dir = dir;
            if (fso.FileExists(dir + "\\done.flag")) { loadFrames(a, dir, info); return; }
            if (fso.FolderExists(dir)) { try { fso.DeleteFolder(dir, true); } catch (e) { ErrLog.note("extractGif:2294", e); } }
            runPsHelper("art1-gif.ps1", [a.path, dir, ART1_GIF_SIDE, ART1_GIF_BUDGET]);
            a.loading = true;
            if (info) info("[*] Splitting the GIF into frames in the background (the first frame is shown meanwhile)...");
            startPoll(a, dir, say);
        } catch (e) { ErrLog.note("extractGif:2299", e);
            a.loading = false;
            if (say) say("[!] GIF animation is unavailable (" + e.message + "). Showing the first frame only.");
        }
    }

    function open(path, o, say, info) {
        let img = art1LoadStatic(path);
        if (!img) { if (say) say("[!] Could not load that image: " + path); return false; }
        stop();
        let a = {
            path: path, kind: art1Ext(path) === "gif" ? "gif" : "static", img: img, frames: [], delays: [], idx: 0, dir: "",
            opacity: (o.opacity === null || o.opacity === undefined) ? 1 : o.opacity,
            mode: o.mode || "fit",
            fps: (o.fps === null || o.fps === undefined) ? 0 : o.fps,
            blend: o.blend || "normal",
            drag: !!o.drag,
            zoom: (o.zoom === null || o.zoom === undefined) ? 1 : o.zoom,
            fx: 0.5, fy: 0.5, on: o.img !== "off", loading: false
        };
          let prevSlot = AppState[cfg.prop];
        AppState[cfg.prop] = a;
        if (prevSlot) MemCfg.freeSlot(prevSlot);
        if (a.kind === "gif") extractGif(a, say, info);
        save();
        sync();
        if (cfg.prop === "art1") invalidateTermBackdrop();
        repaint();
        return true;
    }

    function clear() {
        let a = get();
        stop();
        AppState[cfg.prop] = null;
        if (a) MemCfg.freeSlot(a);
        save();
        if (a && a.dir) { try { art1Fso().DeleteFolder(a.dir, true); } catch (e) { ErrLog.note("clear:2336", e); } }
        if (cfg.prop === "art1") invalidateTermBackdrop();
        repaint();
        return !!a;
    }

    function restoreFrom(s) {
        try {
            if (!s || !s.path || !art1Fso().FileExists(s.path)) return false;
            let ok = open(s.path, { opacity: ART1_clampNum(s.opacity, 0, 1, 1), mode: ART1_MODES.indexOf(s.mode) >= 0 ? s.mode : "fit",
                fps: ART1_clampNum(s.fps, 0, 60, 0), blend: ART1_BLENDS.indexOf(s.blend) >= 0 ? s.blend : "normal", drag: !!s.drag,
                zoom: ART1_clampNum(s.zoom, ART_ZOOM_MIN, ART_ZOOM_MAX, 1) }, null, null);
            let a = get();
            if (ok && a) {
                a.fx = ART1_clampNum(s.fx, 0, 1, 0.5);
                a.fy = ART1_clampNum(s.fy, 0, 1, 0.5);
                a.on = s.on !== false;
                save();
                sync();
            }
            return !!ok;
        } catch (e) { ErrLog.note("restoreFrom:2357", e); return false; }
    }

    function restore() {
        try {
            let raw = window.GetProperty(cfg.key, "");
            if (raw) restoreFrom(JSON.parse(raw));
        } catch (e) { ErrLog.note("restore:2364", e); }
    }

    function snapshot() {
        let a = get();
        if (!a) return null;
        return { path: a.path, opacity: a.opacity, mode: a.mode, fps: a.fps, blend: a.blend,
                 drag: a.drag, fx: a.fx, fy: a.fy, zoom: a.zoom, on: a.on };
    }

    return { open: open, clear: clear, restore: restore, restoreFrom: restoreFrom, snapshot: snapshot,
             save: save, sync: sync, stop: stop, repaint: repaint };
}

const Art1 = createArtSlot({ prop: "art1", key: "Art1.Cfg", folder: "f2k-art1",
    visible: () => !AppState.terminalOpen,
    repaint: () => mainApp.left.repaintBottom() });
const Art2 = createArtSlot({ prop: "art2", key: "Art2.Cfg", folder: "f2k-art2",
    visible: () => AppState.terminalOpen,
    repaint: () => Paint.all() });

function art1Save() { Art1.save(); }
function art1Restore() { Art1.restore(); }

const ArtPicker = {
    pickFile() {
        let fso = art1Fso(), tmp = fb.ProfilePath + "art_pick.txt";
        try { if (fso.FileExists(tmp)) fso.DeleteFile(tmp, true); } catch (e) { ErrLog.note("ArtPicker.pickFile:clean", e); }
        let ps = "Add-Type -AssemblyName System.Windows.Forms; " +
            "$o = New-Object System.Windows.Forms.Form; $o.TopMost = $true; $o.ShowInTaskbar = $false; " +
            "$d = New-Object System.Windows.Forms.OpenFileDialog; $d.Title = 'Choose album art'; " +
            "$d.Filter = 'Images and GIFs|*.png;*.jpg;*.jpeg;*.bmp;*.gif;*.webp|All files|*.*'; " +
            "if ($d.ShowDialog($o) -eq 'OK') { [IO.File]::WriteAllText('" + tmp.replace(/'/g, "''") + "', $d.FileName, [Text.Encoding]::Unicode) }";
        try { getShell().Run("powershell.exe -NoProfile -STA -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand " + psEncode(ps), 0, true); }
        catch (e) { ErrLog.note("ArtPicker.pickFile:run", e); return null; }
        let out = null;
        try {
            if (fso.FileExists(tmp)) {
                let ts = fso.OpenTextFile(tmp, 1, false, -1);
                out = ts.ReadAll().trim(); ts.Close();
                fso.DeleteFile(tmp, true);
            }
        } catch (e) { ErrLog.note("ArtPicker.pickFile:read", e); }
        return out || null;
    },
    choose() {
        let path = this.pickFile();
        if (!path) return;
        let prev = AppState.art1;
        let ok = Art1.open(path, {
            opacity: prev ? prev.opacity : 1, mode: prev ? prev.mode : "fit",
            fps: prev ? prev.fps : 0, blend: prev ? prev.blend : "normal", zoom: prev ? prev.zoom : 1
        }, (m) => mainApp.left.flash(String(m).replace(/^\[!\]\s*/, "")), null);
        mainApp.left.flash(ok ? "Art set" : "Could not load that image");
    },
    menu(x, y) {
        let a = AppState.art1;
        let m = window.CreatePopupMenu();
        m.AppendMenuItem(0, 1, "Choose image...");
        if (a) {
            m.AppendMenuSeparator();
            m.AppendMenuItem(0, 2, a.on === false ? "Show image" : "Hide image");
            m.AppendMenuItem(0, 3, "Remove image");
        }
        let res = m.TrackPopupMenu(x, y);
        if (res === 1) this.choose();
        else if (res === 2 && a) { a.on = !a.on; art1Save(); mainApp.left.repaintBottom(); }
        else if (res === 3 && a) { Art1.clear(); mainApp.left.flash("Art removed"); }
        return true;
    }
};

function art1Describe(a) {
    let img = art1Image(a);
    let lines = [];
    lines.push("file     : " + a.path);
    lines.push("type     : " + (a.kind === "gif" ? ("GIF, " + (a.frames.length > 1 ? a.frames.length + " frames" : (a.loading ? "frames loading..." : "first frame only"))) : "image") +
               (img ? ", " + img.Width + "x" + img.Height + " px (as loaded)" : ""));
    lines.push("opacity  : " + a.opacity.toFixed(2));
    lines.push("mode     : " + a.mode + (a.mode === "stretch" ? "  (dragging disabled in this mode)" : ""));
    lines.push("blend    : " + a.blend);
    lines.push("gif fps  : " + (a.fps > 0 ? a.fps : "native timing"));
    lines.push("drag     : " + (a.drag ? "on" : "off"));
    lines.push("zoom     : " + (a.zoom || 1).toFixed(2) + "x" + (a.mode === "stretch" ? "  (ignored in stretch mode)" : (a.drag ? "  (Ctrl + wheel, or the zoom buttons)" : "  (turn on -d to zoom with Ctrl + wheel)")));
    lines.push("shown    : " + (a.on ? "yes" : "no (toggle with -i)"));
    if (a.blend !== "normal") lines.push("[~] blend '" + a.blend + "' is approximated - foobar2000's panel API has no real blend modes.");
    if (a.kind !== "gif" && a.fps > 0) lines.push("[~] --gif-fps has no effect on a still image.");
    return lines;
}

function art1Axes(a, bw, bh) {
    let img = art1Image(a);
    if (!img || !(img.Width > 0) || !(img.Height > 0) || bw <= 0 || bh <= 0) return null;
    let iw = img.Width, ih = img.Height, dw, dh, k;
    let z = a.mode === "stretch" ? 1 : (a.zoom > 0 ? a.zoom : 1);
    if (a.mode === "stretch") { dw = bw; dh = bh; }
    else if (a.mode === "fill") { k = Math.max(bw / iw, bh / ih); dw = iw * k; dh = ih * k; }
    else if (a.mode === "center" || a.mode === "tile") { dw = iw; dh = ih; }
    else { k = Math.min(bw / iw, bh / ih); dw = iw * k; dh = ih * k; }
    dw *= z; dh *= z;
    if (a.mode === "tile") {
        let m = Math.min(dw, dh);
        if (m < ART1_MIN_TILE) { k = ART1_MIN_TILE / m; dw *= k; dh *= k; }
    }
    dw = Math.max(1, Math.round(dw)); dh = Math.max(1, Math.round(dh));
    return { dw: dw, dh: dh,
             rx: dw <= bw ? [0, bw - dw] : [bw - dw, 0],
             ry: dh <= bh ? [0, bh - dh] : [bh - dh, 0] };
}

function drawImageClip(gr, img, dx, dy, dw, dh, cx, cy, cw, ch, alpha) {
    let ix = Math.max(dx, cx), iy = Math.max(dy, cy);
    let ix2 = Math.min(dx + dw, cx + cw), iy2 = Math.min(dy + dh, cy + ch);
    if (ix2 <= ix || iy2 <= iy) return;
    let sx = (ix - dx) * img.Width / dw, sy = (iy - dy) * img.Height / dh;
    let sw = (ix2 - ix) * img.Width / dw, sh = (iy2 - iy) * img.Height / dh;
    gr.DrawImage(img, ix, iy, ix2 - ix, iy2 - iy, sx, sy, sw, sh, 0, alpha);
}

function art1Paint(gr, img, a, G, bx, by, bw, bh, alpha) {
    if (a.mode === "tile") {
        let tw = G.dw, th = G.dh;
        let ox = Math.round(a.fx * tw) % tw, oy = Math.round(a.fy * th) % th;
        for (let ty = oy - th; ty < bh; ty += th)
            for (let tx = ox - tw; tx < bw; tx += tw)
                drawImageClip(gr, img, bx + tx, by + ty, tw, th, bx, by, bw, bh, alpha);
        return;
    }
    let px = Math.round(G.rx[0] + a.fx * (G.rx[1] - G.rx[0]));
    let py = Math.round(G.ry[0] + a.fy * (G.ry[1] - G.ry[0]));
    drawImageClip(gr, img, bx + px, by + py, G.dw, G.dh, bx, by, bw, bh, alpha);
}


function drawArtLayer(gr, a, bx, by, bw, bh) {
    if (!a || !a.on) return;
    let img = art1Image(a);
    let G = art1Axes(a, bw, bh);
    if (!img || !G) return;
    let alpha = Math.max(0, Math.min(255, Math.round(255 * a.opacity)));
    if (alpha === 0) return;
    art1Paint(gr, img, a, G, bx, by, bw, bh, alpha);
    if (a.blend === "overlay") art1Paint(gr, img, a, G, bx, by, bw, bh, Math.round(alpha * 0.5));
    else if (a.blend === "multiply") gr.FillSolidRect(bx, by, bw, bh, RGBA(0, 0, 0, Math.round(70 * a.opacity)));
    else if (a.blend === "screen") gr.FillSolidRect(bx, by, bw, bh, RGBA(255, 255, 255, Math.round(45 * a.opacity)));
}

function artDragUpdate(a, d, x, y, bw, bh) {
    let G = art1Axes(a, bw, bh);
    if (!G) return;
    let dx = x - d.x0, dy = y - d.y0;
    if (a.mode === "tile") {
        a.fx = wrap01(d.fx0 + dx / G.dw);
        a.fy = wrap01(d.fy0 + dy / G.dh);
    } else {
        let lx = G.rx[1] - G.rx[0], ly = G.ry[1] - G.ry[0];
        a.fx = lx > 0 ? clamp01(d.fx0 + dx / lx) : 0.5;
        a.fy = ly > 0 ? clamp01(d.fy0 + dy / ly) : 0.5;
    }
}

function artZoomEligible(a) { return !!(a && a.on && a.drag && a.mode !== "stretch"); }

function artZoomBtns(rx, ry) {
    return { plus:  { x: rx - 22, y: ry, w: 22, h: 22 },
             minus: { x: rx - 48, y: ry, w: 22, h: 22 },
             reset: { x: rx - 96, y: ry, w: 44, h: 22 } };
}
function artZoomHit(a, x, y, rx, ry) {
    if (!artZoomEligible(a)) return null;
    let b = artZoomBtns(rx, ry), keys = ["minus", "plus", "reset"];
    for (let i = 0; i < keys.length; i++) {
        let r = b[keys[i]];
        if (pointInRect(x, y, r.x, r.y, r.w, r.h)) return keys[i];
    }
    return null;
}
function drawZoomButtons(gr, a, rx, ry, colBg, colFg, colLine) {
    let b = artZoomBtns(rx, ry);
    ["reset", "minus", "plus"].forEach(k => {
        let r = b[k];
        gr.FillSolidRect(r.x, r.y, r.w, r.h, withAlpha(colBg, 190));
        gr.DrawRect(r.x, r.y, r.w, r.h, 1, colLine);
    });
    gr.GdiDrawText(Math.round((a.zoom || 1) * 100) + "%", FONTS.Small, colFg, b.reset.x, b.reset.y, b.reset.w, b.reset.h, DT_CENTRE_ELLIPSIS);
    gr.GdiDrawText("-", FONTS.Bold, colFg, b.minus.x, b.minus.y, b.minus.w, b.minus.h, DT_CENTRE_ELLIPSIS);
    gr.GdiDrawText("+", FONTS.Bold, colFg, b.plus.x, b.plus.y, b.plus.w, b.plus.h, DT_CENTRE_ELLIPSIS);
}

function artZoomApply(a, factor, ax, ay, bx, by, bw, bh) {
    if (!artZoomEligible(a)) return false;
    let G0 = art1Axes(a, bw, bh);
    if (!G0) return false;
    let oldZ = a.zoom > 0 ? a.zoom : 1;
    let newZ = Math.max(ART_ZOOM_MIN, Math.min(ART_ZOOM_MAX, oldZ * factor));
    if (Math.abs(newZ - oldZ) < 1e-6) return true;
    let px0 = G0.rx[0] + a.fx * (G0.rx[1] - G0.rx[0]);
    let py0 = G0.ry[0] + a.fy * (G0.ry[1] - G0.ry[0]);
    a.zoom = newZ;
    if (a.mode !== "tile") {
        let G1 = art1Axes(a, bw, bh);
        let r = newZ / oldZ, mx = ax - bx, my = ay - by;
        let px1 = mx - (mx - px0) * r, py1 = my - (my - py0) * r;
        let lx = G1.rx[1] - G1.rx[0], ly = G1.ry[1] - G1.ry[0];
        a.fx = lx > 0 ? clamp01((px1 - G1.rx[0]) / lx) : 0.5;
        a.fy = ly > 0 ? clamp01((py1 - G1.ry[0]) / ly) : 0.5;
    }
    return true;
}
function artZoomClick(a, kind, bx, by, bw, bh) {
    if (kind === "reset") { a.zoom = 1; a.fx = 0.5; a.fy = 0.5; return; }
    artZoomApply(a, kind === "plus" ? ART_ZOOM_STEP : 1 / ART_ZOOM_STEP, bx + bw / 2, by + bh / 2, bx, by, bw, bh);
}
