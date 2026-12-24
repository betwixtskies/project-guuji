class App {
    constructor() {
        this.mx = 0;
        this.my = 0;
        this.left = new LeftPanel();
        this.center = new CentrePanel();
        this.right = new RightPanel();
        this.customEngine = new CustomisationEngine();
        this.dspSection = new DspSection();
        this.shortcutPanel = new ShortcutPanel();
        this.detailsPanel = new DetailsPanel();
        this.spectrumPanel = new SpectrumPanel();
        this.art2Panel = new Art2Panel();
        this.bioPanel = new BioPanel();
        this.radioPanel = new RadioPanel();
        this.terminal = new Terminal();
        this.profilePopup = new ProfilePopup();
        this.layoutPopup = new LayoutPopup();
		this.gamePopup = new GameModePopup();
        this.colourWheel = new ColourWheelPopup();
        PopupMgr.reset();
        PopupMgr.register("profile", this.profilePopup, {
            draw: gr => this.profilePopup.drawMain(gr),
            down: (x, y) => this.profilePopup.checkDownSelf(x, y),
            rclick: (x, y) => this.profilePopup.checkRightClickSelf(x, y),
            move: (x, y) => this.profilePopup.checkMoveSelf(x, y),
            up: () => this.profilePopup.checkUpSelf(),
            wheel: (x, y, step) => this.profilePopup.wheelSelf(x, y, step),
            clearHover: () => { if (this.profilePopup.hoverProf !== -1) { this.profilePopup.hoverProf = -1; this.profilePopup.repaint(); } }
        });
		PopupMgr.register("gamemode", this.gamePopup, {
			clearHover: () => {}
		});
        PopupMgr.register("wheel", this.colourWheel, {
            clearHover: () => {}
        });
        PopupMgr.register("colours", this.profilePopup.subColours, {
            clearHover: () => { let s = this.profilePopup.subColours; if (s.hoverIdx !== -1) { s.hoverIdx = -1; s.repaint(); } }
        });
        PopupMgr.register("hotkeys", this.profilePopup.subHotkeys, {
            clearHover: () => { let s = this.profilePopup.subHotkeys; if (s.hoverIdx !== -1) { s.hoverIdx = -1; s.repaint(); } }
        });
        PopupMgr.register("layout", this.layoutPopup, {
            clearHover: () => { if (this.layoutPopup.hoverId !== null) { this.layoutPopup.hoverId = null; this.layoutPopup.repaint(); } }
        });
        this.center.updateList();
        this.right.updateMetadata();
    }
    resize(w, h) {
        AppState.w = w; AppState.h = h;
		TextScale.onResize()
        LayoutMgr.compute();
        // PERF-FIX 2: list contents do not depend on window size, so no updateList() here
		try { this.terminal.calcMetrics(null); this.terminal.reflow(); } catch (e) { ErrLog.note("App.resize:29316", e); }
        DragSnap.end();
        PopupMgr.cancelAllDrags();
        BgArt.invalidate();
        PopupGlass.invalidate();
        PopupMgr.onResize();
        this.spectrumPanel.sync();
    }

    drawPanels(gr, force) {
        let t0 = Date.now();
        LayoutMgr.drawPanels(gr, force);
        _pp.C += Date.now() - t0;
    }
    draw(gr) { // i ahte ui so i'll give MORE reasons to hate ui AND js
        safeCall(() => {
            refreshDerivedColours();
				TextQ.apply(gr, true);
					gr.FillSolidRect(0, 0, AppState.w, AppState.h, AppState.colors.bg);

						if (AppState.terminalOpen) {
							AppState.termBackdropActive = false;
							if (termAlpha() < 250) {
								BgArt.draw(gr);
								this.drawPanels(gr);
							}
                this.terminal.draw(gr);
                if (this.colourWheel.open) this.colourWheel.draw(gr);
			} else if (DragSnap.active) {
				DragSnap.drawSlice(gr);
				PopupMgr.drawFrom(gr, DragSnap.win);
			} else {
                BgArt.draw(gr);
                this.drawPanels(gr);
                this.drawDnd(gr);
                PopupMgr.drawAll(gr);
            }
        });
    }
    drawDnd(gr) {
        let d = AppState.dnd;
        if (!d || !d.active) return;
        let c = AppState.colors, txt = d.count + (d.count === 1 ? " track" : " tracks");
        let w = gr.CalcTextWidth(txt, FONTS.Bold) + 24, h = textHeight(gr, FONTS.Bold) + 10;
        let x = Math.min(AppState.w - w - 4, d.x + 14), y = Math.min(AppState.h - h - 4, d.y + 14);
        let col = (d.target >= 0 && !d.valid) ? c.toriiRed : c.accent;
        gr.FillSolidRect(x, y, w, h, withAlpha(col, 235));
        gr.DrawRect(x, y, w, h, 1, c.text);
        gr.DrawString(txt, FONTS.Bold, c.bg, x, y, w, h, DT_CC);
    }
    dblClick(x, y) {
        if (AppState.terminalOpen) { this.terminal.dblClick(x, y); return; }
        if (PopupMgr.checkDown(x, y)) return;
        if (LayoutMgr.editMode) return;
        let pid = LayoutMgr.panelAt(x, y);
        if (pid === "radio") { this.radioPanel.dblClick(x, y); return; }
        if (pid === "slot1" && this.left.bottomMode === "lyrics" && Lyrics.manualScroll) { Lyrics.plainScrollReset(); return; }
        if (pid === "playlists") { let pi = this.left.playlistAt(x, y); if (pi >= 0) renamePlaylistDialog(pi); return; }
        if (pid === "browser") this.center.dblClick(x, y);
    }
    mouseDown(x, y) {
        if (AppState.terminalOpen) {
            if (this.colourWheel.open && this.colourWheel.checkDown(x, y)) return;
            this.terminal.checkDown(x, y); return;
        }
        if (PopupMgr.checkDown(x, y)) {
            if (this.center.searchBox.active) { this.center.searchBox.active = false; Paint.all(); }
            return;
        }
        if (LayoutMgr.editMode && LayoutMgr.editDown(x, y)) return;

        let pid = LayoutMgr.panelAt(x, y);
        if (pid && LayoutMgr.isFloating(pid) && LayoutMgr.zOrder[LayoutMgr.zOrder.length - 1] !== pid) { LayoutMgr.bringToFront(pid); Paint.all(); }
        if (Suggest.click(this.center.searchBox, x, y)) return;
        if (pid !== "search" && this.center.searchBox.active) { this.center.searchBox.active = false; Paint.all(); }
        if (pid !== "radio" && this.radioPanel.searchBox.active) { this.radioPanel.searchBox.active = false; Paint.all(); }
        if (pid === "playlists" || pid === "slot1") this.left.checkDown(x, y);
        else if (pid === "tabs" || pid === "browser" || pid === "search") this.center.checkDown(x, y);
        else if (pid === "nowplaying" || pid === "albumart") this.right.checkDown(x, y);
        else if (pid === "quickbar") this.customEngine.checkDown(x, y);
        else if (pid === "dsp") this.dspSection.checkDown(x, y);
        else if (pid === "shortcuts") this.shortcutPanel.checkDown(x, y);
        else if (pid === "details") this.detailsPanel.checkDown(x, y);
        else if (pid === "spectrum") this.spectrumPanel.checkDown(x, y);
        else if (pid === "art2") this.art2Panel.checkDown(x, y);
        else if (pid === "bio") this.bioPanel.checkDown(x, y);
        else if (pid === "radio") this.radioPanel.checkDown(x, y);
	}
    rightClick(x, y) {
        if (AppState.terminalOpen) return this.terminal.rightClick(x, y);
        if (PopupMgr.checkRightClick(x, y)) return true;
        if (LayoutMgr.editMode) return false;
        if (LayoutMgr.panelAt(x, y) === "slot1") return ArtPicker.menu(x, y);
        if (LayoutMgr.panelAt(x, y) !== "browser") return false;
        let C = this.center, pc = plman.ActivePlaylist;
        if (pc < 0 || !C.displayItems) return false;
        let L = C.layout();
        if (L.mode === 2 && pointInRect(x, y, L.listX, L.bodyY, L.listW, L.headerH)) { C.columnsMenu(x, y); return true; }
        let hit = C.hit(x, y, L);
        if (!hit) return false;

        let handles = fb.CreateHandleList(), rows = [], isRows = hit.type === 'row';
        if (isRows) {
            let r = C.rows[hit.index];
            if (!C.isSel(r)) { C.clearSel(); C.setSel(r, true); C.anchor = hit.index; C.repaintList(); }
            rows = C.selectedRows();
            rows.forEach(rr => handles.Add(rr.handle));
        } else {
            let grp = C.groups[hit.index];
            for (let i = 0; i < grp.count; i++) handles.Add(C.displayHandle(grp.startIndex + i));
        }
        if (handles.Count === 0) return false;

        let n = handles.Count, many = n > 1;
		let suProt = isRows && C.suPl();
		let canEdit = isRows && (C.userPl() || suProt) && !isLockedPlaylist(pc);
		let noSearch = C.searchBox.text.length === 0;
		let lo = rows.length ? rows[0].pos - 1 : 0, hi = rows.length ? rows[rows.length - 1].pos - 1 : 0;
		let canUp = canEdit && !suProt && noSearch && lo > 0;
		let canDown = canEdit && !suProt && noSearch && hi < plman.PlaylistItemCount(pc) - 1;

        let menu = window.CreatePopupMenu();
        menu.AppendMenuItem(0, 1, many ? "Play first track" : "Play");
        if (!isQueuePlaylist(pc)) {
            menu.AppendMenuItem(0, 2, many ? "Play " + n + " tracks next" : "Play next");
            menu.AppendMenuItem(0, 6, "Add to queue");
        }
        if (canEdit) {
            menu.AppendMenuItem(0, 3, many ? "Remove " + n + " tracks from playlist" : "Remove from playlist");
            menu.AppendMenuItem(canUp ? 0 : 3, 4, "Move up");
            menu.AppendMenuItem(canDown ? 0 : 3, 5, "Move down");
        }
        menu.AppendMenuSeparator();
        let plMenu = window.CreatePopupMenu();
        plMenu.AppendMenuItem(0, 100, "New Playlist");
        for (let i = 0; i < plman.PlaylistCount; i++) {
            let tLocked = isLockedPlaylist(i);
            plMenu.AppendMenuItem(tLocked ? 3 : 0, 101 + i, plman.GetPlaylistName(i) + (tLocked ? "  (locked)" : ""));
        }
        plMenu.AppendTo(menu, 0, "Add to Playlist");
        menu.AppendMenuSeparator();
        menu.AppendMenuItem(0, 98, "Preferences");
        menu.AppendMenuItem(0, 99, "Properties");
		if (Root.on) {
			menu.AppendMenuSeparator();
			let su = window.CreatePopupMenu();
			su.AppendMenuItem(0, 90, many ? "Delete " + n + " files (Recycle Bin)..." : "Delete file (Recycle Bin)...");
			su.AppendMenuItem(0, 91, many ? "Delete " + n + " files permanently..." : "Delete file permanently...");
			su.AppendMenuItem(0, 92, "Open containing folder");
			su.AppendMenuItem(0, 93, many ? "Copy file paths" : "Copy file path");
			su.AppendTo(menu, 0, "su tools");
		}

        let res = menu.TrackPopupMenu(x, y);
        if (res === 1) {
            let idx = isRows ? C.realIndex(rows[0]) : plman.GetPlaylistItems(pc).Find(handles[0]);
            if (isRows && (isProtectedPlaylist(pc) || C.searchBox.text.length > 0)) playQueueFrom(C.rows, C.rows.indexOf(rows[0]));
            else if (!isRows) { let qs = []; for (let k = 0; k < handles.Count; k++) qs.push({ handle: handles[k] }); playQueueFrom(qs, 0); }
            else if (idx >= 0) { if (isQueuePlaylist(pc)) QueueMgr.playAt(idx); else plman.ExecutePlaylistDefaultAction(pc, idx); }
        } else if (res === 2 || res === 6) {
            let added = QueueMgr.add(handles, res === 2);
            mainApp.left.flash((res === 2 ? "Playing next: " : "Added to queue: ") + added + (added === 1 ? " track" : " tracks"));
        }
        else if (res === 3) C.deleteSelected();
        else if (res === 4) C.moveSelected(-1);
        else if (res === 5) C.moveSelected(1);
		else if (res === 90) SuTools.deleteFlow(handles, false);
		else if (res === 91) SuTools.deleteFlow(handles, true);
		else if (res === 92) { try { fb.RunContextCommandWithMetadb("Open Containing Folder", handles[0]); } catch (e) { ErrLog.note("App.rightClick:29503", e); } }
		else if (res === 93) SuTools.copyPaths(handles);
        else if (res === 100) { let nn = "New Playlist", nk = 2; while (findPlaylistIndex(nn) >= 0) nn = "New Playlist " + nk++; let np = plman.CreatePlaylist(plman.PlaylistCount, nn); plman.InsertPlaylistItems(np, 0, handles); }
        else if (res >= 101) {
            let target = res - 101;
            if (!isLockedPlaylist(target)) plman.InsertPlaylistItems(target, plman.PlaylistItemCount(target), handles);
        } else if (res === 98) openPreferences();
        else if (res === 99) fb.RunContextCommandWithMetadb("Properties", handles);
        return true;
    }
	mouseUp(x, y) {
        if (this.colourWheel.open) this.colourWheel.checkUp();
        if (LayoutMgr.editMode && LayoutMgr.editUp(x, y)) return;
        PopupMgr.checkUp();
        this.shortcutPanel.checkUp();
        this.detailsPanel.checkUp();
        this.bioPanel.checkUp();
        this.dspSection.checkUp();
        this.art2Panel.checkUp();
        this.center.dragEnd(x, y);
        this.right.release();
        this.terminal.checkUp();
        this.left.scroll.checkUp();
        this.left.lyDragEnd(x, y);
        this.left.dragEnd();
        this.center.scroll.checkUp();
        this.right.seek.checkUp();
		this.radioPanel.checkUp();
    }
    mouseMove(x, y) {
        this.mx = x; this.my = y;
        if (AppState.terminalOpen) {
            if (this.colourWheel.open && this.colourWheel.checkMove(x, y)) return;
            this.terminal.checkMove(x, y); return;
        }
        if (LayoutMgr.editMode && LayoutMgr.editMove(x, y)) return;
        let panelDragging = !!(this.center.dragCand || this.left.scroll.drag || this.left.artDrag || this.center.scroll.drag || this.right.seek.drag || this.shortcutPanel.scroll.drag || this.detailsPanel.scroll.drag || this.dspSection.scroll.drag || this.bioPanel.scroll.drag || this.radioPanel.checkMove(x, y) || this.art2Panel.artDrag);
        if (!panelDragging && PopupMgr.checkMove(x, y)) { this.center.hoverClear(); return; }
        if (this.shortcutPanel.checkMove(x, y) || this.detailsPanel.checkMove(x, y) || this.dspSection.checkMove(x, y) || this.bioPanel.checkMove(x, y)) return;
        if (this.art2Panel.checkMove(x, y)) return;
        if (this.center.dragMove(x, y)) return;
        this.left.scroll.checkMove(x, y);
        if (this.left.lyDragMove(x, y)) return;
        this.left.dragMove(x, y);
        this.center.scroll.checkMove(x, y);
        if (this.center.scroll.drag) AppState.lastScroll = Date.now();
        { let sk = this.right.seek, wasHover = sk.hover; sk.checkMove(x, y); if (wasHover !== sk.hover) Paint.rect(sk.x - 10, sk.y - 10, sk.w + 20, sk.h + 20); }
        this.center.hoverMove(x, y);
    }
    mouseLeave() {
        this.mx = -1; this.my = -1;
        if (AppState.terminalOpen && this.terminal.drawerHover) { this.terminal.drawerHover = ""; Paint.all(); }
        PopupMgr.mouseLeave();
        this.center.hoverClear();
    }
    mouseWheel(step) {
        let ctrl = utils.IsKeyPressed(17);
        if (AppState.terminalOpen) {
            let a2 = AppState.art2;
            if (ctrl && utils.IsKeyPressed(16) && artZoomEligible(a2)) {
                artZoomApply(a2, Math.pow(ART_ZOOM_WHEEL, step), this.mx, this.my, 0, 0, AppState.w, AppState.h);
                Art2.save();
                Paint.all();
                return;
            }
            if (ctrl) { TermZoom.step(TermZoom.paneAt(this.terminal, this.mx, this.my), step * 0.09); return; } 
            this.terminal.wheel(step);
            return;
        }
        if (PopupMgr.wheel(this.mx, this.my, step)) return;
        let pid = LayoutMgr.panelAt(this.mx, this.my);
        if (pid === "dsp") { this.dspSection.wheel(this.mx, this.my, step); return; }
        if (pid === "shortcuts") { this.shortcutPanel.wheel(this.mx, this.my, step); return; }
        if (pid === "details") { this.detailsPanel.wheel(this.mx, this.my, step); return; }
        if (pid === "bio") { this.bioPanel.wheel(this.mx, this.my, step); return; }
        if (pid === "radio") { this.radioPanel.wheel(step); return; }
        if (pid === "art2" && ctrl && artZoomEligible(AppState.art2)) {
            let b = LayoutMgr.box("art2");
            artZoomApply(AppState.art2, Math.pow(ART_ZOOM_WHEEL, step), this.mx, this.my, b.x + 2, b.y + 2, b.w - 4, b.h - 4);
            Art2.save(); Paint.rect(b.x, b.y, b.w, b.h); return;
        }
        if (pid === "slot1") {
            if (ctrl && this.left.zoomWheel(this.mx, this.my, step)) return;
            if (this.left.bottomMode === "lyrics" && (Lyrics.synced || Lyrics.canScroll())) {
                if (Lyrics.synced) Lyrics.wheelSynced(step); else Lyrics.plainScrollWheel(step);
                return;
            }
            return;
        }
        if (pid === "playlists") { this.left.scroll.wheel(step, 1); return; }
        if (pid === "browser") { this.center.wheel(step); this.center.hoverMove(this.mx, this.my); return; }
    }
    keyDown(vkey) {
	    if (this.profilePopup.subHotkeys.onKey(vkey)) return;
        if (vkey === 192) {
            let ctrl = utils.IsKeyPressed(17) && !utils.IsKeyPressed(18);
            let shift = utils.IsKeyPressed(16), alt = utils.IsKeyPressed(18);
            let typing = AppState.terminalOpen ? (Bridge.active || AppState.terminalBuffer.length > 0) : this.center.searchBox.active;
            if (ctrl || (!shift && !alt && !typing)) {
                this._skipBacktick = true;
                AppState.terminalCursor = AppState.terminalBuffer.length;
                setTerminalOpen(!AppState.terminalOpen);
                return;
            }
        }
        if (!AppState.terminalOpen && utils.IsKeyPressed(17) && vkey === 76) { this.layoutPopup.toggle(); return; }
        if (AppState.terminalOpen) {
            if (vkey === 27 && this.colourWheel.open) { this.colourWheel.close(); return; }
            this.terminal.on_key_down(vkey);
        } else if (vkey === 27 && LayoutMgr.editMode) {
            LayoutMgr.editMode = false; LayoutMgr.compute(); this.center.updateList(); Paint.all();
        } else if (vkey === 27 && PopupMgr.onEsc()) {
            return;
        } else {
            if (this.radioPanel.searchBox.active) { this.radioPanel.keyDown(vkey); return; }
            if (!this.center.searchBox.active && Hotkeys.handle(vkey)) return;
            if (!this.center.searchBox.active && this.center.keyDown(vkey)) return;
            this.center.searchBox.on_key_down(vkey);
        }
    }
    char(code) {
		if (this.profilePopup.subHotkeys.capturing) return;
        if (this._skipBacktick && code === 96) { this._skipBacktick = false; return; }
        this._skipBacktick = false;
        if (AppState.terminalOpen) {
            this.terminal.on_char(code);
        }
        else if (this.radioPanel.searchBox.active) this.radioPanel.searchBox.on_char(code);
        else this.center.searchBox.on_char(code);
    }
}
AppState.terminalLogs = buildTerminalWelcome();
AppState.welcomeN = AppState.terminalLogs.length; try { SessionKeep.load(); SessionKeep.restoreInto(); } catch (e) { ErrLog.note("top:29631", e); } try { PaneKeep.load(); PaneKeep.restoreInto(); } catch (e) { ErrLog.note("top:29631", e); } try { TermZoomKeep.restore(); } catch (e) { ErrLog.note("top:zoomkeep", e); } try { BashrcMgr.runFor(TermSessions.active); } catch (e) { ErrLog.note("top:29631", e); }
