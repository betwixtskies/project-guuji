class CentrePanel {
    constructor() {
        this.lsvSel = new Set(); this.anchor = -1; this.dragCand = null; this.collapseOnUp = -1;
        this.x = 0; this.y = 0; this.w = 0; this.h = 0;
        this.tabs = [
            { id: 0, text: "Album Artists" },
            { id: 1, text: "Albums" },
            { id: 2, text: "Song Titles" }
        ];
        this.scroll = new Scrollbar(0, 0, 14, 0);
        this.scroll.classic = false;
		this.scroll.repaintFn = () => { let R = LayoutMgr.box("browser"); Paint.rect(R.x - 4, R.y - 4, R.w + 20, R.h + 8); };
        this.displayItems = null;
        this.rows = [];
        this.groups = [];
        this.searchBox = new SearchBox(0, 0, 0, 0);
        this.drillStack = [];
		this.sortCol = ListCols.sortFromProp(window.GetProperty("Sort.Col", ""));
		this.sortAsc = !!window.GetProperty("Sort.Asc", true);
        this._filterDebounce = null;
        this._autoRefresh = null;
        this.hoverKey = null;
        this.hoverT0 = 0;
        this.marqueeRects = [];
        this._mTimer = null;
        this._keepDrill = false;
        this.exp = null;
    }

	
	layout() {
        let B = LayoutMgr.box("browser"), T = LayoutMgr.box("tabs"), S = LayoutMgr.box("search");
        let gap = 10;
        let isProtected = isProtectedPlaylist(plman.ActivePlaylist);
        let tabVis = LayoutMgr.isVisible("tabs") && (isProtected || LayoutMgr.getMode("tabs") === "always");
        let tabH = tabVis ? T.h : 0;
        let mode = this.effectiveMode();
        let hasDrill = isProtected && this.drillStack.length > 0;
        let breadcrumbH = hasDrill ? 30 : 0;
        let bodyY = B.y + breadcrumbH;
        let bodyBottom = B.y + B.h;
        let sbW = 16;
        let L = {
            B: B, T: T, S: S, padding: gap, tabH: tabH, searchH: S.h, searchY: S.y,
            mode: mode, hasDrill: hasDrill, breadcrumbH: breadcrumbH,
            crumbY: B.y,
            bodyY: bodyY, bodyBottom: bodyBottom,
            listX: B.x,
            listW: Math.max(1, B.w - sbW - 4),
            sbX: B.x + B.w - sbW,
            gap: gap
        };
        if (mode === 2) {
            L.headerH = fitH("ListHead", 24, 4);
            L.listY = bodyY + L.headerH + 4;
            L.rowH = fitH("ListTitle", 32, 12);
        } else {
            let minCard = 130;
            L.cols = Math.max(1, Math.floor((L.listW + gap) / (minCard + gap)));
            L.cardW = Math.max(8, Math.floor((L.listW - gap * (L.cols - 1)) / L.cols));
            L.lblH = fitH("CardName", 20, 0);
            L.rowH = L.cardW + 6 + L.lblH * 2;
            L.listY = bodyY;
        }
        L.listH = Math.max(0, bodyBottom - L.listY);
        return L;
    }
    hit(x, y, L) {
        if (x < L.listX || x > L.listX + L.listW) return null;
        if (y < L.listY || y > L.bodyBottom) return null;
        let rowPos = this.scroll.pos + (y - L.listY) / L.rowH;
        let row = Math.floor(rowPos);
        if (row < 0) return null;
        if (L.mode === 2) {
            if (row >= this.rows.length) return null;
            return { type: 'row', index: row };
        }
        let within = (rowPos - row) * L.rowH;
        let m = this.vmap(row); if (m.panel) return { type: 'panel' }; row = m.g;
        if (within > L.cardW + 4 + L.lblH * 2) return null;
        let relX = x - L.listX;
        let col = Math.floor(relX / (L.cardW + L.gap));
        if (col < 0 || col >= L.cols) return null;
        if (relX - col * (L.cardW + L.gap) > L.cardW) return null;
        let idx = row * L.cols + col;
        if (idx >= this.groups.length) return null;
        return { type: 'card', index: idx };
    }

    expSync(L) {
        let e = this.exp;
        if (!e) return null;
        if (L.mode !== 1 || e.idx >= this.groups.length) { this.exp = null; return null; }
        e.row = Math.floor(e.idx / L.cols);
        e.th = fitH("ListCell", 22, 6); e.head = 44;
        e.nc = L.listW >= 620 ? 2 : 1;
        let need = e.head + Math.ceil(e.tracks.length / e.nc) * e.th + 16;
        let cap = Math.max(L.rowH * 2, Math.floor(L.listH * 0.8));
        e.k = Math.max(2, Math.ceil(Math.min(need, cap) / L.rowH));
        e.perCol = Math.max(1, Math.floor((e.k * L.rowH - e.head - 12) / e.th));
        e.maxOff = Math.max(0, Math.ceil(e.tracks.length / e.nc) - e.perCol);
        e.off = Math.min(e.off, e.maxOff);
        return e;
    }
    expRowsTotal(L) { return Math.ceil(this.groups.length / L.cols) + (this.exp ? this.exp.k : 0); }
    vmap(vr) { let e = this.exp; if (!e || vr <= e.row) return { g: vr }; if (vr <= e.row + e.k) return { panel: true }; return { g: vr - e.k }; }
    g2v(r) { let e = this.exp; return (e && r > e.row) ? r + e.k : r; }
    expGeom(L) {
        let e = this.exp; if (!e) return null;
        let x = L.listX, w = L.listW, y = L.listY + Math.round((e.row + 1 - this.scroll.pos) * L.rowH), h = e.k * L.rowH - 6;
        let by = y + 10, bh = 24, rx = x + w - 8;
        let close = { x: rx - 24, y: by, w: 24, h: bh }, open = { x: close.x - 6 - 56, y: by, w: 56, h: bh };
        let queue = { x: open.x - 6 - 60, y: by, w: 60, h: bh }, play = { x: queue.x - 6 - 52, y: by, w: 52, h: bh };
        return { x: x, y: y, w: w, h: h, close: close, open: open, queue: queue, play: play, titleW: Math.max(40, play.x - x - 20) };
    }
    toggleExpand(idx) {
        if (this.exp && this.exp.idx === idx) { this.exp = null; Paint.all(); return; }
        let L = this.layout(), g = this.groups[idx], tracks = [], secs = 0;
        for (let i = 0; i < g.count; i++) {
            let h = this.displayHandle(g.startIndex + i);
            secs += h.Length || 0;
            tracks.push({ handle: h, key: h.Path + "|" + h.SubSong, title: TF.title.EvalWithMetadb(h), len: TF.length.EvalWithMetadb(h),
                          d: numericTag(TF.discNumber, h), n: numericTag(TF.trackNumber, h) });
        }
        let multi = tracks.some(t => t.d > 1);
        tracks.forEach(t => { t.no = (multi ? (t.d || 1) + "-" : "") + (t.n > 0 ? (t.n < 10 ? "0" + t.n : t.n) : "--"); });
        let year = TF.year.EvalWithMetadb(tracks[0].handle);
        this.exp = { idx: idx, tracks: tracks, off: 0, row: 0, k: 2, hover: -1,
                     sub: [g.artist, year, g.count + (g.count === 1 ? " track" : " tracks"), formatTime(secs)].filter(Boolean).join("  \u2022  ") };
        let e = this.expSync(L);
        this.scroll.total = this.expRowsTotal(L); this.scroll.visible = L.listH / Math.max(1, L.rowH); this.scroll.clamp();
        this.scroll.pos = Math.min(e.row, Math.max(this.scroll.pos, e.row + 1 + e.k - this.scroll.visible));
        Paint.all();
    }
    drawExpand(g, L, ox, oy) {
        let e = this.exp, G = this.expGeom(L), c = AppState.colors;
        if (!e || !G || G.y + G.h < L.listY || G.y > L.bodyBottom) return;
        let X = G.x - ox, Y = G.y - oy;
        roundBox(g, X, Y, G.w, G.h, 10, withAlpha(c.accent, 22), UI.hair());
        let gr0 = this.groups[e.idx];
        g.GdiDrawText(gr0.name, FONTS.Bold, c.accent, X + 12, Y + 4, G.titleW, 20, DT_ELLIPSIS_VCENTER);
        g.GdiDrawText(e.sub, FONTS.Small, c.textSub, X + 12, Y + 24, G.titleW, 16, DT_ELLIPSIS_VCENTER);
        [["play", "\u25B6 Play"], ["queue", "+ Queue"], ["open", "Open"], ["close", "\u00D7"]].forEach(b => {
            let r = G[b[0]];
            UI.pill(g, r.x - ox, r.y - oy, r.w, r.h, 7, "idle");
            g.GdiDrawText(b[1], FONTS.Small, c.accent, r.x - ox, r.y - oy, r.w, r.h, DT_CENTRE_ELLIPSIS);
        });
        let colW = Math.floor((G.w - 24 - (e.nc - 1) * 16) / e.nc), np = nowPlayingHandle(), npk = np ? np.Path + "|" + np.SubSong : "";
        for (let r = 0; r < e.perCol; r++) for (let q = 0; q < e.nc; q++) {
            let i = (e.off + r) * e.nc + q;
            if (i >= e.tracks.length) break;
            let t = e.tracks[i], tx = X + 12 + q * (colW + 16), ty = Y + e.head + r * e.th, on = t.key === npk;
            if (on) g.FillSolidRect(tx - 4, ty, colW + 8, e.th, COL_ACTIVE);
            else if (e.hover === i) g.FillSolidRect(tx - 4, ty, colW + 8, e.th, UI.hover());
            g.GdiDrawText(t.no, FONTS.ListCell, c.textSub, tx, ty, 36, e.th, DT_ELLIPSIS_VCENTER);
            g.GdiDrawText(t.title, FONTS.ListCell, on ? c.accent : c.text, tx + 40, ty, colW - 40 - 54, e.th, DT_ELLIPSIS_VCENTER);
            g.GdiDrawText(t.len, FONTS.ListCell, c.textSub, tx + colW - 50, ty, 50, e.th, DT_ELLIPSIS_VCENTER | 2);
        }
        if (e.maxOff > 0) {
            let trk = e.k * L.rowH - e.head - 16, hh = Math.max(14, Math.round(trk * e.perCol / (e.perCol + e.maxOff)));
            g.FillSolidRect(X + G.w - 6, Y + e.head + Math.round((trk - hh) * e.off / e.maxOff), 3, hh, c.scrollbar);
        }
    }
    crumbBtns(L) {
        let f = this.currentFilter();
        if (!L.hasDrill || !f || f.type !== 'albumSongs') return null;
        let h = 22, y = L.crumbY + Math.round((L.breadcrumbH - h) / 2), re = L.listX + L.listW;
        let queue = { x: re - 70, y: y, w: 70, h: h };
        let play = { x: queue.x - 6 - 60, y: y, w: 60, h: h };
        return { play: play, queue: queue };
    }
    expDown(x, y, G) {
        let e = this.exp, hit = r => pointInRect(x, y, r.x, r.y, r.w, r.h), g = this.groups[e.idx];
        if (hit(G.close)) { this.exp = null; Paint.all(); return true; }
        if (hit(G.play)) { playQueueFrom(e.tracks, 0); return true; }
        if (hit(G.queue)) {
            let hl = fb.CreateHandleList(); e.tracks.forEach(t => hl.Add(t.handle));
            mainApp.left.flash("Added to queue: " + QueueMgr.add(hl, false) + " tracks"); return true;
        }
        if (hit(G.open)) { this.pushDrill({ type: 'albumSongs', artist: g.artist, album: g.name, renderMode: 2 }); return true; }
        let colW = Math.floor((G.w - 24 - (e.nc - 1) * 16) / e.nc);
        let r = Math.floor((y - G.y - e.head) / e.th), q = Math.floor((x - G.x - 12) / (colW + 16));
        if (r >= 0 && r < e.perCol && q >= 0 && q < e.nc) { let i = (e.off + r) * e.nc + q; if (i < e.tracks.length) playQueueFrom(e.tracks, i); }
        return true;
    }

    effectiveMode() {
        if (!isProtectedPlaylist(plman.ActivePlaylist)) return 2;
        if (this.drillStack.length > 0) return this.drillStack[this.drillStack.length - 1].renderMode;
        let pm = LayoutMgr.getMode("browser");
        if (pm === "artists") return 0;
        if (pm === "albums") return 1;
        if (pm === "songs") return 2;
        return AppState.viewMode;
    }
    currentFilter() {
        return this.drillStack.length > 0 ? this.drillStack[this.drillStack.length - 1] : null;
    }
    cols(L) {
        L = L || this.layout();
        return ListCols.layout(L.listW, !isProtectedPlaylist(plman.ActivePlaylist), TextScale.get("songs"));
    }
    allowSort() {
        return isProtectedPlaylist(plman.ActivePlaylist) && this.drillStack.length === 0;
    }
	saveSort() { try { window.SetProperty("Sort.Col", this.sortCol); window.SetProperty("Sort.Asc", this.sortAsc); } catch (e) { ErrLog.note("CentrePanel.saveSort:10481", e); } }
	resetSort() { this.sortCol = "title"; this.sortAsc = true; this.saveSort(); }
    pushDrill(entry) {
        entry.back = this.scroll.pos;
        this.drillStack.push(entry);
        this.scroll.pos = 0;

        this.updateList();
        Paint.all();
    }
    popDrill() {
        let gone = this.drillStack.pop();
        this.updateList();
        this.scroll.pos = (gone && gone.back) || 0;
        Paint.all();
    }
    resetToTab(mode) {
        this.drillStack = [];
        AppState.viewMode = mode;
        window.SetProperty("View.Mode", mode);
        this.scroll.pos = 0;
        this.updateList();
        Paint.all();
    }
    clearFilters() {
        this.drillStack = [];
    }
	toggleSort(col) {
		if (!isProtectedPlaylist(plman.ActivePlaylist)) return;
		if (this.drillStack.length > 0) return;
		if (this.sortCol !== col) { this.sortCol = col; this.sortAsc = true; this.saveSort(); }
		else if (this.sortAsc) { this.sortAsc = false; this.saveSort(); }
		else { this.resetSort(); }
		this.scroll.pos = 0;
		this.updateList();
		Paint.all();
	}
    setSort(col, asc) {
        this.sortCol = col;
        this.sortAsc = asc;
		this.saveSort();
        this.scroll.pos = 0;
        this.updateList();
        Paint.all();
    }
    userPl() { let pc = plman.ActivePlaylist; return pc >= 0 && !isProtectedPlaylist(pc); }
	suPl() { let pc = plman.ActivePlaylist; return pc >= 0 && isProtectedPlaylist(pc) && SuTools.canEditProtected(); }
    isSel(r) {
        if (this.userPl()) { try { return plman.IsPlaylistItemSelected(plman.ActivePlaylist, r.pos - 1); } catch (e) { ErrLog.note("CentrePanel.isSel:10529", e); return false; } }
        return this.lsvSel.has(r.key);
    }
    setSel(r, on) {
        if (this.userPl()) { try { plman.SetPlaylistSelectionSingle(plman.ActivePlaylist, r.pos - 1, on); } catch (e) { ErrLog.note("CentrePanel.setSel:10533", e); } }
        else if (on) this.lsvSel.add(r.key); else this.lsvSel.delete(r.key);
    }
    clearSel() {
        let pc = plman.ActivePlaylist;
        if (pc >= 0) { try { plman.ClearPlaylistSelection(pc); } catch (e) { ErrLog.note("CentrePanel.clearSel:10538", e); } }
        this.lsvSel.clear();
    }
    selectedRows() { return this.rows.filter(r => this.isSel(r)); }
    realIndex(r) {
        let pc = plman.ActivePlaylist;
        if (pc < 0) return -1;
        return isProtectedPlaylist(pc) ? plman.GetPlaylistItems(pc).Find(r.handle) : r.pos - 1;
    }
    repaintList() { let L = this.layout(); Paint.rect(L.listX, L.listY, L.listW + 20, Math.max(1, L.listH)); }
	syncNative(rows) {
		let pc = plman.ActivePlaylist;
		plman.ClearPlaylistSelection(pc);
		if (isProtectedPlaylist(pc)) {   // rows there are sorted views, so map by handle? yes
			let all = plman.GetPlaylistItems(pc), idx = [];
			rows.forEach(r => { let i = all.Find(r.handle); if (i >= 0) idx.push(i); });
			if (idx.length) plman.SetPlaylistSelection(pc, idx, true);
			return;
		}
		rows.forEach(r => plman.SetPlaylistSelectionSingle(pc, r.pos - 1, true));
	}
    rowDown(i, x, y) {
        let ctrl = utils.IsKeyPressed(17), shift = utils.IsKeyPressed(16);
        let r = this.rows[i];
        this.dragCand = null; this.collapseOnUp = -1;
        if (shift && this.anchor >= 0 && this.anchor < this.rows.length) {
            if (!ctrl) this.clearSel();
            for (let k = Math.min(this.anchor, i); k <= Math.max(this.anchor, i); k++) this.setSel(this.rows[k], true);
        } else if (ctrl) {
            this.setSel(r, !this.isSel(r));
            this.anchor = i;
        } else if (this.isSel(r)) {
            this.collapseOnUp = i; // may be a drag of the whole selection...........
            this.dragCand = { x: x, y: y, active: false };
        } else {
            this.clearSel(); this.setSel(r, true); this.anchor = i;
            this.dragCand = { x: x, y: y, active: false };
        }
        this.repaintList();
    }
    dragMove(x, y) {
        let d = this.dragCand;
        if (!d) return false;
        if (!utils.IsKeyPressed(1)) { this.dragCand = null; AppState.dnd = null; Paint.all(); return false; }
        if (!d.active) {
            if (Math.abs(x - d.x) < 6 && Math.abs(y - d.y) < 6) return true;
            let rows = this.selectedRows();
            if (!rows.length) { this.dragCand = null; return false; }
            d.active = true; this.collapseOnUp = -1;
            this.hoverClear();
            AppState.dnd = { active: true, handles: rows.map(r => r.handle), count: rows.length, x: x, y: y, target: -1, valid: false };
        }
        let n = AppState.dnd;
        Paint.rect(Math.max(0, n.x - 320), Math.max(0, n.y - 60), 660, 130);
        n.x = x; n.y = y;
        let tgt = mainApp.left.playlistAt(x, y), changed = tgt !== n.target;
        n.target = tgt;
        n.valid = tgt >= 0 && tgt !== plman.ActivePlaylist && !isLockedPlaylist(tgt);
        Paint.rect(Math.max(0, x - 320), Math.max(0, y - 60), 660, 130);
        if (changed) { let P = mainApp.left; Paint.rect(P.x, P.y, P.w, P.h); }
        return true;
    }
    dragEnd(x, y) {
        let d = AppState.dnd, cand = this.dragCand, col = this.collapseOnUp;
        this.dragCand = null; this.collapseOnUp = -1;
        if (d && d.active) {
            AppState.dnd = null;
            let tgt = mainApp.left.playlistAt(x, y);
            if (tgt >= 0 && tgt !== plman.ActivePlaylist) {
                let nm = plman.GetPlaylistName(tgt);
                if (isLockedPlaylist(tgt)) mainApp.left.flash('"' + nm + '" is locked.');
                else {
                    let list = fb.CreateHandleList();
                    d.handles.forEach(h => list.Add(h));
                    plman.InsertPlaylistItems(tgt, plman.PlaylistItemCount(tgt), list);
                    mainApp.left.flash("Added " + d.count + (d.count === 1 ? " track" : " tracks") + ' to "' + nm + '"');
                }
            }
            Paint.all();
            return;
        }
        if (cand && col >= 0 && col < this.rows.length) {
            this.clearSel(); this.setSel(this.rows[col], true); this.anchor = col; this.repaintList();
        }
    }
    dblClick(x, y) {
        if (this._skipDbl) { this._skipDbl = false; return false; }
        let L = this.layout(), hit = this.hit(x, y, L);
        if (!hit || hit.type !== 'row') return false;
        this.dragCand = null;
        let pc = plman.ActivePlaylist, idx = this.realIndex(this.rows[hit.index]);
        if (pc >= 0 && idx >= 0) {
            if (isProtectedPlaylist(pc) || this.searchBox.text.length > 0) playQueueFrom(this.rows, hit.index);
            else if (isQueuePlaylist(pc)) QueueMgr.playAt(idx);
            else plman.ExecutePlaylistDefaultAction(pc, idx);
        }
        return true;
    }
	deleteSelected() {
		let pc = plman.ActivePlaylist;
		if (!this.userPl() && !this.suPl()) return;
		if (isLockedPlaylist(pc)) { mainApp.left.flash('"' + plman.GetPlaylistName(pc) + '" is locked. Unlock it first.'); return; }
		let rows = this.selectedRows();
		if (!rows.length) return;
		this.syncNative(rows);
		plman.RemovePlaylistSelection(pc);
		this.anchor = -1; this.lsvSel.clear();
		mainApp.left.flash("Removed " + rows.length + (rows.length === 1 ? " track" : " tracks") + " from the playlist (files untouched" + (Root.on ? "; Shift+Del deletes files" : "") + ")");
	}
    moveSelected(dir) {
        let pc = plman.ActivePlaylist;
        if (!this.userPl() || isLockedPlaylist(pc)) return;
        if (this.searchBox.text.length > 0) { mainApp.left.flash("Clear the search box before moving tracks."); return; }
        let rows = this.selectedRows();
        if (!rows.length) return;
        let lo = rows[0].pos - 1, hi = rows[rows.length - 1].pos - 1;
        if ((dir < 0 && lo <= 0) || (dir > 0 && hi >= plman.PlaylistItemCount(pc) - 1)) return;
        this.syncNative(rows);
        plman.MovePlaylistSelection(pc, dir);
        this.updateList();
        Paint.all();
    }
    keyDown(vkey) {
        if (this.effectiveMode() !== 2) return false;
        let ctrl = utils.IsKeyPressed(17);
		if (vkey === 46 && Root.on && utils.IsKeyPressed(16)) {
				let rs = this.selectedRows();
				if (rs.length) { let hl = fb.CreateHandleList(); rs.forEach(r => hl.Add(r.handle)); SuTools.deleteFlow(hl, false); }
				return true;
			}
        if (vkey === 46) { this.deleteSelected(); return true; }
        if (vkey === 27) { this.clearSel(); this.repaintList(); return true; }
        if (ctrl && vkey === 65) { this.rows.forEach(r => this.setSel(r, true)); this.repaintList(); return true; }
        if (ctrl && (vkey === 38 || vkey === 40)) { this.moveSelected(vkey === 38 ? -1 : 1); return true; }
        return false;
    }
    requestFilterUpdate() {
        if (typeof setTimeout === "function") {
            if (this._filterDebounce) clearTimeout(this._filterDebounce);
            this._filterDebounce = setTimeout(() => {
                this._filterDebounce = null;
                this.scroll.pos = 0;
                this.updateList();
                Paint.all();
            }, 120);
        } else {
            this.updateList();
        }
    }
    _drillInto(lsv, mode, entry) {
        if (lsv < 0) return false;
        AppState.viewMode = mode;
        window.SetProperty("View.Mode", mode);
        this.drillStack = [entry];
        if (plman.ActivePlaylist !== lsv) {
            this._keepDrill = true;
            try { plman.ActivePlaylist = lsv; } catch (e) { ErrLog.note("CentrePanel._drillInto:10694", e); this._keepDrill = false; return false; }
            if (this._keepDrill && typeof setTimeout === "function") setTimeout(() => { this._keepDrill = false; }, 100);
        }
        this.scroll.pos = 0;
        this.updateList();
        Paint.all();
        return true;
    }
    drillToArtist(artist) {
        if (!artist) return false;
        let lsv = findProtectedIndex();
		if (lsv < 0) { ensureProtectedPlaylist(); lsv = findProtectedIndex(); }
        if (lsv < 0) return false;
        return this._drillInto(lsv, 0, { type: 'artistAlbums', artist: artist, renderMode: 1 });
    }
    drillToAlbum(albumArtist, album) {
        if (!album) return false;
        let lsv = findProtectedIndex();
        if (lsv < 0) { ensureProtectedPlaylist(); lsv = findProtectedIndex(); }
        if (lsv < 0) return false;
        return this._drillInto(lsv, 1, { type: 'albumSongs', artist: albumArtist || "", album: album, renderMode: 2 });
    }
    getBaseItems() {
        let pc = plman.ActivePlaylist;
        if (pc < 0) return null;
        let allItems = plman.GetPlaylistItems(pc);
        let filter = this.currentFilter();
        if (!filter) return allItems;

        let filtered = fb.CreateHandleList();
        let isAlbum = filter.type === 'albumSongs';
        let arts = TF.albumArtist.EvalWithMetadbs(allItems), albs = isAlbum ? TF.album.EvalWithMetadbs(allItems) : null;
        for (let i = 0; i < arts.length; i++) {
            if (arts[i] !== filter.artist) continue;
            if (isAlbum && albs[i] !== filter.album) continue;
            filtered.Add(allItems[i]);
        }
        return filtered;
    }
    displayHandle(i) {
        let d = this.displayItems;
        return d.order ? d.src[d.order[i]] : d[i];
    }
    columnsMenu(x, y) {
        let menu = window.CreatePopupMenu(), ids = Object.keys(ListCols.on);
        ids.forEach((id, i) => { menu.AppendMenuItem(0, 1 + i, COL_BY_ID[id].label); menu.CheckMenuItem(1 + i, ListCols.on[id]); });
        menu.AppendMenuSeparator();
        menu.AppendMenuItem(0, 99, "Reset columns");
        let res = menu.TrackPopupMenu(x, y);
        if (res === 99) ListCols.reset();
        else if (res >= 1 && res <= ids.length) { let id = ids[res - 1]; ListCols.set(id, !ListCols.on[id]); }
        else return;
        if (this.sortCol && ListCols.on[this.sortCol] === false) this.resetSort();
        this.updateList();
        Paint.all();
    }
    cellText(id, r, filter) {
        if (id === "num") return String(r.pos);
        if (id === "title") return (filter && filter.type === 'albumSongs') ? this.discTrackPrefix(r) + r.title : r.title;
        if (id === "len") return r.len;
        return r[id] || "";
    }
    fillExtra(r) {
        if (ListCols.on.year && r.year === undefined) r.year = TF.year.EvalWithMetadb(r.handle) || "";
        if (ListCols.on.genre && r.genre === undefined) r.genre = TF.genre.EvalWithMetadb(r.handle) || "";
    }
    discTrackPrefix(r) {
        let t = r.track > 0 ? (r.track < 10 ? "0" + r.track : "" + r.track) : "";
        if (this.albumMultiDisc) return (r.disc > 0 ? r.disc : 1) + "-" + (t || "--") + "  ";
        return t ? t + "  " : "";
    }
    fillRow(r) {
        if (r.filled) { this.fillExtra(r); return; }
        let h = r.handle;
        r.title = TF.title.EvalWithMetadb(h);
        if (r.title.indexOf("\uFFFD") >= 0) r.title = TF.fileName.EvalWithMetadb(h);
        r.artist = TF.artist.EvalWithMetadb(h);
        r.album = TF.album.EvalWithMetadb(h);
        r.len = TF.length.EvalWithMetadb(h);
        r.lenSec = h.Length || 0;
        this.fillExtra(r);
        r.filled = true;
    }
    applySort(src) {
        let def = this.sortCol ? COL_BY_ID[this.sortCol] : null;
        if (!def || !def.sort) return;
        let key = def.sort, numeric = key === "lenSec", dir = this.sortAsc ? 1 : -1;
        let tf = { title: TF.title, artist: TF.artist, album: TF.album, year: TF.year, genre: TF.genre, lenSec: TF.lengthSec }[key];
        let vals = tf ? tf.EvalWithMetadbs(src) : null;
        let kc = new Map();
        for (let i = 0; i < this.rows.length; i++) {
            let r = this.rows[i], v = vals ? vals[r.idx] : "";
            if (numeric) { r.lenSec = parseFloat(v) || 0; continue; }
            if (key === "title" && v.indexOf("�") >= 0) v = TF.fileName.EvalWithMetadb(r.handle);
            let k = kc.get(v);
            if (k === undefined) { k = sortKey(v); kc.set(v, k); }
            r._k = k;
        }
        this.rows.sort((a, b) => {
            let r = numeric ? a.lenSec - b.lenSec : (a._k < b._k ? -1 : (a._k > b._k ? 1 : 0));
            if (r !== 0) return r * dir;
            return a.idx - b.idx;
        });
    }
    updateList() {
        this.exp = null;
        let pc = plman.ActivePlaylist;
        if (pc < 0) return;
        let isProtected = isProtectedPlaylist(pc);
        if (!isProtected && this.drillStack.length > 0) this.drillStack = [];

        this.searchBox.bad = false; let baseItems = this.getBaseItems();
        if (!baseItems) return;

        let searchedItems;
        if (this.searchBox.text.length > 0) {
            try {
                searchedItems = queryItemsSmart(baseItems, this.searchBox.text);
            } catch (e) { ErrLog.note("CentrePanel.updateList:10812", e); searchedItems = fb.CreateHandleList(); this.searchBox.bad = true; }
        } else {
            searchedItems = baseItems;
        }

        let mode = this.effectiveMode();
        let filter = this.currentFilter();
        let isAlbumTrackList = !!(filter && filter.type === 'albumSongs');

        if (mode === 2) {
            let rows = [], basePos = null, n = searchedItems.Count;
            if (!isProtected && this.searchBox.text.length > 0) {
                basePos = [];
                let bk = TF.pathSub.EvalWithMetadbs(baseItems), sk = TF.pathSub.EvalWithMetadbs(searchedItems);
                let bi = 0, bn = bk.length;
                for (let i = 0; i < n; i++) {
                    let f = bi, sv = sk[i];
                    while (f < bn && bk[f] !== sv) f++;
                    if (f < bn) { basePos.push(f + 1); bi = f + 1; }
                    else { let q = 0; try { q = baseItems.Find(searchedItems[i]) + 1; } catch (e) { ErrLog.note("CentrePanel.updateList:10831", e); } basePos.push(q); }
                }
            }
            for (let i = 0; i < n; i++) {
                let pos = (basePos && basePos[i] > 0) ? basePos[i] : i + 1;
                rows.push(new SongRow(searchedItems, i, pos));
            }
            this.albumMultiDisc = false;
            if (isProtected) {
                if (isAlbumTrackList) {
                    for (let i = 0; i < rows.length; i++) {
                        rows[i].disc = numericTag(TF.discNumber, rows[i].handle);
                        rows[i].track = numericTag(TF.trackNumber, rows[i].handle);
                    }
                    this.albumMultiDisc = rows.some(r => r.disc > 1);
                    rows.sort((a, b) => {
                        if (a.disc !== b.disc) return a.disc - b.disc;
                        if (a.track !== b.track) return a.track - b.track;
                        return a.idx - b.idx;
                    });
                }
                this.rows = rows;
                if (!isAlbumTrackList) this.applySort(searchedItems);
            } else {
                let ordered = true;
                for (let i = 1; i < rows.length; i++) { if (rows[i - 1].pos > rows[i].pos) { ordered = false; break; } }
                if (!ordered) rows.sort((a, b) => (a.pos - b.pos) || (a.idx - b.idx));
                this.rows = rows;
            }
            this.displayItems = searchedItems;
            this.groups = [];
            this.scroll.total = this.rows.length;
            return;
        }

        this.rows = [];
        let n = searchedItems.Count;
        let albums = TF.album.EvalWithMetadbs(searchedItems), artists = TF.albumArtist.EvalWithMetadbs(searchedItems);
        let discs = TF.discNumber.EvalWithMetadbs(searchedItems), tracks = TF.trackNumber.EvalWithMetadbs(searchedItems);
        let discN = new Int32Array(n), trackN = new Int32Array(n), order = new Array(n);
        for (let i = 0; i < n; i++) {
            discN[i] = parseInt(discs[i], 10) || 0;
            trackN[i] = parseInt(tracks[i], 10) || 0;
            order[i] = i;
        }

        const low = new Map();
        const lc = s => { let v = low.get(s); if (v === undefined) low.set(s, v = String(s).toLowerCase()); return v; };
        let lowArt = new Array(n), lowAlb = mode === 1 ? new Array(n) : null;
        for (let i = 0; i < n; i++) {
            lowArt[i] = lc(artists[i]);
            if (lowAlb) lowAlb[i] = lc(albums[i]);
        }
        order.sort((a, b) => {
            if (mode === 0) { let x0 = lowArt[a], y0 = lowArt[b]; if (x0 !== y0) return x0 < y0 ? -1 : 1; }
            if (mode === 1) {
                let x = lowAlb[a], y = lowAlb[b];
                if (x !== y) return x < y ? -1 : 1;
                x = lowArt[a]; y = lowArt[b];
                if (x !== y) return x < y ? -1 : 1;
                if (albums[a] !== albums[b]) return albums[a] < albums[b] ? -1 : 1;
                if (artists[a] !== artists[b]) return artists[a] < artists[b] ? -1 : 1;
            } else {
                if (artists[a] !== artists[b]) return artists[a] < artists[b] ? -1 : 1;
                if (albums[a] !== albums[b]) return albums[a] < albums[b] ? -1 : 1;
            }
            if (discN[a] !== discN[b]) return discN[a] - discN[b];
            return trackN[a] - trackN[b];
        });

        this.groups = [];

        if (mode === 1) {
            let lastKey = null, currentGroup = null;
            for (let i = 0; i < n; i++) {
                let o = order[i];
                let key = artists[o] + "\u0001" + albums[o];
                if (key !== lastKey) {
                    currentGroup = { type: 'album', name: albums[o], artist: artists[o], handle: searchedItems[o], startIndex: i, count: 1 };
                    this.groups.push(currentGroup);
                    lastKey = key;
                } else {
                    currentGroup.count++;
                }
            }
        } else {
            let lastArtist = null, currentGroup = null, artistAlbums = null;
            for (let i = 0; i < n; i++) {
                let o = order[i];
                if (artists[o] !== lastArtist) {
                    currentGroup = { type: 'artist', name: artists[o], handles: [searchedItems[o]], startIndex: i, count: 1 };
                    this.groups.push(currentGroup);
                    lastArtist = artists[o];
                    artistAlbums = {};
                    artistAlbums[albums[o]] = true;
                } else {
                    currentGroup.count++;
                    if (!artistAlbums[albums[o]] && currentGroup.handles.length < 4) {
                        currentGroup.handles.push(searchedItems[o]);
                        artistAlbums[albums[o]] = true;
                    }
                }
            }
        }

        this.displayItems = { src: searchedItems, order: order };
        let L = this.layout();
        this.scroll.total = Math.ceil(this.groups.length / L.cols);
    }
    probeAhead(L, mode) {
        if (AppState.offscreenRender || GameMode.on || AppState.artCacheBytes > AppState.artCacheMax * 0.8) return;
        let pos = this.scroll.pos;
        if (this._pPos !== undefined && pos !== this._pPos) this._pDir = pos > this._pPos ? 1 : -1;
        this._pPos = pos;
        let dir = this._pDir || 1, vis = Math.ceil(this.scroll.visible) + 1, first = Math.floor(pos), n = 0;
        let lo = dir > 0 ? first + vis : first - vis, hi = dir > 0 ? first + vis * 2 : first - 1;
        for (let r = lo; r <= hi; r++) {
            if (r < 0 || r * L.cols >= this.groups.length) continue;
            for (let c = 0; c < L.cols; c++) {
                let g = this.groups[r * L.cols + c];
                if (!g) break;
                let hs = mode === 1 ? [g.handle] : g.handles;
                for (let k = 0; k < hs.length; k++) {
                    if (n >= 6 || ArtDisk.budget <= 0) return;
                    let p = hs[k].Path;
                    if (AppState.artCache.has(p) || AppState.artPending.has(p) || AppState.artQueued.has(p)) continue;
                    requestArt(hs[k]);
                    n++;
                }
            }
        }
    }
    requestAutoRefresh() {
        if (typeof setTimeout !== "function") { this.updateList(); Paint.all(); return; }
        if (this._autoRefresh) return;
        this._autoRefresh = setTimeout(() => {
            this._autoRefresh = null;
            this.updateList();
            Paint.all();
        }, 350);
    }
    hoverMove(x, y) {
        if (this.scroll.drag) return;
        let key = null;
        let B = LayoutMgr.box("browser");
        if (!AppState.terminalOpen && LayoutMgr.isVisible("browser") && pointInRect(x, y, B.x, B.y, B.w, B.h)) {
            let L = this.layout();
            let hit = this.hit(x, y, L);
            if (hit && hit.type === 'row') {
                let cols = this.cols();
                let frac = (x - L.listX) / L.listW, col = 0;
                for (let k = 0; k < cols.length; k++) {
                    if (frac >= cols[k].from && frac < cols[k].to) { col = k; break; }
                }
                key = "r" + hit.index + ":" + col;
            } else if (hit && hit.type === 'card') {
                key = "c" + hit.index;
            }
        }
        if (key === this.hoverKey) return;
        let prevKey = this.hoverKey;
        this.hoverKey = key;
        this.hoverT0 = Date.now();
        this.marqueeRects = [];
        if (key !== null) this.startMarqueeTimer();
        let L2 = this.layout();
        this.repaintHoverKey(prevKey, L2);
        this.repaintHoverKey(key, L2);
    }
    repaintHoverKey(k, L) {
        if (k === null || k === undefined) return;
        let m = /^([rc])(\d+)/.exec(k);
        if (!m) return;
        let i = +m[2];
        if (m[1] === "r") {
            let y = Math.round(L.listY + (i - this.scroll.pos) * L.rowH);
            Paint.rect(L.listX, y, L.listW, L.rowH);
        } else {
            let r = this.g2v(Math.floor(i / L.cols)), c = i % L.cols;
            let y = Math.round(L.listY + (r - this.scroll.pos) * L.rowH);
            Paint.rect(L.listX + c * (L.cardW + L.gap), y, L.cardW, L.rowH);
        }
    }
    hoverClear() {
        if (this.hoverKey === null) return;
        this.hoverKey = null;
        this.marqueeRects = [];
        let L = this.layout();
        Paint.rect(L.listX, L.listY, L.listW, Math.max(1, L.listH));
    }
    startMarqueeTimer() {
        if (this._mTimer || typeof setInterval !== "function") return;
        this._mTimer = setInterval(() => {
            let idle = this.hoverKey === null || (this.marqueeRects.length === 0 && Date.now() - this.hoverT0 > 600);
            if (idle) { clearInterval(this._mTimer); this._mTimer = null; return; }
            if (AppState.terminalOpen) return;
            this.marqueeRects.forEach(r => Paint.rect(r.x, r.y, r.w, r.h));
        }, Paint.pace(UiFps.ms()));
    }
    cardLabel(gr, text, font, color, x, y, w, h, hot, key) {
        if (drawLabel(gr, text, font, color, x, y, w, h, { centre: CENTRE_LIST_TEXT, animate: hot && (Date.now() - AppState.lastScroll > 250), key: key, t0: this.hoverT0 })) {
            this.marqueeRects.push({ x: x, y: y, w: w, h: h });
        }
    }
	wheel(step) {
		let e = this.exp;
		if (e && e.maxOff > 0) {
			let G = this.expGeom(this.layout());
			if (G && pointInRect(mainApp.mx, mainApp.my, G.x, G.y, G.w, G.h)) { e.off = Math.max(0, Math.min(e.maxOff, e.off - Math.sign(step))); Paint.rect(G.x, G.y, G.w, G.h); return; }
		}
		this.scroll.wheel(step, this.effectiveMode() === 2 ? 3 : 1);
		if (this.hoverKey !== null) { this.hoverKey = null; this.marqueeRects = []; }
		this.scheduleHover();
	}
	scheduleHover() {
		if (typeof setTimeout !== "function") return;
		if (this._hT) clearTimeout(this._hT);
		this._hT = setTimeout(() => {
			this._hT = null;
			if (Date.now() - AppState.lastScroll < 200) { this.scheduleHover(); return; }
			this.repaintList();
			this.hoverMove(mainApp.mx, mainApp.my);
		}, 220);
	}
    draw(gr) {
        if (LayoutMgr.isVisible("browser")) this.drawBrowser(gr);
        if (LayoutMgr.isVisible("tabs")) this.drawTabs(gr);
        if (LayoutMgr.isVisible("search")) this.drawSearch(gr);
        Suggest.draw(gr, this.searchBox);
    }
    drawBrowser(gr) {
        let c = AppState.colors;
        let L = this.layout(), B = L.B;
        this.expSync(L);
        if (B.w < 40 || B.h < 40) return;
        let bw = Math.floor(B.w), bh = Math.floor(B.h);
        let flt = LayoutMgr.isFloating("browser");
        let mode = L.mode;
        let filter = this.currentFilter();
        let isProtected = isProtectedPlaylist(plman.ActivePlaylist);
        let cols = this.cols();
        let allowSort = this.allowSort();

        this.scroll.x = L.sbX;
        this.scroll.y = L.listY;
        this.scroll.h = L.listH;
        this.scroll.visible = L.listH / Math.max(1, L.rowH);
        if (mode === 2) this.scroll.total = this.rows.length;
        else this.scroll.total = this.expRowsTotal(L);
        this.scroll.clamp();

        let pc = plman.ActivePlaylist;
        let hasData = pc >= 0 && this.displayItems;
        if (!AppState.offscreenRender) { artQueueReset(); ArtDisk.budget = 8; }
        this.marqueeRects = [];

        if (!this._clipImg || this._clipW !== bw || this._clipH !== bh) {
            if (this._clipImg) { try { this._clipImg.Dispose(); } catch (e) { ErrLog.note("CentrePanel.drawBrowser:11088", e); } }
            this._clipW = bw; this._clipH = bh;
            try { this._clipImg = R.CreateImage(bw, bh); } catch (e) { ErrLog.note("CentrePanel.drawBrowser:11090", e); this._clipImg = null; }
        }
        if (this._clipG && this._clipImg) { try { this._clipImg.ReleaseGraphics(this._clipG); } catch (e) { ErrLog.note("CentrePanel.drawBrowser:11092", e); } }
		this._clipG = null;
		let g = this._clipImg ? this._clipImg.GetGraphics() : gr;
		if (this._clipImg) this._clipG = g;
        let ox = this._clipImg ? B.x : 0, oy = this._clipImg ? B.y : 0;
        if (this._clipImg) {
            if (flt) {
                g.FillSolidRect(0, 0, bw, bh, 0);
                roundBox(g, 0, 0, bw, bh, 12, withAlpha(c.bg, 238), 0);
                TextQ.apply(g, false);
            } else {
                g.FillSolidRect(0, 0, bw, bh, c.bg);
                if (BgArt.isActive()) {
                    let bg = BgArt.ensure();
                    if (bg) BgArt.blit(g, 0, 0, bw, bh, B.x, B.y);
                }
                g.FillSolidRect(0, 0, bw, bh, UI.panel());
                TextQ.apply(g, true);
            }
        }

        if (hasData && mode === 2) {
            let start = Math.floor(this.scroll.pos);
            for (let i = start; i < this.rows.length; i++) {
                let iy = Math.round(L.listY + (i - this.scroll.pos) * L.rowH);
                if (iy >= L.bodyBottom) break;
                let r = this.rows[i];
                this.fillRow(r);
                {
                    let rx = L.listX - ox + 2, rw = L.listW - 4, ry = iy - oy + 1, rh = L.rowH - 2, rr = Math.max(2, Math.min(9, Math.floor(rh / 3)));
                    let cy = Math.max(ry, L.listY - oy), cb = Math.min(ry + rh, L.listY + L.listH - oy), ch = cb - cy;
                    if (ch > 1) {
                        if (this.isSel(r)) {
                            roundBox(g, rx, cy, rw, ch, rr, COL_ACTIVE, 0);
                            let by0 = ry + Math.round(rh * 0.2), bh0 = Math.round(rh * 0.6);
                            if (by0 >= cy && by0 + bh0 <= cb) roundBox(g, rx + 3, by0, 3, bh0, 1, c.accent, 0);
                        } else if ((this.hoverKey || "").indexOf("r" + i + ":") === 0) roundBox(g, rx, cy, rw, ch, rr, UI.hover(), 0);
                        else if (i % 2 === 1) roundBox(g, rx, cy, rw, ch, rr, withAlpha(c.accent, 21), 0);
                    }
                }
                let vals = cols.map(cl => this.cellText(cl.id, r, filter));
                for (let k = 0; k < cols.length; k++) {
                    let cx = L.listX + Math.round(L.listW * cols[k].from) + 8;
                    let cw = Math.round(L.listW * (cols[k].to - cols[k].from)) - 14;
                    let hot = this.hoverKey === ("r" + i + ":" + k);
                    let isTitleCol = isProtected ? (k === 0) : (k === 1);
                    let centre = isTitleCol ? CENTRE_TITLE_COL : CENTRE_LIST_TEXT;
                    let font = isTitleCol ? FONTS.ListTitle : FONTS.ListCell;
                    let colour = isTitleCol ? c.text : c.textSub;
                    if (drawLabel(g, vals[k], font, colour, cx - ox, iy - oy, cw, L.rowH,
                                { centre: centre, animate: hot, key: "r" + k, t0: this.hoverT0 })) {
                        this.marqueeRects.push({ x: cx, y: iy, w: cw, h: L.rowH });
                    }
                }
            }
        } else if (hasData) {
            try { g.SetInterpolationMode((Date.now() - AppState.lastScroll < 250) ? 1 : 3); } catch (e) { ErrLog.note("CentrePanel.drawBrowser:11148", e); }
            if (AppState.artRes === "auto") autoArtUpdate(L.cardW);
            for (let vr = Math.floor(this.scroll.pos); ; vr++) {
                let iy = Math.round(L.listY + (vr - this.scroll.pos) * L.rowH);
                if (iy >= L.bodyBottom) break;
                let m = this.vmap(vr); if (m.panel) continue;
                let r = m.g; if (r * L.cols >= this.groups.length) break;
                for (let cIdx = 0; cIdx < L.cols; cIdx++) {
                    let itemIdx = r * L.cols + cIdx;
                    if (itemIdx >= this.groups.length) break;
                    let group = this.groups[itemIdx];
                    let ix = L.listX + cIdx * (L.cardW + L.gap);
                    let hotC = this.hoverKey === ("c" + itemIdx);
					let mrLen = this.marqueeRects.length;
                    if (mode === 1) {
                        drawArtCell(g, group.handle, ix - ox, iy - oy, L.cardW, L.cardW, c);
                        g.DrawRect(ix - ox, iy - oy, L.cardW, L.cardW, bdw(2), bdr());
                        this.cardLabel(g, group.name, FONTS.CardName, c.text, ix - ox, iy + L.cardW + 4 - oy, L.cardW, L.lblH, hotC, "ca");
                        this.cardLabel(g, group.artist, FONTS.CardSub, c.textSub, ix - ox, iy + L.cardW + 4 + L.lblH - oy, L.cardW, L.lblH, hotC, "cb");
                    } else {
                        drawArtistMosaic(g, group.handles, ix - ox, iy - oy, L.cardW, c);
                        this.cardLabel(g, group.name, FONTS.CardName, c.accent, ix - ox, iy + L.cardW + 4 - oy, L.cardW, L.lblH, hotC, "ca");
                        this.cardLabel(g, group.count + (group.count === 1 ? " track" : " tracks"), FONTS.CardSub, c.textSub, ix - ox, iy + L.cardW + 4 + L.lblH - oy, L.cardW, L.lblH, hotC, "cb");
                    }
					if (this._clipImg) {
						for (let q = mrLen; q < this.marqueeRects.length; q++) { this.marqueeRects[q].x += ox; this.marqueeRects[q].y += oy; }
					}
                }
            }
            this.drawExpand(g, L, ox, oy);
            this.probeAhead(L, mode);
            try { g.SetInterpolationMode(0); } catch (e) { ErrLog.note("CentrePanel.drawBrowser:11179", e); }
        }

        if (hasData && ((mode === 2 && this.rows.length === 0) || (mode !== 2 && this.groups.length === 0))) {
            g.DrawString("Nothing to show.", FONTS.Main, c.textSub, L.listX - ox, L.listY + 20 - oy, L.listW, 24, 0x11000000);
        }

        if (!AppState.offscreenRender) {
            scheduleArtPump();
            if (ArtDisk.more) { ArtDisk.more = false; scheduleArtRepaint(false); }
        }

        let topH = L.listY - B.y;
        if (topH > 0) {
            if (flt) g.FillSolidRect(0, 0, bw, topH, withAlpha(c.bg, 240));
            else if (this._clipImg) {
                g.FillSolidRect(0, 0, bw, topH, c.bg);
                if (BgArt.isActive()) { let bg = BgArt.ensure(); if (bg) BgArt.blit(g, 0, 0, bw, topH, B.x, B.y); }
                g.FillSolidRect(0, 0, bw, topH, UI.panel());
            }
        }
        g.DrawLine(L.listX - ox + 8, L.bodyY - 1 - oy, L.listX + L.listW - ox - 8, L.bodyY - 1 - oy, 1, withAlpha(c.border, 70));
        g.DrawLine(L.listX - ox + 8, L.bodyBottom - 1 - oy, L.listX + L.listW - ox - 8, L.bodyBottom - 1 - oy, 1, withAlpha(c.border, 70));

        if (L.hasDrill) {
            let backW = 64, backH = 22, by = L.crumbY + Math.round((L.breadcrumbH - backH) / 2);
            roundBox(g, B.x - ox, by - oy, backW, backH, 8, COL_ACTIVE, c.accent);
            g.DrawString("\u2190 Back", FONTS.Small, c.accent, B.x - ox, by - oy, backW, backH, DT_CC);
            let cb = this.crumbBtns(L);
            let tx = B.x + backW + 12, tw = (cb ? cb.play.x - 8 : B.x + B.w - 20) - tx;
            if (cb) {
                [["play", "\u25B6 Play"], ["queue", "+ Queue"]].forEach(b => {
                    let r = cb[b[0]];
                    UI.pill(g, r.x - ox, r.y - oy, r.w, r.h, 7, "idle");
                    g.GdiDrawText(b[1], FONTS.Small, c.accent, r.x - ox, r.y - oy, r.w, r.h, DT_CENTRE_ELLIPSIS);
                });
            }
            let first = filter.type === 'albumSongs' ? filter.album : filter.artist;
            let second = filter.type === 'albumSongs' ? filter.artist : "";
            let w1 = Math.min(tw, g.CalcTextWidth(first, FONTS.Sub) + 4);
            g.DrawString(first, FONTS.Sub, c.text, tx - ox, by - oy, w1, backH, DT_VC | 0x1000 | DT_ELL);
            if (second && tw - w1 > 30) g.DrawString("\u2014  " + second, FONTS.Sub, c.textSub, tx + w1 + 6 - ox, by - oy, tw - w1 - 6, backH, DT_VC | 0x1000 | DT_ELL);
        }

        if (mode === 2) {
            roundBox(g, L.listX - ox + 2, L.bodyY - oy, L.listW - 4, L.headerH, 8, COL_HEADER, 0);
            for (let k = 0; k < cols.length; k++) {
                let cx = L.listX + Math.round(L.listW * cols[k].from) + 8;
                let cw = Math.round(L.listW * (cols[k].to - cols[k].from)) - 14;
                let active = allowSort && (this.sortCol === cols[k].id);
                let isTitleCol = isProtected ? (k === 0) : (k === 1);
                let centre = isTitleCol ? CENTRE_TITLE_COL : CENTRE_LIST_TEXT;
                let tw = g.CalcTextWidth(cols[k].label, FONTS.ListHead);
                let lx = centre ? cx + Math.max(0, Math.round((cw - tw) / 2)) : cx;
                g.DrawString(cols[k].label, FONTS.ListHead, active ? c.accent : c.gold, lx - ox, L.bodyY - oy, tw + 8, L.headerH, DT_VC);
                if (active) g.DrawString(this.sortAsc ? "\u25BC" : "\u25B2", FONTS.Arrow, c.accent, lx + tw + 6 - ox, L.bodyY - oy, 14, L.headerH, DT_VC);
            }
        }

        if (this._clipImg) {
		this._clipImg.ReleaseGraphics(g);
		this._clipG = null;
		if (!flt) roundBox(gr, B.x - 5, B.y - 5, bw + 10, bh + 10, 12, UI.panel(), c.border);
		gr.DrawImage(this._clipImg, B.x, B.y, bw, bh, 0, 0, bw, bh, 0, 255);
            let bl = ScrollCfg.get().blur;
            if (bl > 0 && !flt && SmoothScroll.active.has(this.scroll)) {
                let o = Math.min(6, Math.round(Math.abs(this.scroll._vel) * 16 * L.rowH * 0.4 * bl));
                if (o >= 1 && bh > o + 4) {
                    gr.DrawImage(this._clipImg, B.x, B.y + o, bw, bh - o, 0, 0, bw, bh - o, 0, 70);
                    gr.DrawImage(this._clipImg, B.x, B.y, bw, bh - o, 0, o, bw, bh - o, 0, 70);
                }
            }
        }
        if (flt) roundBox(gr, B.x, B.y, bw, bh, 12, 0, c.border, 1.5);
        this.scroll.draw(gr);
    }
    drawTabs(gr) {
        let isProtected = isProtectedPlaylist(plman.ActivePlaylist);
        if (!isProtected && LayoutMgr.getMode("tabs") !== "always") return;
        let T = LayoutMgr.box("tabs"), c = AppState.colors, gap = 10;
        if (T.w < 40 || T.h <= 0) return;
        if (LayoutMgr.isFloating("tabs")) roundBox(gr, T.x - 4, T.y - 4, T.w + 8, T.h + 8, 12, withAlpha(c.bg, 236), c.border);
        let tabW = Math.max(1, Math.floor((T.w - gap * 2) / 3));
        this.tabs.forEach((t, i) => {
            let tx = T.x + (tabW + gap) * i;
            let isActive = (AppState.viewMode === t.id);
            roundBox(gr, tx, T.y, tabW, T.h, 10, isActive ? COL_ACTIVE : 0, isActive ? c.accent : c.border);
            gr.DrawString(t.text, isActive ? FONTS.TabOn : FONTS.TabOff, isActive ? c.accent : c.text, tx, T.y, tabW, T.h, DT_CC | 0x1000 | DT_ELL);
        });
    }
    drawSearch(gr) {
        let S = LayoutMgr.box("search");
        if (S.w < 40 || S.h <= 0) return;
        this.searchBox.x = S.x;
        this.searchBox.y = S.y;
        this.searchBox.w = S.w;
        this.searchBox.h = S.h;
        this.searchBox.draw(gr);
    }
    checkDown(x, y) {
        if (Suggest.click(this.searchBox, x, y)) return true;
        if (LayoutMgr.isVisible("search") && this.searchBox.checkDown(x, y)) return true;

        let L = this.layout(), B = L.B, T = L.T;
        let isProtected = isProtectedPlaylist(plman.ActivePlaylist);

        if (LayoutMgr.isVisible("tabs") && (isProtected || LayoutMgr.getMode("tabs") === "always") && pointInRect(x, y, T.x, T.y, T.w, T.h)) {
            let tabW = Math.max(1, Math.floor((T.w - 20) / 3));
            for (let i = 0; i < 3; i++) {
                let tx = T.x + (tabW + 10) * i;
                if (x >= tx && x <= tx + tabW) {
                    if (LayoutMgr.getMode("browser") !== "auto") LayoutMgr.setMode("browser", "auto");
                    this.resetToTab(i);
                    return true;
                }
            }
        }

        if (!LayoutMgr.isVisible("browser") || !pointInRect(x, y, B.x, B.y, B.w, B.h)) return false;
        if (this.scroll.checkDown(x, y)) return true;

        if (L.hasDrill && pointInRect(x, y, B.x, L.crumbY + Math.round((L.breadcrumbH - 22) / 2), 64, 22)) {
            this.popDrill();
            return true;
        }
        let cbk = this.crumbBtns(L);
        if (cbk && pointInRect(x, y, cbk.play.x, cbk.play.y, cbk.play.w, cbk.play.h)) {
            if (this.rows.length) playQueueFrom(this.rows, 0);
            return true;
        }
        if (cbk && pointInRect(x, y, cbk.queue.x, cbk.queue.y, cbk.queue.w, cbk.queue.h)) {
            let hl = fb.CreateHandleList();
            this.rows.forEach(r => hl.Add(r.handle));
            mainApp.left.flash("Added to queue: " + QueueMgr.add(hl, false) + " tracks");
            return true;
        }
        if (L.mode === 2 && pointInRect(x, y, L.listX, L.bodyY, L.listW, L.headerH)) {
            if (!this.allowSort()) return true;
            let cols = this.cols();
            let frac = (x - L.listX) / L.listW;
            for (let k = 0; k < cols.length; k++) {
                if (frac >= cols[k].from && frac < cols[k].to) { if (cols[k].sort) this.toggleSort(cols[k].id); return true; }
            }
            return true;
        }

        if (L.mode === 1 && this.exp) {
            let G = this.expGeom(L);
            if (G && y >= L.listY && y < L.bodyBottom && pointInRect(x, y, G.x, G.y, G.w, G.h)) { this._skipDbl = true; return this.expDown(x, y, G); }
        }
        let hit = this.hit(x, y, L);
        if (hit) {
            if (hit.type === 'row') { this._skipDbl = false; this.rowDown(hit.index, x, y); return true; }
            if (hit.type === 'panel') return true;
            this._skipDbl = true;
            let group = this.groups[hit.index];
            if (L.mode === 0) this.pushDrill({ type: 'artistAlbums', artist: group.name, renderMode: 1 });
            else if (AlbumView.expand) this.toggleExpand(hit.index);
            else this.pushDrill({ type: 'albumSongs', artist: group.artist, album: group.name, renderMode: 2 });
            return true;
        }
        return false;
    }
}

let _npScaled = { src: null, size: 0, img: null };
function npArtScaled(art, size) {
    if (_npScaled.src === art && _npScaled.size === size && _npScaled.img) return _npScaled.img;
    let img = null, g = null;
    try {
        img = R.CreateImage(size, size);
        g = img.GetGraphics();
        try { g.SetInterpolationMode(7); } catch (e) { ErrLog.note("npArtScaled:11351", e); }
        drawArtFill(g, art, 0, 0, size, size);
        img.ReleaseGraphics(g); g = null;
    } catch (e) { ErrLog.note("npArtScaled:11354", e);
        if (img && g) { try { img.ReleaseGraphics(g); } catch (e2) { ErrLog.note("npArtScaled:11355", e2); } }
        if (img) { try { img.Dispose(); } catch (e3) { ErrLog.note("npArtScaled:11356", e3); } img = null; }
    }
    try { disposeImg(_npScaled.img); } catch (e) { ErrLog.note("npArtScaled:11358", e); }
    _npScaled = { src: art, size: size, img: img };
    return img;
}
