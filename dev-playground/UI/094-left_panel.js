class LeftPanel {
constructor() {
        this.x = 0; this.y = 0; this.w = 0; this.h = 0;
        this.scroll = new Scrollbar(0, 0, 12, 0);
        this.scroll.classic = true;
        this.scroll.repaintFn = () => { let R = LayoutMgr.box("playlists"); Paint.rect(R.x - 4, R.y - 4, R.w + 8, R.h + 8); };
        let saved = window.GetProperty("Bottom.Mode", "info");
        this.bottomMode = BOTTOM_MODES.indexOf(saved) >= 0 ? saved : "info";
        this.flashText = "";
        this.flashUntil = 0;
        this._flashTimer = null;
        this.artDrag = null;
        this.stripVisible = !!window.GetProperty("Bottom.Strip", true);
    }


    layoutTop() {
        let R = LayoutMgr.box("playlists"), mode = LayoutMgr.getMode("playlists");
        let headerH = mode === "minimal" ? 26 : (mode === "compact" ? 30 : 35);
        let btnW = 22, btnH = 22, step = 26;
        return {
            R: R, mode: mode, headerH: headerH, topPanelH: R.h,
            btnW: btnW, btnH: btnH, step: step,
            bx: R.x + R.w - 107,
            by: R.y + Math.round((headerH - btnH) / 2),
            listY: R.y + headerH,
            listH: Math.max(0, R.h - headerH - 10),
            itemH: mode === "compact" ? fitH("PlNameOn", 22, 2) : (mode === "minimal" ? fitH("PlNameOn", 20, 2) : fitH("PlNameOn", 26, 4))
        };
    }
    layoutBottom() {
        let R = LayoutMgr.box("slot1");
        let x = R.x, y = R.y, w = R.w, h = R.h;
        let showStrip = this.stripVisible && h >= 90;
        let stripH = 24, gap = 6, n = BOTTOM_STRIP.length;
        let stripY = y + h - stripH - 8;
        let stripX = x + 8;
        let btnW = Math.max(10, Math.floor((w - 16 - gap * (n - 1)) / n));
        let cy = y + 8;
        let contentBottom = showStrip ? stripY - 8 : y + h - 8;
        return { x: x, y: y, w: w, h: h, stripY: stripY, stripH: stripH, stripX: stripX, btnW: btnW, gap: gap,
                 showStrip: showStrip, flashY: showStrip ? stripY - 26 : y + h - 34,
                 content: { x: x + 8, y: cy, w: Math.max(10, w - 16), h: Math.max(0, contentBottom - cy) } };
    }
    setStrip(on) {
        this.stripVisible = !!on;
        window.SetProperty("Bottom.Strip", this.stripVisible);
        this.repaintBottom();
    }
    zoomWheel(x, y, step) {
        let a = AppState.art1;
        if (!artZoomEligible(a)) return false;
        let B = this.layoutBottom();
        if (!pointInRect(x, y, B.x, B.y, B.w, B.h)) return false;
        artZoomApply(a, Math.pow(ART_ZOOM_WHEEL, step), x, y, B.x + 2, B.y + 2, B.w - 4, B.h - 4);
        art1Save();
        this.repaintBottom();
        return true;
    }
    repaintBottom(force) {
        if (this.w <= 0 || this.h <= 0) { Paint.all(); return; }
        let B = this.layoutBottom();
        Paint.rect(B.x - 2, B.y - 2, B.w + 4, B.h + 4, force);
    }
    flash(text) {
        this.flashText = text;
        this.flashStart = Date.now();
        this.flashUntil = this.flashStart + 3500;
        if (typeof setInterval === "function") {
            if (this._flashTimer) clearInterval(this._flashTimer);
            this._flashTimer = setInterval(() => {
                if (Date.now() < this.flashUntil) this.repaintBottom();
                else this.dismissFlash();
            }, 60);
        }
        this.repaintBottom();
    }
    dismissFlash() {
        if (this._flashTimer) { clearInterval(this._flashTimer); this._flashTimer = null; }
        if (!this.flashUntil) return;
        this.flashUntil = 0;
        this.flashText = "";
        this.repaintBottom();
    }
    toastRect(B) {
        let A = B.content;
        return { x: A.x, y: B.flashY - 4, w: A.w, h: 30 };
    }
    toastClose(T) {
        return { x: T.x + T.w - 28, y: T.y + 3, w: 24, h: T.h - 6 };
    }
    drawToast(gr, B) {
        let c = AppState.colors, T = this.toastRect(B);
        let span = Math.max(1, this.flashUntil - this.flashStart);
        let left = Math.max(0, Math.min(1, (this.flashUntil - Date.now()) / span));
        roundBox(gr, T.x, T.y, T.w, T.h, 10, withAlpha(c.panelBg, 242), withAlpha(c.accent, 110), 1);
        gr.FillSolidRect(T.x + 12, T.y + T.h - 4, Math.round((T.w - 24) * left), 2, c.accent);
        gr.GdiDrawText(this.flashText, FONTS.Small, c.text, T.x + 12, T.y, T.w - 44, T.h - 4, DT_ELLIPSIS_VCENTER);
        let cb = this.toastClose(T);
        gr.GdiDrawText("\u00D7", FONTS.Bold, c.textSub, cb.x, cb.y, cb.w, cb.h, DT_CENTRE_ELLIPSIS);
    }

    playlistAt(x, y) {
        let T = this.layoutTop(), R = T.R;
        if (!LayoutMgr.isVisible("playlists") || !pointInRect(x, y, R.x, T.listY, R.w - 14, T.listH)) return -1;
        let n = Math.floor(this.scroll.pos + (y - T.listY) / T.itemH);
        let vis = visiblePlaylists();
        return (n >= 0 && n < vis.length) ? vis[n] : -1;
    }

    draw(gr) {
        if (LayoutMgr.isVisible("playlists")) this.drawPlaylists(gr);
        if (LayoutMgr.isVisible("slot1")) this.drawBottom(gr, AppState.colors);
    }

    drawPlaylists(gr) {
        let c = AppState.colors;
        let T = this.layoutTop(), R = T.R;
        if (R.w < 40 || R.h < 40) return;
        let flt = LayoutMgr.isFloating("playlists");
        roundBox(gr, R.x, R.y, R.w, R.h, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), 0);

        let active = plman.ActivePlaylist;
        let vis = visiblePlaylists();
        let plCount = vis.length;

        this.scroll.x = R.x + R.w - 14;
        this.scroll.y = T.listY;
        this.scroll.h = T.listH;
        this.scroll.total = plCount;
        this.scroll.visible = T.listH / Math.max(1, T.itemH);
        this.scroll.clamp();

        let dnd = AppState.dnd;
        let start = Math.floor(this.scroll.pos);
        let end = Math.min(plCount, start + Math.ceil(this.scroll.visible) + 1);
        for (let n = start; n < end; n++) {
            let i = vis[n];
            let iy = Math.round(T.listY + (n - this.scroll.pos) * T.itemH);
            if (iy + T.itemH > T.listY + T.listH + 2) break;
            let plName = plman.GetPlaylistName(i);
            let isActive = (i === active);
            if (isActive) {
                roundBox(gr, R.x + 6, iy + 1, R.w - 24, T.itemH - 4, 8, COL_ACTIVE, 0);
                roundBox(gr, R.x + 9, iy + Math.round(T.itemH * 0.25), 3, Math.round(T.itemH * 0.45), 1, c.accent, 0);
            }
            if (dnd && dnd.active && dnd.target === i) {
                let col = dnd.valid ? c.accent : c.toriiRed;
                roundBox(gr, R.x + 6, iy + 1, R.w - 24, T.itemH - 4, 8, withAlpha(col, 70), col);
            }
            let lbl = T.mode === "minimal" ? plName : ((n + 1) + ". " + plName);
            gr.DrawString(lbl, isActive ? FONTS.PlNameOn : FONTS.PlName, isActive ? c.accent : c.text, R.x + 12, iy, Math.max(10, R.w - 56), T.itemH, DT_VC | 0x1000 | DT_ELL);
            if (isLockedPlaylist(i)) {
                let col = isProtectedPlaylist(i) ? c.gold : (isActive ? c.accent : c.textSub);
                drawLockIcon(gr, R.x + R.w - 38, iy + Math.round((T.itemH - 2 - 12) / 2), 12, true, col);
            }
        }

        if (!flt) {
            paintCanvasSlice(gr, R.x + 2, R.y + 2, R.w - 4, T.headerH - 2);
            gr.FillSolidRect(R.x + 2, R.y + 2, R.w - 4, T.headerH - 2, UI.panel());
        } else {
            gr.FillSolidRect(R.x + 2, R.y + 2, R.w - 4, T.headerH - 2, withAlpha(c.bg, 240));
        }

        let locked = isLockedPlaylist(active);
        let perm = isProtectedPlaylist(active);
        let bw = T.btnW, bh = T.btnH, step = T.step;
        let titleX = R.x + 10;
        gr.GdiDrawText("Playlist Manager", FONTS.Bold, c.text, titleX, T.by, Math.max(20, T.bx - titleX - 6), T.btnH, DT_ELLIPSIS_VCENTER);

        if (R.w >= 150) {
            roundBox(gr, T.bx, T.by, bw, bh, 6, 0, c.toriiRed);
            gr.DrawString("+", FONTS.Bold, c.toriiRed, T.bx, T.by, bw, bh, DT_CC);
            let lx = T.bx + step;
            let lockCol = perm ? c.gold : (locked ? c.accent : c.textSub);
            roundBox(gr, lx, T.by, bw, bh, 6, locked ? COL_ACTIVE : 0, perm ? c.gold : (locked ? c.accent : c.border));
            drawLockIcon(gr, lx + 5, T.by + 4, 12, locked, lockCol);
            roundBox(gr, T.bx + step * 2, T.by, bw, bh, 6, 0, locked ? c.border : c.toriiRed);
            gr.DrawString("-", FONTS.Bold, locked ? c.border : c.toriiRed, T.bx + step * 2, T.by, bw, bh, DT_CC);
            roundBox(gr, T.bx + step * 3, T.by, bw, bh, 6, 0, locked ? c.border : c.gold);
            gr.DrawString("/", FONTS.Bold, locked ? c.border : c.gold, T.bx + step * 3, T.by, bw, bh, DT_CC);
        }

        gr.DrawLine(R.x + 6, T.listY - 1, R.x + R.w - 6, T.listY - 1, 1, c.border);
        this.scroll.draw(gr);
        roundBox(gr, R.x, R.y, R.w, R.h, 12, 0, c.border, flt ? 1.5 : 1);
    }

    getArt1Buf(bw, bh) {
        let a = AppState.art1;
        if (!a || !a.on || bw <= 0 || bh <= 0) return null;
        let k = bw + "x" + bh + "|" + a.path + "|" + a.idx + "|" + a.mode + "|" + a.blend + "|" +
                a.opacity.toFixed(3) + "|" + a.fx.toFixed(4) + "|" + a.fy.toFixed(4) + "|" + (a.zoom || 1).toFixed(4);
        if (this._art1Buf && this._art1BufKey === k) return this._art1Buf;
        if (this._art1Buf) { try { this._art1Buf.Dispose(); } catch (e) { ErrLog.note("LeftPanel.getArt1Buf:9456", e); } this._art1Buf = null; }
        let buf = null;
        try {
            buf = R.CreateImage(bw, bh);
            let g = buf.GetGraphics();
            drawArtLayer(g, a, 0, 0, bw, bh);
            buf.ReleaseGraphics(g);
        } catch (e) { ErrLog.note("LeftPanel.getArt1Buf:9463", e);
            if (buf) { try { buf.Dispose(); } catch (e2) { ErrLog.note("LeftPanel.getArt1Buf:9464", e2); } buf = null; }
        }
        this._art1Buf = buf;
        this._art1BufKey = k;
        return buf;
    }

    drawBottom(gr, c) {
        let B = this.layoutBottom();
        if (B.w < 60 || B.h < 60) return;
        let a = AppState.art1;
        let artOn = !!(a && a.on);
        let bw = B.w - 2, bh = B.h - 2;

        if (artOn) {
            let abuf = this.getArt1Buf(bw, bh);
            if (abuf) drawRoundedImage(gr, abuf, B.x + 1, B.y + 1, bw, bh, 11, 255);
            if (this.bottomMode !== "none") {
                roundBox(gr, B.x + 1, B.y + 1, bw, bh, 11, withAlpha(c.bg, this.bottomMode === "lyrics" ? 150 : 70), 0);
            }
        }

        if (LayoutMgr.isFloating("slot1") && !artOn) roundBox(gr, B.x, B.y, B.w, B.h, 12, withAlpha(c.bg, 236), 0);
        if (this.bottomMode === "none") { }
        else if (this.bottomMode === "info") this.drawInfoMode(gr, c, B);
        else if (this.bottomMode === "lyrics") this.drawLyricsMode(gr, c, B);
        else if (this.bottomMode === "spectrum") mainApp.spectrumPanel.drawIn(gr, B.content, LayoutMgr.getMode("spectrum"));

        if (artZoomEligible(a)) drawZoomButtons(gr, a, B.x + B.w - 8, B.y + 8, c.bg, c.text, c.accent);

        if (Date.now() < this.flashUntil && this.flashText) this.drawToast(gr, B);

        if (B.showStrip) {
            for (let i = 0; i < BOTTOM_STRIP.length; i++) {
                let s = BOTTOM_STRIP[i];
                let sx = B.stripX + i * (B.btnW + B.gap);
                let on = s.id === "art" ? artOn : (this.bottomMode === s.id);
                let usable = s.id !== "art" || !!a;
                let col = !usable ? c.border : (on ? (s.id === "art" ? c.gold : c.accent) : c.textSub);
                roundBox(gr, sx, B.stripY, B.btnW, B.stripH, 8, on ? COL_ACTIVE : 0, on ? col : c.border);
                
                gr.GdiDrawText(s.label, FONTS.Small, col, sx, B.stripY, B.btnW, B.stripH, DT_CENTRE_ELLIPSIS);
            }
        }

        roundBox(gr, B.x, B.y, B.w, B.h, 12, 0, c.border, 2);
    }

    drawInfoMode(gr, c, B) {
        let pl = plman.ActivePlaylist;
        let name = pl >= 0 ? plman.GetPlaylistName(pl) : "None";
        let count = pl >= 0 ? plman.PlaylistItemCount(pl) : 0;
        let A = B.content;
        drawCentredBlock(gr, [
            { text: "Grand Narukami Shrine Widget", font: FONTS.Bold, color: c.gold },
            { gap: 8 },
            { text: "INFO / LRC / ART. DSP, Shortcuts and Track Details are their own panels.", font: FONTS.Small, color: c.textSub },
            { gap: 8 },
            { text: "Active Playlist: " + name, font: FONTS.Small, color: c.textSub },
            { text: "Total Tracks: " + count, font: FONTS.Small, color: c.textSub }
        ], A.x, A.y, A.w, A.h);
    }

    drawLyricsMode(gr, c, B) {
        let A = B.content, Ly = Lyrics, H = A.h;
        this.lyHit = [];
        this.lySyncRect = null;
        let say = (a, b, extra) => {
            let items = [{ text: a, font: FONTS.Bold, color: c.gold }, { gap: 8 }, { text: b, font: FONTS.Small, color: c.textSub }];
            if (extra) items.push({ gap: 6 }, { text: extra, font: FONTS.Small, color: c.textSub });
            drawCentredBlock(gr, items, A.x, A.y, A.w, H);
        };
        if (!fb.IsPlaying) { say("Lyrics", "Play a track to see its lyrics here."); return; }
        let list = Ly.synced ? Ly.lines : Ly.plain, n = list.length;
        if (!n) {
            if (LrcNote.hidden) return;
            let where = "";
            if (LrcNote.panel) { try { let h = fb.GetNowPlaying(); if (h) where = Ly.candidates(h)[0] || ""; } catch (e) { ErrLog.note("LeftPanel.drawLyricsMode:9545", e); } }
            say("No lyrics found", "Put <song>.lrc next to the audio file, or type: lrc import <file>", where ? "Looked for: " + where : "");
            return;
        }
        if (H < 40) return;
        this._lyF = this._lyF || {};
        let artOn = !!(AppState.art1 && AppState.art1.on);
        let fs = Math.max(6, Math.min(60, Math.round(Math.max(10, Math.min(24, A.w / 22)) * TextScale.get("lyrics"))));
        let mk = (s, st) => { let k = s + "|" + st; if (!this._lyF[k]) this._lyF[k] = R.Font("Yu Gothic UI", s, st); return this._lyF[k]; };
        let fCur = mk(fs + 1, 1), fLine = mk(fs, 0), fSub = mk(Math.max(6, fs - 3), 0);
        this._lySubF = fSub;
        let tw = A.w - 8, lhB = textHeight(gr, fCur) + 2, pad = Math.max(8, Math.round(lhB * 0.5)), half = Math.floor(pad / 2);
        let key = tw + "|" + fs + "|" + n + "|" + Ly.source + "|" + list[0].text + "|" + list[n - 1].text;
        if (this._lyKey !== key) { this._lyKey = key; this._lyN = []; this._lyM = []; }
        let hh = k => {
            let v = this._lyN[k];
            if (v === undefined) {
                v = lhB + pad;
                try {
                    let m = gr.MeasureString(list[k].text || " ", fCur, 0, 0, tw, 10000, DT_CC);
                    if (m && m.Height > 0) v = Math.ceil(m.Height) + pad;
                } catch (e) { ErrLog.note("LeftPanel.hh:9566", e); }
                this._lyM[k] = v - pad;
                if (list[k].sub) {
                    let sh = textHeight(gr, fSub) + 2;
                    try { let ms = gr.MeasureString(list[k].sub, fSub, 0, 0, tw, 10000, DT_CC); if (ms && ms.Height > 0) sh = Math.ceil(ms.Height); } catch (e) { ErrLog.note("LeftPanel.hh:9570", e); }
                    v += sh + 2;
                }
                this._lyN[k] = v;
            }
            return v;
        };
        let fz = Math.max(16, Math.min(70, Math.round(H * 0.25)));
        let edgeFade = cy2 => { let t = clamp01(Math.min(cy2 - A.y, A.y + H - cy2) / fz); return t * t * (3 - 2 * t); };
        TextQ.apply(gr, !artOn);
        if ((Ly.manualScroll || !Ly.synced) && this.lyDrawStrip(gr, c, A, H, list, n, hh, tw, fCur, fLine, half, pad, artOn, key)) return;
        if (Ly.synced) {
            let t = Ly.nowMs();
            let cur = Ly.cur(t);
            let frac = cur >= 0 ? lyricEase((t - list[cur].t) / LYRIC_ANIM_MS) : 0;
            let center = Ly.manualScroll ? Ly.scroll : (cur < 1 ? 0 : cur - 1 + frac);

            let i0 = Math.max(0, Math.min(n - 1, Math.floor(center))), f = center - i0, i1 = Math.min(n - 1, i0 + 1);
            let cy = A.y + H / 2;
            let top0 = cy - hh(i0) / 2 - f * ((hh(i0) + hh(i1)) / 2);
            let items = [], y = top0, k;
            for (k = i0; k < n && y < A.y + H; k++) { items.push({ k: k, y: y }); y += hh(k); }
            y = top0;
            for (k = i0 - 1; k >= 0; k--) { y -= hh(k); items.push({ k: k, y: y }); if (y + hh(k) < A.y) break; }

            items.forEach(it => {
                let kk = it.k, h = hh(kk), ty = Math.round(it.y);
                if (ty + h <= A.y || ty >= A.y + H) return;
                let w = (kk === cur ? frac : (kk === cur - 1 ? 1 - frac : 0));
                let a = Math.round(255 * Math.max(clamp01(1.1 - Math.abs(kk - center) * 0.3), w) * edgeFade(ty + h / 2));
                if (a <= 2) return;
                let col = mixCol(c.textSub, (kk === cur && list[kk].w) ? c.text : c.accent, w);
                drawStringClipped(gr, list[kk].text || "♪", kk === cur ? fCur : fLine,
                    artOn ? withAlpha(col, a) : mixCol(c.bg, col, a / 255),
                    A.x + 4, ty + half, tw, (this._lyM[kk] || h - pad), A.y, A.y + H);
                if (kk === cur && list[kk].w) this.lyKaraoke(gr, list[kk], fCur, c, a, artOn, A.x + 4, ty + half, tw, this._lyM[kk] || h - pad, A.y, A.y + H);
                if (list[kk].sub) {
                    let sc = artOn ? withAlpha(c.textSub, Math.round(a * 0.85)) : mixCol(c.bg, c.textSub, a / 255 * 0.85), mh = this._lyM[kk] || 0;
                    drawStringClipped(gr, list[kk].sub, fSub, sc, A.x + 4, ty + half + mh + 2, tw, h - pad - mh - 2, A.y, A.y + H);
                }
                this.lyHit.push({ y: ty, h: h, t: list[kk].t });
            });
        } else {
            let sc = Math.max(0, Math.min(n - 1, Ly.scroll)), i0 = Math.floor(sc), f = sc - i0;
            let y = A.y - Math.round(f * hh(i0));
            for (let k = i0; k < n && y < A.y + H; k++) {
                let h = hh(k);
                drawStringClipped(gr, list[k].text, fLine, c.text, A.x + 4, y + half, tw, h - pad, A.y, A.y + H);
                y += h;
            }
        }
    }
    lyKaraoke(gr, ln, font, c, a, artOn, x, y, w, h, top, bottom) {
        if (y < top || y + h > bottom) return;
        let t = Lyrics.nowMs(), done = "", any = false;
        for (let i = 0; i < ln.w.length; i++) { if (ln.w[i].t > t) break; done += ln.w[i].s; any = true; }
        done = done.replace(/\s+$/, "");
        if (!any || !done) return;
        let m = null;
        try { m = gr.MeasureString(ln.text, font, 0, 0, w, 10000, 0x11000000); } catch (e) { ErrLog.note("LeftPanel.lyKaraoke:9629", e); }
        if (!m || !(m.Width > 0) || m.Width >= w - 2 || m.Lines > 1) return;
        let x0 = x + Math.round((w - m.Width) / 2);
        gr.DrawString(done, font, artOn ? withAlpha(c.accent, a) : mixCol(c.bg, c.accent, a / 255), x0, y, w, h, 0x01000000);
    }
    lyAvgH() {
        let a = this._lyN || [], s = 0, n = 0;
        for (let i = 0; i < a.length; i++) if (a[i] > 0) { s += a[i]; n++; }
        return n ? s / n : 30;
    }
    lyBuildStrip(list, n, hh, tw, fCur, fLine, half, pad, cur, c, key) {
        let tops = [], total = 0;
        for (let k = 0; k < n; k++) { tops.push(total); total += hh(k); }
        if (total < 1 || total > 8000 || tw < 8) return { key: key, img: null };
        let img = null, g = null;
        try {
            img = R.CreateImage(tw, Math.ceil(total));
            g = img.GetGraphics();
            TextQ.apply(g, false);
            let dim = withAlpha(c.textSub, 205);
            for (let k = 0; k < n; k++) {
                let on = Lyrics.synced && k === cur;
                g.DrawString(list[k].text || "\u266A", on ? fCur : fLine,
                    on ? c.accent : (Lyrics.synced ? dim : c.text),
                    0, tops[k] + half, tw, (this._lyM[k] || hh(k) - pad), DT_CC);
                if (list[k].sub) g.DrawString(list[k].sub, this._lySubF || fLine, dim, 0, tops[k] + half + (this._lyM[k] || 0) + 2, tw, hh(k) - pad - (this._lyM[k] || 0) - 2, DT_CC);
            }
            img.ReleaseGraphics(g); g = null;
        } catch (e) { ErrLog.note("LeftPanel.lyBuildStrip:9657", e);
            if (img && g) { try { img.ReleaseGraphics(g); } catch (e2) { ErrLog.note("LeftPanel.lyBuildStrip:9658", e2); } }
            if (img) { try { img.Dispose(); } catch (e3) { ErrLog.note("LeftPanel.lyBuildStrip:9659", e3); } img = null; }
        }
        return { key: key, img: img, tops: tops };
    }
    lyDrawStrip(gr, c, A, H, list, n, hh, tw, fCur, fLine, half, pad, artOn, baseKey) {
        let Ly = Lyrics, cur = Ly.synced ? Ly.cur(Ly.nowMs()) : -1;
        let key = baseKey + "|" + cur + "|" + artOn + "|" + c.textSub + "|" + c.accent + "|" + c.text + "|" + TextQ.mode;
        let S = this._lyStrip;
        if (!S || S.key !== key) {
            if (S && S.img) { try { S.img.Dispose(); } catch (e) { ErrLog.note("LeftPanel.lyDrawStrip:9668", e); } }
            S = this._lyStrip = this.lyBuildStrip(list, n, hh, tw, fCur, fLine, half, pad, cur, c, key);
        }
        if (!S.img) return false;

        let p = Math.max(0, Math.min(n - 1, Ly.scroll)), i0 = Math.floor(p), f = p - i0, top;
        if (Ly.synced) {
            let i1 = Math.min(n - 1, i0 + 1);
            top = Math.round(S.tops[i0] + hh(i0) / 2 + f * ((hh(i0) + hh(i1)) / 2) - H / 2);
        } else { let i1 = Math.min(n - 1, i0 + 1); top = Math.round(S.tops[i0] + hh(i0) / 2 + f * ((hh(i0) + hh(i1)) / 2) - H / 2); }

        let dy = Math.max(0, -top), sy = Math.max(0, top);
        let sh = Math.min(H - dy, S.img.Height - sy);
        if (sh > 0) {
            let fz = Math.round(Math.max(16, Math.min(70, H * 0.25))), nb = 10;
            let blit = (y0, y1, a) => {
                let d0 = Math.max(y0, dy), d1 = Math.min(y1, dy + sh);
                if (d1 <= d0 || a <= 0) return;
                gr.DrawImage(S.img, A.x + 4, A.y + d0, tw, d1 - d0, 0, d0 - dy + sy, tw, d1 - d0, 0, a);
            };
            for (let b = 0; b < nb; b++) {
                let y0 = Math.round(b * fz / nb), y1 = Math.round((b + 1) * fz / nb);
                let t = (b + 0.5) / nb, a = Math.round(255 * t * t * (3 - 2 * t));
                blit(y0, y1, a);
                blit(H - y1, H - y0, a);
            }
            blit(fz, H - fz, 255);
        }

        this.lyHit = [];
        if (Ly.synced) for (let k = 0; k < n; k++) {
            let ty = A.y + S.tops[k] - top, h = hh(k);
            if (ty + h <= A.y || ty >= A.y + H) continue;
            this.lyHit.push({ y: ty, h: h, t: list[k].t });
        }

        if (!Ly.synced) return true;
        let pw = 58, ph = 20, px = A.x + A.w - pw - 2, py = A.y + H - ph - 2;
        roundBox(gr, px, py, pw, ph, 8, withAlpha(c.bg, 225), c.accent);
        gr.GdiDrawText("Sync", FONTS.Small, c.accent, px, py, pw, ph, DT_CENTRE_ELLIPSIS);
        this.lySyncRect = { x: px, y: py, w: pw, h: ph };
        return true;
    }
    lyStep(k, avg) {
        let N = this._lyN || [];
        let h0 = N[k] > 0 ? N[k] : avg;
        if (!Lyrics.synced) return h0;
        let h1 = N[k + 1] > 0 ? N[k + 1] : avg;
        return (h0 + h1) / 2;
    }
    lyPosToPx(p) {
        let avg = this.lyAvgH(), i0 = Math.floor(p), px = 0;
        for (let k = 0; k < i0; k++) px += this.lyStep(k, avg);
        return px + (p - i0) * this.lyStep(i0, avg);
    }
    lyPxToPos(px) {
        let max = Math.max(0, (Lyrics.synced ? Lyrics.lines.length : Lyrics.plain.length) - 1);
        if (px <= 0) return 0;
        let avg = this.lyAvgH();
        for (let k = 0; k < max; k++) {
            let s = Math.max(1, this.lyStep(k, avg));
            if (px < s) return k + px / s;
            px -= s;
        }
        return max;
    }
    lyStartTick() {
        if (this._lyTick || typeof setInterval !== "function") return;
        this._lyTick = setInterval(() => {
            let ld = this.lyDrag;
            if (!ld || !ld.moved) { this.lyStopTick(); return; }
            if (!ld.dirty) return;
            ld.dirty = false;
            Lyrics.dragTo(this.lyPxToPos(ld.basePx - (ld.y - ld.y0)));
            this.repaintBottom();
        }, Math.max(8, UiFps.ms()));
    }
    lyStopTick() { if (this._lyTick) { clearInterval(this._lyTick); this._lyTick = null; } }
    lyDragMove(x, y) {
        let ld = this.lyDrag;
        if (!ld) return false;
        if (!utils.IsKeyPressed(1)) { this.lyDrag = null; this.lyStopTick(); return false; }
        ld.y = y;
        if (!ld.moved) {
            if (Math.abs(y - ld.y0) < 5) return true;
            ld.moved = true;
            ld.basePx = this.lyPosToPx(Lyrics.dragBegin());
            this.lyStartTick();
        }
        ld.dirty = true;
        return true;
    }
    lyDragEnd(x, y) {
        let ld = this.lyDrag;
        if (!ld) return;
        this.lyDrag = null;
        this.lyStopTick();
        if (ld.moved) {
            Lyrics.dragTo(this.lyPxToPos(ld.basePx - (y - ld.y0)));
            Lyrics.manualUntil = Date.now() + 4000;
            Lyrics.plainScrollTick();
            this.repaintBottom();
        } else this.lyricsClick(ld.x0, ld.y0);
    }
    lyricsClick(x, y) {
        let A = this.layoutBottom().content;
        if (!Lyrics.synced || !pointInRect(x, y, A.x, A.y, A.w, A.h)) return false;
        let hits = this.lyHit || [];
        for (let i = 0; i < hits.length; i++) {
            if (y >= hits[i].y && y < hits[i].y + hits[i].h) {
                Lyrics.seekTo(hits[i].t);
                if (Lyrics.manualScroll) { Lyrics.manualUntil = 0; Lyrics.plainScrollTick(); }
                this.repaintBottom(); return true;
            }
        }
        return false;
    }

    stripClick(id) {
        if (id === "art") {
            let a = AppState.art1;
            if (a) { a.on = !a.on; art1Save(); } else this.flash("No art yet. Right-click the panel to choose an image.");
            this.repaintBottom();
            return;
        }
        this.bottomMode = (id === this.bottomMode) ? "none" : id;
        window.SetProperty("Bottom.Mode", this.bottomMode);
        LayoutMgr.panels.slot1.mode = this.bottomMode;
        LayoutMgr.save();
        Lyrics.sync();
        try { mainApp.spectrumPanel.sync(); } catch (e) { ErrLog.note("LeftPanel.stripClick:9798", e); }
        this.repaintBottom();
    }
    toggleLock() {
        let pc = plman.ActivePlaylist;
        if (pc < 0) return;
        if (isFavPlaylist(pc)) { this.flash('"<3" is managed with the heart button.'); return; }
        if (isQueuePlaylist(pc)) { this.flash('"Up Next" is managed by the queue button.'); return; }
        let name = plman.GetPlaylistName(pc);
		if (isProtectedPlaylist(pc)) {
			this.flash(SuTools.canEditProtected() ? '"' + name + '" is protected.' : '"' + name + '" is permanently locked. Only scan updates can change it.');
			return;
		}
        PlaylistLocks.toggle(pc);
        this.flash((PlaylistLocks.isLocked(pc) ? 'Locked "' : 'Unlocked "') + name + '"');
        Paint.all();
    }

    dragMove(x, y) {
        let d = this.artDrag;
        if (!d) return false;
        let a = AppState.art1;
        if (!a) { this.artDrag = null; return false; }
        let B = this.layoutBottom();
        artDragUpdate(a, d, x, y, B.w - 4, B.h - 4);
        this.repaintBottom();
        return true;
    }

    dragEnd() {
        if (!this.artDrag) return;
        this.artDrag = null;
        art1Save();
    }

    bottomDown(x, y, B) {
        if (this.flashUntil && Date.now() < this.flashUntil && this.flashText) {
            let T = this.toastRect(B);
            if (pointInRect(x, y, T.x, T.y, T.w, T.h)) { this.dismissFlash(); return true; }
        }
        let a = AppState.art1;
        let zk = artZoomHit(a, x, y, B.x + B.w - 8, B.y + 8);
        if (zk) {
            artZoomClick(a, zk, B.x + 2, B.y + 2, B.w - 4, B.h - 4);
            art1Save();
            this.repaintBottom();
            return true;
        }
        if (B.showStrip && y >= B.stripY && y <= B.stripY + B.stripH) {
            for (let i = 0; i < BOTTOM_STRIP.length; i++) {
                let sx = B.stripX + i * (B.btnW + B.gap);
                if (x >= sx && x <= sx + B.btnW) { this.stripClick(BOTTOM_STRIP[i].id); return true; }
            }
            return true;
        }
        if (this.bottomMode === "spectrum" && mainApp.spectrumPanel.downIn(x, y, B.content)) return true;
        if (this.bottomMode === "lyrics" && fb.IsPlaying && !Lyrics.lines.length && !Lyrics.plain.length && pointInRect(x, y, B.content.x, B.content.y, B.content.w, B.content.h)) { LrcNote.hidden = !LrcNote.hidden; LrcNote.save(); this.repaintBottom(); }
        if (this.bottomMode === "lyrics" && (Lyrics.synced || Lyrics.canScroll()) && pointInRect(x, y, B.content.x, B.content.y, B.content.w, B.content.h)) {
            this.lyDrag = { x0: x, y0: y, moved: false, base: 0 };
            return true;
        }
        if (a && a.on && a.drag && a.mode !== "stretch") this.artDrag = { x0: x, y0: y, fx0: a.fx, fy0: a.fy };
        return true;
    }

    checkDown(x, y) {
        if (LayoutMgr.isVisible("playlists")) {
            let T = this.layoutTop(), R = T.R;
            if (pointInRect(x, y, R.x, R.y, R.w, R.h)) {
                if (this.scroll.checkDown(x, y)) return true;
                if (R.w >= 150) {
                    if (pointInRect(x, y, T.bx, T.by, T.btnW, T.btnH)) {
                        let nn = "New Playlist", nk = 2; while (findPlaylistIndex(nn) >= 0) nn = "New Playlist " + nk++;
                        plman.CreatePlaylist(plman.PlaylistCount, nn);
                        Paint.all();
                        return true;
                    }
                    if (pointInRect(x, y, T.bx + T.step, T.by, T.btnW, T.btnH)) { this.toggleLock(); return true; }
                    if (pointInRect(x, y, T.bx + T.step * 2, T.by, T.btnW, T.btnH)) {
                        let pc = plman.ActivePlaylist;
                        if (pc < 0) return true;
                        if (isQueuePlaylist(pc)) { this.flash('"Up Next" is managed by the queue button. Use: queue clear'); return true; }
                        if (isLockedPlaylist(pc)) { this.flash('"' + plman.GetPlaylistName(pc) + '" is locked. Unlock it first.'); return true; }
                        if (visiblePlaylists().length <= 1) { this.flash("Cannot delete the last remaining playlist."); return true; }
                        let ok = false;
                        try { ok = getShell().Popup('Delete playlist "' + plman.GetPlaylistName(pc) + '"?', 0, "Delete playlist", 4 + 32 + 256) === 6; } catch (e) { ErrLog.note("LeftPanel.checkDown:9879", e); ok = false; }
                        if (ok) {
                            let dn = plman.GetPlaylistName(pc);
							if (!PlaylistBackup.gate("before-delete", pc, (m) => this.flash(m))) return true;
							if (isProtectedPlaylist(pc)) forgetProtectedPlaylist();
                            plman.RemovePlaylist(pc);
                            PlaylistFiles.remove(dn);
                            Paint.all();
                        }
                        return true;
                    }
                    if (pointInRect(x, y, T.bx + T.step * 3, T.by, T.btnW, T.btnH)) {
                        let pc = plman.ActivePlaylist;
                        if (pc >= 0 && isLockedPlaylist(pc)) { this.flash('"' + plman.GetPlaylistName(pc) + '" is locked. Unlock it first.'); return true; }
                        renamePlaylistDialog(pc);
                        return true;
                    }
                }
                if (pointInRect(x, y, R.x, T.listY, R.w - 14, T.listH)) {
                    let clickedIdx = this.playlistAt(x, y);
                    if (clickedIdx >= 0) {
                        plman.ActivePlaylist = clickedIdx;
                        Paint.all();
                        return true;
                    }
                }
                return true;
            }
        }
        if (LayoutMgr.isVisible("slot1")) {
            let B = this.layoutBottom();
            if (pointInRect(x, y, B.x, B.y, B.w, B.h)) return this.bottomDown(x, y, B);
        }
        return false;
    }
}
