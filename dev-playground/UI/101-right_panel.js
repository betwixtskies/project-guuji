
class RightPanel {
    constructor() {
        this.x = 0; this.y = 0; this.w = 0; this.h = 0;
        this.seek = new Slider(0, 0, 100, 16);
        this.seekArea = null;
        this.rgInfo = "Album: -- dB | Track: -- dB";
        this.marqueeRects = [];
        this.infoRect = null;
        this._iTimer = null;
        this.artistRect = null;
        this.albumRect = null;
		this.pressIdx = -1;
    }
    repaintControls() {
        let L = this.layout();
        Paint.rect(L.cx - 4, L.ctrlY - 4, L.bw * 5 + L.bgap * 4 + 8, L.bh + 8);
    }
    flashBtn(n) { this.pressIdx = n; this.repaintControlsNow(); }
    release() { if (this.pressIdx >= 0) { this.pressIdx = -1; this.repaintControlsNow(); } }
    repaintControlsNow() { let L = this.layout(); Paint.rect(L.cx - 4, L.ctrlY - 4, L.bw * 5 + L.bgap * 4 + 8, L.bh + 8, true); }
    repaintAll() {
        let a = LayoutMgr.box("albumart"), b = LayoutMgr.box("nowplaying");
        if (LayoutMgr.isVisible("albumart")) Paint.rect(a.x - 4, a.y - 4, a.w + 8, a.h + 8);
        if (LayoutMgr.isVisible("nowplaying")) Paint.rect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
    }
    ensureInfoTimer(fading) {
        if (this._iTimer || typeof setInterval !== "function") return;
        if (!fading && this.marqueeRects.length === 0) return;
        this._iTimer = setInterval(() => {
            let fadingNow = (Date.now() - AppState.trackChangeTime) < 560;
            if (!fadingNow && this.marqueeRects.length === 0) { clearInterval(this._iTimer); this._iTimer = null; return; }
            if (AppState.terminalOpen || !this.infoRect) return;
            let r = this.infoRect;
            Paint.rect(r.x, r.y, r.w, r.h);
        }, Paint.pace(UiFps.ms()));
    }
    layout() {
        let A = LayoutMgr.box("albumart"), N = LayoutMgr.box("nowplaying");
        let artSize = Math.max(32, Math.min(A.w, A.h));
        let artX = A.x + Math.round((A.w - artSize) / 2);
        let artY = A.y + Math.round((A.h - artSize) / 2);
        let infoX = N.x, infoY = N.y, infoW = N.w, infoH = N.h;
        let padB = infoH < 120 ? 6 : 12;
        let bw = Math.min(32, Math.max(20, Math.floor((infoW - 28) / 5))), bh = infoH < 110 ? 24 : 28, bgap = 4;
        let ctrlY = infoY + infoH - padB - bh;
        let seekY = ctrlY - (infoH < 120 ? 8 : 12) - 16;
        let totalBtnW = bw * 5 + bgap * 4;
        let cx = infoX + Math.round((infoW - totalBtnW) / 2);

        this.seek.x = infoX + 54;
        this.seek.y = seekY;
        this.seek.w = Math.max(20, infoW - 108);
        this.seek.h = 16;
        this.seekArea = { x: infoX, y: seekY - 2, w: infoW, h: 20 };

        return { p: 10, A: A, artX: artX, artY: artY, artSize: artSize,
                 infoX: infoX, infoY: infoY, infoW: infoW, infoH: infoH,
                 bw: bw, bh: bh, bgap: bgap, ctrlY: ctrlY, seekY: seekY, cx: cx };
    }
    updateMetadata() {
        if (fb.IsPlaying) {
            let metadb = fb.GetNowPlaying();
            if (metadb) {
                let alg = TF.albumGain.EvalWithMetadb(metadb);
                let trg = TF.trackGain.EvalWithMetadb(metadb);
                this.rgInfo = "Album RG: " + (alg || "None") + " | Track RG: " + (trg || "None");
                requestNowPlayingArt(metadb);
            }
        } else {
            this.rgInfo = "Album: -- dB | Track: -- dB";
            AppState.art = null;
            AppState.artPath = "";
        }
    }
    draw(gr) {
        if (LayoutMgr.isVisible("albumart")) this.drawArt(gr);
        if (LayoutMgr.isVisible("nowplaying")) this.drawInfo(gr);
    }
    drawArt(gr) {
        let c = AppState.colors, L = this.layout(), A = L.A, mode = LayoutMgr.getMode("albumart");
        let ax = mode === "fill" ? A.x : L.artX, ay = mode === "fill" ? A.y : L.artY;
        let aw = mode === "fill" ? A.w : L.artSize, ah = mode === "fill" ? A.h : L.artSize;
        if (aw < 20 || ah < 20) return;
        if (LayoutMgr.isFloating("albumart")) gr.FillSolidRect(ax, ay, aw, ah, withAlpha(c.bg, 236));
        if (AppState.art) {
            if (mode === "fill") drawArtFill(gr, AppState.art, ax, ay, aw, ah);
            else if (mode === "circle") {
                let sc = npArtScaled(AppState.art, Math.round(aw));
                if (sc) drawRoundedImage(gr, sc, ax, ay, aw, ah, Math.floor(aw / 2), 255);
                else drawArtFill(gr, AppState.art, ax, ay, aw, ah);
            } else {
                let s = Math.round(aw), sc = npArtScaled(AppState.art, s);
                if (sc) gr.DrawImage(sc, ax, ay, s, s, 0, 0, s, s, 0, 255);
                else drawArtFill(gr, AppState.art, ax, ay, aw, ah);
            }
        } else {
            drawNoArtPlaceholder(gr, ax, ay, aw, ah, c, FONTS.NoteXL);
        }
        if (mode === "circle") { try { gr.SetSmoothingMode(4); gr.DrawEllipse(ax, ay, aw, ah, bdw(2), bdr()); gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("RightPanel.drawArt:11461", e); } }
        else gr.DrawRect(ax, ay, aw, ah, bdw(2), bdr());
    }
    drawInfo(gr) { //
        let c = AppState.colors;
        let L = this.layout();
        if (L.infoW < 60 || L.infoH < 50) return;
        let flt = LayoutMgr.isFloating("nowplaying");
        roundBox(gr, L.infoX, L.infoY, L.infoW, L.infoH, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), c.border, 2);
        drawFavHeart(gr, L, c);
        drawQueueBtn(gr, L, c);

        let npMode = LayoutMgr.getMode("nowplaying");
        let playing = fb.IsPlaying;
        let title = playing ? TF.title.Eval() : "No Track Playing";
        let artist = playing ? TF.artist.Eval() : "foobar2000 Audio Engine";
        let album = playing ? TF.album.Eval() : "Album";

        let tx = L.infoX + 10, tw = L.infoW - 20;
        let anim = easeOut((Date.now() - AppState.trackChangeTime) / 500);
        let opt = (key) => ({ centre: CENTRE_RIGHT_INFO, animate: true, noBg: true, steady: true, key: key, t0: AppState.trackChangeTime,
                              alpha: Math.round(255 * anim), yOff: Math.floor((1 - anim) * (1 - anim) * 8) });
        let areaTop = L.infoY + 8, areaBot = L.seekY - 8, areaH = Math.max(14, areaBot - areaTop);
        let qBtn = queueBtnRect(L), hBtn = favHeartRect(L);
        let btnTop = Math.min(qBtn.y, hBtn.y), btnBot = Math.max(qBtn.y + qBtn.h, hBtn.y + hBtn.h), btnLeft = Math.min(qBtn.x, hBtn.x);
		let ts = g => TextScale.get(g);
		let all = [
			[title, FONTS.InfoTitle, c.accent, fitH("InfoTitle", 38, 6), "t"],
			[artist, FONTS.InfoArtist, c.text, fitH("InfoArtist", 30, 5), "a"],
			[album, FONTS.InfoAlbum, mixCol(c.text, c.textSub, 0.35), fitH("InfoAlbum", 26, 5), "b"],
			[this.rgInfo, FONTS.InfoMeta, c.gold, fitH("InfoMeta", 24, 4), "g"]
		];
		let want = npMode === "controls" ? 1 : (npMode === "compact" ? 2 : 4);
		let gapOf = 2;
		let fits = n => { let t = 0; for (let i = 0; i < n; i++) t += all[i][3] + (i < n - 1 ? gapOf : 0); return t <= areaH; };
		while (want > 1 && !fits(want)) want--;
		let wantH = 0; for (let i = 0; i < want; i++) wantH += all[i][3] + (i < want - 1 ? gapOf : 0);
		let lowered = false, lowTop = Math.max(areaTop, btnBot + 4);
		if (lowTop > areaTop && areaBot - lowTop >= wantH) { areaTop = lowTop; areaH = areaBot - areaTop; lowered = true; }
		let infoRows = all.slice(0, want), gaps = [gapOf, gapOf, gapOf];
		let total = 0;
		infoRows.forEach(r => total += r[3]);
		total += gapOf * (infoRows.length - 1);
		if (total > areaH) {
			let k = areaH / total;
			infoRows.forEach(r => r[3] = Math.max(8, Math.floor(r[3] * k)));
			total = 0; infoRows.forEach(r => total += r[3]);
			total += gapOf * (infoRows.length - 1);
		} //
        let ty = areaTop + Math.max(0, Math.round((areaH - total) / 2));
        this.marqueeRects = [];
        this.artistRect = null;
        this.albumRect = null;
        let yy = ty;
        for (let n = 0; n < infoRows.length; n++) {
            let r = infoRows[n];
            let rx0 = tx, rw0 = tw;
            if (!lowered && yy < btnBot + 2 && yy + r[3] > btnTop - 2) {
                let m = Math.max(10, L.infoX + L.infoW - btnLeft + 8);
                rw0 = Math.max(60, L.infoW - 2 * m); rx0 = L.infoX + Math.round((L.infoW - rw0) / 2);
            }
            if (drawLabel(gr, r[0], r[1], r[2], rx0, yy, rw0, r[3], opt(r[4]))) this.marqueeRects.push({ x: rx0, y: yy, w: rw0, h: r[3] });
            if (n === 1) this.artistRect = { x: rx0, y: yy, w: rw0, h: r[3] };
            if (n === 2) this.albumRect  = { x: rx0, y: yy, w: rw0, h: r[3] };
            yy += r[3] + (gaps[n] || 0);
        }
        this.infoRect = { x: tx, y: ty - 6, w: tw, h: total + 12 };
        if (!AppState.offscreenRender) this.ensureInfoTimer(anim < 1);

        let t1 = formatTime(fb.PlaybackTime);
        let t2 = fb.PlaybackLength > 0 ? "-" + formatTime(fb.PlaybackLength - fb.PlaybackTime) : "00:00";
        gr.DrawString(t1, FONTS.Small, c.textSub, L.infoX + 8, L.seekY, 44, 16, DT_CC);
        this.seek.draw(gr);
        gr.DrawString(t2, FONTS.Small, c.textSub, L.infoX + L.infoW - 52, L.seekY, 44, 16, DT_CC);

        let step = L.bw + L.bgap;
        let bw = L.bw, bh = L.bh, y = L.ctrlY;
        let isPlaying = playing && !fb.IsPaused;
        let press = n => { if (this.pressIdx === n) gr.FillSolidRect(L.cx + step * n, y, bw, bh, COL_ACTIVE); };

        press(0);
        gr.DrawRect(L.cx, y, bw, bh, 1, c.border);
        gr.DrawString(ICONS.stop, FONTS.Icon, c.toriiRed, L.cx, y, bw, bh, DT_CC);

        press(1);
        gr.DrawRect(L.cx + step, y, bw, bh, 1, c.border);
        gr.DrawString(ICONS.prev, FONTS.Icon, c.text, L.cx + step, y, bw, bh, DT_CC);

        let px = L.cx + step * 2;
        gr.FillSolidRect(px, y, bw, bh, this.pressIdx === 2 ? c.accentHover : c.accent);
        if (isPlaying) {
            let gx = Math.round(px + bw / 2 - 5), gy = Math.round(y + (bh - 12) / 2);
            gr.FillSolidRect(gx, gy, 4, 12, c.bg);
            gr.FillSolidRect(gx + 6, gy, 4, 12, c.bg);
        } else {
            gr.DrawString(ICONS.play, FONTS.Icon, c.bg, px, y, bw, bh, DT_CC);
        }

        press(3);
        gr.DrawRect(L.cx + step * 3, y, bw, bh, 1, c.border);
        gr.DrawString(ICONS.next, FONTS.Icon, c.text, L.cx + step * 3, y, bw, bh, DT_CC);

        let order = getPlaybackOrder();
        let loopOn = order !== 0;
        press(4);
        gr.DrawRect(L.cx + step * 4, y, bw, bh, 1, loopOn ? c.accent : c.border);
        gr.DrawString(loopButtonText(order), FONTS.Icon, loopOn ? c.accent : c.textSub, L.cx + step * 4, y, bw, bh, DT_CC);
    }
    checkDown(x, y) {
        let L = this.layout();
        if (!LayoutMgr.isVisible("nowplaying") || !pointInRect(x, y, L.infoX, L.infoY, L.infoW, L.infoH)) return false;
        let qr = queueBtnRect(L);
        if (pointInRect(x, y, qr.x, qr.y, qr.w, qr.h)) { openQueue(); return true; }
        let hr = favHeartRect(L);
        if (fb.IsPlaying && pointInRect(x, y, hr.x, hr.y, hr.w, hr.h)) {
            Favs.toggleNowPlaying();
            Paint.rect(hr.x - 4, hr.y - 4, hr.w + 8, hr.h + 8);
            return true;
        }
        if (this.seek.checkDown(x, y)) return true;

        if (fb.IsPlaying) {
            if (this.artistRect && pointInRect(x, y, this.artistRect.x, this.artistRect.y, this.artistRect.w, this.artistRect.h)) {
                let artist = TF.albumArtist.Eval() || TF.artist.Eval();
                if (artist) { mainApp.center.drillToArtist(artist); return true; }
            }
            if (this.albumRect && pointInRect(x, y, this.albumRect.x, this.albumRect.y, this.albumRect.w, this.albumRect.h)) {
                let album = TF.album.Eval();
                let albumArtist = TF.albumArtist.Eval() || TF.artist.Eval();
                if (album) { mainApp.center.drillToAlbum(albumArtist, album); return true; }
            }
        }

        if (y >= L.ctrlY && y <= L.ctrlY + L.bh) {
            let step = L.bw + L.bgap;
            if (pointInRect(x, y, L.cx, L.ctrlY, L.bw, L.bh)) { this.flashBtn(0); fb.Stop(); return true; }
            if (pointInRect(x, y, L.cx + step, L.ctrlY, L.bw, L.bh)) { this.flashBtn(1); fb.Prev(); return true; }
            if (pointInRect(x, y, L.cx + step * 2, L.ctrlY, L.bw, L.bh)) { this.flashBtn(2); fb.PlayOrPause(); return true; }
            if (pointInRect(x, y, L.cx + step * 3, L.ctrlY, L.bw, L.bh)) { this.flashBtn(3); fb.Next(); return true; }
            if (pointInRect(x, y, L.cx + step * 4, L.ctrlY, L.bw, L.bh)) {
                setPlaybackOrder(nextPlaybackOrder(getPlaybackOrder()));
                this.flashBtn(4);
                return true;
            }
        }
        return false;
    }
}
