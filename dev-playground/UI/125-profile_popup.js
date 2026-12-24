
class ProfilePopup {
    constructor() {
        this.open = false;
        this.positioned = false;
        this.x = 0; this.y = 0; this.w = 370; this.h = 540;
        this.drag = null;
        this.sliderDrag = null;
        this.scroll = new PopupScroll();
        this.scroll.classic = true;
        this.scroll.repaintFn = () => this.repaint();
        this.hoverProf = -1;
        this.confirmDelIdx = -1;
        this.confirmDelUntil = 0;
        this.activeName = "";
        this.flashText = "";
        this.flashUntil = 0;
        this._flashTimer = null;
        this.subColours = new ColourSubPopup(this);
		this.subHotkeys = new HotkeySubPopup(this);
    }
    repaint() { Paint.rect(this.x - 4, this.y - 4, this.w + 8, this.h + 8); }
    clampPos() {
        this.w = Math.min(370, Math.max(280, AppState.w - 24));
        this.h = Math.min(585, Math.max(180, AppState.h - 16));
        if (!this.positioned && AppState.w > 0 && AppState.h > 0) {
            this.x = AppState.w - this.w - 14;
            this.y = AppState.h - this.h - 58;
            this.positioned = true;
        }
        this.x = Math.max(8, Math.min(Math.max(8, AppState.w - this.w - 8), this.x));
        this.y = Math.max(8, Math.min(Math.max(8, AppState.h - this.h - 8), this.y));
        if (this.subColours.open) this.subColours.clampPos();
		if (this.subHotkeys.open) this.subHotkeys.clampPos();
    }
    toggle() {
        this.open = !this.open;
        this.drag = null;
        this.sliderDrag = null;
        this.confirmDelIdx = -1;
        if (this.open) {
            this.clampPos();
            PopupGlass.invalidate();
            PopupMgr.onOpen(this);
        } else {
            this.subColours.close();
            this.subHotkeys.close();
            PopupMgr.onClose(this);
        }
        Paint.all();
    }
    close() {
        if (!this.open) return;
        this.open = false;
        this.drag = null;
        this.sliderDrag = null;
        this.confirmDelIdx = -1;
        this.subColours.close();
        this.subHotkeys.close();
        PopupMgr.onClose(this);
        Paint.all();
    }
    onEsc() {
        if (this.subColours.open) { this.subColours.close(); return; }
		if (this.subHotkeys.open) { this.subHotkeys.close(); return; }
        this.close();
    }
    hitAny(x, y) {
        if (!this.open) return false;
        if (this.subColours.open && pointInRect(x, y, this.subColours.x, this.subColours.y, this.subColours.w, this.subColours.h)) return true;
		if (this.subHotkeys.open && pointInRect(x, y, this.subHotkeys.x, this.subHotkeys.y, this.subHotkeys.w, this.subHotkeys.h)) return true;
        return pointInRect(x, y, this.x, this.y, this.w, this.h);
    }
    flash(text) {
        this.flashText = text;
        this.flashUntil = Date.now() + 2600;
        if (typeof setTimeout === "function") {
            if (this._flashTimer) clearTimeout(this._flashTimer);
            this._flashTimer = setTimeout(() => { this._flashTimer = null; if (this.open) this.repaint(); }, 2700);
        }
        this.repaint();
    }
    switchTheme() {
        AppState.themeMode = AppState.themeMode === "Light" ? "Dark" : "Light";
        window.SetProperty("Theme.Mode", AppState.themeMode);
        AppState.colors = THEMES[AppState.themeMode];
        invalidateTermBackdrop();
        Paint.all();
    }
    layout() {
        this.clampPos();
        let p = 12, cp = 10;
        let headY = this.y + p, headH = 32;
        let appX = this.x + p, appY = headY + headH + 6, appW = this.w - p * 2;
        let inX = appX + cp, inW = appW - cp * 2;

        let colY = appY + cp;
        let bgY = colY + 32;
        let dynY = bgY + 30;
        let blurY = dynY + 30;
        let blurSliderY = blurY + 22;
        let transY = blurSliderY + 24;
        let transSliderY = transY + 22;
		let leadY = transSliderY + 24, leadSliderY = leadY + 22;
		let hkY = leadSliderY + 28;
		let appH = (hkY + 24) - appY + cp - 4;

        let footH = 18;
        let profX = appX, profW = appW;
        let profY = appY + appH + 10;
        let profH = Math.max(54, (this.y + this.h - p - footH) - profY);

        let listY = profY + 38;
        let listH = Math.max(36, profY + profH - 8 - listY);
        let rowH = Math.max(40, fitH("PlNameOn", 18, 2) + fitH("Small", 14, 2) + 8);
        let gap = 4, stepH = rowH + gap;
        let vis = Math.max(1, Math.floor((listH + gap) / stepH));

        this.scroll.x = profX + profW - cp - 10;
        this.scroll.y = listY;
        this.scroll.w = 10;
        this.scroll.h = listH;
        this.scroll.total = Profiles.list.length;
        this.scroll.visible = vis;
        this.scroll.clamp();
        let hasBar = this.scroll.total > this.scroll.visible;
        let rowW = profW - cp * 2 - (hasBar ? 14 : 0);

        return {
            p: p, cp: cp, headY: headY, headH: headH,
            closeBtn: { x: this.x + this.w - p - 24, y: headY + 4, w: 24, h: 24 },
            themeBtn: { x: this.x + this.w - p - 24 - 6 - 56, y: headY + 4, w: 56, h: 24 },
            appX: appX, appY: appY, appW: appW, appH: appH, inX: inX, inW: inW,
            colY: colY, colBtn: { x: inX + inW - 92, y: colY + 1, w: 92, h: 24 },
            layBtn: { x: inX + inW - 92 - 6 - 78, y: colY + 1, w: 78, h: 24 },
            bgY: bgY, bgTog: { x: inX + inW - 40, y: bgY + 3, w: 40, h: 20 },
            dynY: dynY, dynTog: { x: inX + inW - 40, y: dynY + 3, w: 40, h: 20 },
            blurY: blurY, blurTog: { x: inX + inW - 40, y: blurY + 1, w: 40, h: 18 },
            blurSlider: { x: inX, y: blurSliderY, w: inW, h: 18 },
            transY: transY, transTog: { x: inX + inW - 40, y: transY + 1, w: 40, h: 18 },
            transSlider: { x: inX, y: transSliderY, w: inW, h: 18 },
            leadY: leadY, leadSlider: { x: inX, y: leadSliderY, w: inW, h: 18 },
            hkF2k:  { x: inX, y: hkY, w: Math.floor((inW - 8) / 2), h: 24 },
            hkSkin: { x: inX + Math.floor((inW - 8) / 2) + 8, y: hkY, w: Math.floor((inW - 8) / 2), h: 24 },
            profX: profX, profY: profY, profW: profW, profH: profH,
            saveBtn: { x: profX + profW - cp - 68, y: profY + 8, w: 68, h: 24 },
            listX: profX + cp, listY: listY, listW: rowW, listH: listH,
            rowH: rowH, gap: gap, stepH: stepH, vis: vis,
            footY: this.y + this.h - p - footH + 2, footH: footH
        };
    }
    profRowBtns(ry, L) {
        let delW = 24, loadW = 44, bh = 22, by = ry + Math.round((L.rowH - bh) / 2);
        let delX = L.listX + L.listW - 8 - delW;
        let loadX = delX - 4 - loadW;
        return {
            del: { x: delX, y: by, w: delW, h: bh },
            load: { x: loadX, y: by, w: loadW, h: bh }
        };
    }
    profRowAt(x, y, L) {
        if (!pointInRect(x, y, L.listX, L.listY, L.listW, L.listH)) return -1;
        let rel = y - L.listY;
        let idx = Math.floor(this.scroll.pos) + Math.floor(rel / L.stepH);
        if ((rel % L.stepH) > L.rowH) return -1;
        return (idx >= 0 && idx < Profiles.list.length) ? idx : -1;
    }
    profileSummary(p) {
        let bits = [p.theme === "Light" ? "Light" : "Dark"];
        if (p.colors && ((p.colors.Light && Object.keys(p.colors.Light).length) || (p.colors.Dark && Object.keys(p.colors.Dark).length))) bits.push("colours");
        if (p.bgArt && p.bgArt.enabled) bits.push("bg");
        if (p.art1) bits.push("art1");
        if (p.art2) bits.push("art2");
        if (p.ascii && p.ascii.style && p.ascii.style !== "sakura") bits.push(p.ascii.style);
        return bits.join(" \u2022 ");
    }
    saveCurrentProfile() {
        let def = Profiles.nextDefaultName(), raw = "";
        try { raw = utils.InputBox(window.ID, "Enter profile name:", "Save Profile", def, true); }
        catch (e) { ErrLog.note("ProfilePopup.saveCurrentProfile:28782", e); return; }
        let name = String(raw || "").trim().slice(0, 80);
        if (!name) return;
        let existing = Profiles.find(name);
        if (!existing && Profiles.list.length >= 30) {
            this.flash("Limit 30 profiles. Delete one first.");
            return;
        }
        let p = existing || { name: name };
        p.name = name;
        p.theme = AppState.themeMode;
        p.colors = snapColours();
        p.ascii = snapAscii();
        p.art1 = snapArt(1);
        p.art2 = snapArt(2);
        p.bgArt = BgArt.snapshot();
		p.lyricLead = Lyrics.lead;
        try { p.spectrum = mainApp.spectrumPanel.snapshot(); } catch (e) { ErrLog.note("ProfilePopup.saveCurrentProfile:28799", e); }
		p.layout = LayoutMgr.snapshot();
        try { if (mainApp && mainApp.shortcutPanel) p.shortcuts = mainApp.shortcutPanel.snapshot(); } catch (e) { ErrLog.note("ProfilePopup.saveCurrentProfile:28801", e); }
        if (!existing) Profiles.list.push(p);
        Profiles.save();
        this.activeName = p.name;
        this.flash((existing ? "Updated \"" : "Saved \"") + p.name + "\"");
        Paint.all();
    }
    loadProfile(p) {
        if (!p) return;
        if (p.colors) ThemeCustom.restore(p.colors);
        else if (hasOwn(p, "colors")) ThemeCustom.restore({});
        if (p.ascii && ASCII_STYLES.indexOf(p.ascii.style) >= 0) {
            AsciiCfg.set(p.ascii.style, permReadOk(p.ascii.customPath) ? p.ascii.customPath : "");
            AsciiCfg.setAnim(p.ascii.anim, p.ascii.speed);
            syncAsciiTimer();
        }
        if (p.art1 && permReadOk(p.art1.path) && Art1.restoreFrom(p.art1)) {
            if (typeof p.art1.strip === "boolean") mainApp.left.setStrip(p.art1.strip);
        } else if (hasOwn(p, "art1") && !p.art1) Art1.clear();
        if (p.art2 && permReadOk(p.art2.path) && Art2.restoreFrom(p.art2)) {
            if (typeof p.art2.bgOpacity === "number") {
                AppState.termOpacity = ART1_clampNum(p.art2.bgOpacity, 0, 1, 0.94);
                window.SetProperty("Term.Opacity", AppState.termOpacity);
            }
        } else if (hasOwn(p, "art2") && !p.art2) Art2.clear();
        if (typeof p.lyricLead === "number") Lyrics.setLead(p.lyricLead);
        if (p.bgArt && typeof p.bgArt === "object") BgArt.restoreFrom(p.bgArt);
        else if (hasOwn(p, "bgArt") && !p.bgArt) BgArt.reset();
        try { if (p.spectrum) mainApp.spectrumPanel.restoreFrom(p.spectrum); } catch (e) { ErrLog.note("ProfilePopup.loadProfile:28829", e); }
		if (p.layout && typeof p.layout === "object") LayoutMgr.restore(p.layout);
        try { if (Array.isArray(p.shortcuts) && mainApp && mainApp.shortcutPanel) mainApp.shortcutPanel.restore(p.shortcuts); } catch (e) { ErrLog.note("ProfilePopup.loadProfile:28831", e); }
        if (p.theme === "Light" || p.theme === "Dark") {
            AppState.themeMode = p.theme;
            window.SetProperty("Theme.Mode", p.theme);
            AppState.colors = THEMES[p.theme];
        }
        refreshDerivedColours();
        BgArt.invalidate();
        invalidateTermBackdrop();
        this.activeName = p.name;
        this.flash("Loaded \"" + p.name + "\"");
        Paint.all();
    }
    draw(gr) {
        if (!this.open) return;
        this.drawMain(gr);
        this.subColours.draw(gr);
		this.subHotkeys.draw(gr);
    }
    drawMain(gr) {
        let L = this.layout(), c = AppState.colors;

        if (Paint.wants(this.x - 4, this.y - 4, this.w + 8, this.h + 8)) {
            PopupGlass.drawRounded(gr, this.x, this.y, this.w, this.h, 14, c.panelBg, c.border);
            TextQ.apply(gr, true);

            let titleW = Math.max(40, L.themeBtn.x - (this.x + L.p) - 6);
            gr.GdiDrawText("Profiles & Look", FONTS.Bold, c.gold, this.x + L.p, L.headY, titleW, L.headH, DT_ELLIPSIS_VCENTER);

            roundBox(gr, L.themeBtn.x, L.themeBtn.y, L.themeBtn.w, L.themeBtn.h, 8, COL_ACTIVE, c.accent);
            gr.GdiDrawText(AppState.themeMode, FONTS.Small, c.accent, L.themeBtn.x, L.themeBtn.y, L.themeBtn.w, L.themeBtn.h, DT_CENTRE_ELLIPSIS);

            roundBox(gr, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, 8, withAlpha(c.toriiRed, 28), c.toriiRed);
            gr.GdiDrawText("\u00D7", FONTS.Bold, c.toriiRed, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h, DT_CENTRE_ELLIPSIS);

            // appearance card
            roundBox(gr, L.appX, L.appY, L.appW, L.appH, 12, withAlpha(c.bg, 95), c.border);

            let custCount = ThemeCustom.count(AppState.themeMode === "Light" ? "Light" : "Dark");
            let colLblW = Math.max(40, L.layBtn.x - L.inX - 8);
            gr.GdiDrawText("Look" + (custCount ? " (" + custCount + " col)" : ""), FONTS.Main, c.text,
                L.inX, L.colY, colLblW, 26, DT_ELLIPSIS_VCENTER);
            roundBox(gr, L.layBtn.x, L.layBtn.y, L.layBtn.w, L.layBtn.h, 8, (mainApp && mainApp.layoutPopup && mainApp.layoutPopup.open) ? COL_ACTIVE : COL_HEADER, c.gold);
            gr.GdiDrawText("Layout", FONTS.Small, c.gold, L.layBtn.x, L.layBtn.y, L.layBtn.w, L.layBtn.h, DT_CENTRE_ELLIPSIS);
            roundBox(gr, L.colBtn.x, L.colBtn.y, L.colBtn.w, L.colBtn.h, 8, this.subColours.open ? COL_ACTIVE : COL_HEADER, c.accent);
            gr.GdiDrawText("Colours", FONTS.Small, c.accent, L.colBtn.x, L.colBtn.y, L.colBtn.w, L.colBtn.h, DT_CENTRE_ELLIPSIS);

            let bgHint = !AppState.art ? " (no cover)" : "";
            gr.GdiDrawText("Album Art BG" + bgHint, FONTS.Main, c.text,
                L.inX, L.bgY, Math.max(40, L.bgTog.x - L.inX - 8), 26, DT_ELLIPSIS_VCENTER);
            drawRoundedToggle(gr, L.bgTog.x, L.bgTog.y, L.bgTog.w, L.bgTog.h, BgArt.enabled, c);
            gr.GdiDrawText("Dynamic Colours" + (AutoAccent.on && !AutoAccent.hsl ? " (waiting for cover)" : ""), FONTS.Main, c.text,
                L.inX, L.dynY, Math.max(40, L.dynTog.x - L.inX - 8), 26, DT_ELLIPSIS_VCENTER);
            drawRoundedToggle(gr, L.dynTog.x, L.dynTog.y, L.dynTog.w, L.dynTog.h, AutoAccent.on, c);
			
            gr.GdiDrawText("Blur: " + (BgArt.blurOn ? BgArt.blur + "%" : "Off"), FONTS.Small, BgArt.blurOn ? c.text : c.textSub,
                L.inX, L.blurY, Math.max(40, L.blurTog.x - L.inX - 8), 20, DT_ELLIPSIS_VCENTER);
            drawRoundedToggle(gr, L.blurTog.x, L.blurTog.y, L.blurTog.w, L.blurTog.h, BgArt.blurOn, c);
            drawRoundedSlider(gr, L.blurSlider.x, L.blurSlider.y, L.blurSlider.w, L.blurSlider.h, BgArt.blur / 100, BgArt.blurOn, c);

            gr.GdiDrawText("Transparency: " + (BgArt.transOn ? BgArt.trans + "%" : "Off"), FONTS.Small, BgArt.transOn ? c.text : c.textSub, // gosh i hate ui
                L.inX, L.transY, Math.max(40, L.transTog.x - L.inX - 8), 20, DT_ELLIPSIS_VCENTER);
            drawRoundedToggle(gr, L.transTog.x, L.transTog.y, L.transTog.w, L.transTog.h, BgArt.transOn, c);
            drawRoundedSlider(gr, L.transSlider.x, L.transSlider.y, L.transSlider.w, L.transSlider.h, BgArt.trans / 95, BgArt.transOn, c);
            gr.GdiDrawText("Lyrics click lead: " + Lyrics.lead + " ms", FONTS.Small, c.text, L.inX, L.leadY, L.inW, 20, DT_ELLIPSIS_VCENTER);																																																																																																																																																																																																																																			// 見たものすべて私、心がDUPLICAAAAAAATE!!!!!!!!醜いあれも、汚いこれも、すべぇぇぇぇてが！！！！！！！！！！！！！！！！！！！
            drawRoundedSlider(gr, L.leadSlider.x, L.leadSlider.y, L.leadSlider.w, L.leadSlider.h, Lyrics.lead / 300, true, c);
            roundBox(gr, L.hkF2k.x, L.hkF2k.y, L.hkF2k.w, L.hkF2k.h, 8, COL_HEADER, c.gold);
            gr.GdiDrawText("F2K Keybinds", FONTS.Small, c.gold, L.hkF2k.x, L.hkF2k.y, L.hkF2k.w, L.hkF2k.h, DT_CENTRE_ELLIPSIS);
            roundBox(gr, L.hkSkin.x, L.hkSkin.y, L.hkSkin.w, L.hkSkin.h, 8, COL_HEADER, c.accent);
            gr.GdiDrawText("Skin Keybinds (" + Hotkeys.list.length + ")", FONTS.Small, c.accent, L.hkSkin.x, L.hkSkin.y, L.hkSkin.w, L.hkSkin.h, DT_CENTRE_ELLIPSIS);

            // saved profiles card
            roundBox(gr, L.profX, L.profY, L.profW, L.profH, 12, withAlpha(c.bg, 95), c.border);
            gr.GdiDrawText("Saved Profiles (" + Profiles.list.length + ")", FONTS.Bold, c.gold,
                L.profX + L.cp, L.profY + 7, Math.max(40, L.saveBtn.x - (L.profX + L.cp) - 8), 26, DT_ELLIPSIS_VCENTER);
            roundBox(gr, L.saveBtn.x, L.saveBtn.y, L.saveBtn.w, L.saveBtn.h, 8, c.accent, c.accent);
            gr.GdiDrawText("+ Save", FONTS.Small, c.bg, L.saveBtn.x, L.saveBtn.y, L.saveBtn.w, L.saveBtn.h, DT_CENTRE_ELLIPSIS);

            if (Profiles.list.length === 0) {
                gr.DrawString("No saved profiles yet.\nClick '+ Save' above to keep your look.", FONTS.Small, c.textSub,
                    L.listX, L.listY, L.listW, L.listH, DT_CC);
            } else {
                let start = Math.floor(this.scroll.pos);
                let end = Math.min(Profiles.list.length, start + L.vis);
                let delConfirmOn = Date.now() < this.confirmDelUntil;
                for (let i = start; i < end; i++) {
                    let pr = Profiles.list[i], ry = L.listY + (i - start) * L.stepH;
                    let isAct = this.activeName && pr.name.toLowerCase() === this.activeName.toLowerCase();
                    let hot = i === this.hoverProf;
                    roundBox(gr, L.listX, ry, L.listW, L.rowH, 10,
                        isAct ? COL_ACTIVE : (hot ? COL_HEADER : withAlpha(c.panelBg, 140)),
                        isAct || hot ? c.accent : c.border);

                    let B = this.profRowBtns(ry, L);
                    let txtX = L.listX + 10;
                    let txtW = Math.max(20, B.load.x - txtX - 8);
                    let halfH = Math.floor((L.rowH - 6) / 2);

                    gr.GdiDrawText(pr.name, isAct ? FONTS.PlNameOn : FONTS.PlName, isAct ? c.accent : c.text,
                        txtX, ry + 3, txtW, halfH, DT_ELLIPSIS_VCENTER);
                    gr.GdiDrawText(this.profileSummary(pr), FONTS.Small, c.textSub,
                        txtX, ry + 3 + halfH, txtW, halfH, DT_ELLIPSIS_VCENTER);

                    roundBox(gr, B.load.x, B.load.y, B.load.w, B.load.h, 7, COL_HEADER, c.accent);
                    gr.GdiDrawText("Load", FONTS.Small, c.accent, B.load.x, B.load.y, B.load.w, B.load.h, DT_CENTRE_ELLIPSIS);

                    let armed = delConfirmOn && this.confirmDelIdx === i;
                    roundBox(gr, B.del.x, B.del.y, B.del.w, B.del.h, 7,
                        armed ? withAlpha(c.toriiRed, 220) : withAlpha(c.toriiRed, 25), c.toriiRed);
                    gr.GdiDrawText(armed ? "?" : "\u00D7", FONTS.Small, armed ? c.bg : c.toriiRed,
                        B.del.x, B.del.y, B.del.w, B.del.h, DT_CENTRE_ELLIPSIS);
                }
                this.scroll.draw(gr);
            }

            let footMsg = Date.now() < this.flashUntil && this.flashText ? this.flashText
                        : (this.hoverProf >= 0 && Profiles.list[this.hoverProf] ? Profiles.list[this.hoverProf].name : "Drag header to move \u2022 Esc to close");
            let footCol = (Date.now() < this.flashUntil && this.flashText) ? c.gold : c.textSub;
            gr.GdiDrawText(footMsg, FONTS.Small, footCol, this.x + L.p, L.footY, this.w - L.p * 2, L.footH, DT_ELLIPSIS_VCENTER);
        }
    }
    setSliderFromX(kind, x, L) {
        if (kind === "lead") {
            let r0 = L.leadSlider;
            Lyrics.setLead(clamp01(r0.w > 0 ? (x - r0.x) / r0.w : 0) * 300);
            this.repaint();
            return;
        }
        let r = kind === "blur" ? L.blurSlider : L.transSlider;
        let f = clamp01(r.w > 0 ? (x - r.x) / r.w : 0);
        if (kind === "blur") {
            BgArt.blurOn = true;
            BgArt.blur = Math.round(f * 100);
            BgArt.save();
            BgArt.scheduleRebuild();
            this.repaint();
        } else {
            BgArt.transOn = true;
            BgArt.trans = Math.round(f * 95);
            BgArt.save();
            PopupGlass.invalidate();
            Paint.all();
        }
    }
	checkDown(x, y) {
        if (!this.open) return false;
        if (this.subColours.open && this.subColours.checkDown(x, y)) return true;
        if (this.subHotkeys.open && this.subHotkeys.checkDown(x, y)) return true;
        return this.checkDownSelf(x, y);
    }
    checkDownSelf(x, y) { // fuck ui
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;

        let L = this.layout();
        if (pointInRect(x, y, L.closeBtn.x, L.closeBtn.y, L.closeBtn.w, L.closeBtn.h)) { this.close(); return true; }
        if (pointInRect(x, y, L.themeBtn.x, L.themeBtn.y, L.themeBtn.w, L.themeBtn.h)) { this.switchTheme(); return true; }
        if (y < L.headY + L.headH) {
            this.drag = { x0: x, y0: y, bx0: this.x, by0: this.y };
            DragSnap.begin(this);
            return true;
        }
		if (pointInRect(x, y, L.layBtn.x, L.layBtn.y, L.layBtn.w, L.layBtn.h)) {
            mainApp.layoutPopup.toggle();
            return true;
        }
        if (pointInRect(x, y, L.colBtn.x, L.colBtn.y, L.colBtn.w, L.colBtn.h)) {
			this.subColours.close();
            this.subColours.toggle();
            return true;
        }
        if (pointInRect(x, y, L.dynTog.x - 6, L.dynY, L.dynTog.w + 8, 26)) {
            AutoAccent.setOn(!AutoAccent.on);
            return true;
        }
        if (pointInRect(x, y, L.bgTog.x - 6, L.bgY, L.bgTog.w + 8, 26)) {
            BgArt.enabled = !BgArt.enabled;
            BgArt.save();
            BgArt.invalidate();
            Paint.all();
            return true;
        }
        if (pointInRect(x, y, L.blurTog.x - 6, L.blurY, L.blurTog.w + 8, 20)) {
            BgArt.blurOn = !BgArt.blurOn;
            BgArt.save();
            BgArt.invalidate();
            Paint.all();
            return true;
        }
        if (pointInRect(x, y, L.blurSlider.x - 6, L.blurSlider.y - 2, L.blurSlider.w + 12, L.blurSlider.h + 4)) {
            this.sliderDrag = "blur";
            this.setSliderFromX("blur", x, L);
            return true;
        }
        if (pointInRect(x, y, L.transTog.x - 6, L.transY, L.transTog.w + 8, 20)) {
            BgArt.transOn = !BgArt.transOn;
            BgArt.save();
            PopupGlass.invalidate();
            Paint.all();
            return true;
        }
        if (pointInRect(x, y, L.transSlider.x - 6, L.transSlider.y - 2, L.transSlider.w + 12, L.transSlider.h + 4)) {
            this.sliderDrag = "trans";
            this.setSliderFromX("trans", x, L);
            return true;
        }
        if (pointInRect(x, y, L.leadSlider.x - 6, L.leadSlider.y - 2, L.leadSlider.w + 12, L.leadSlider.h + 4)) {
            this.sliderDrag = "lead";
            this.setSliderFromX("lead", x, L);
            return true;
        }
        if (pointInRect(x, y, L.hkF2k.x, L.hkF2k.y, L.hkF2k.w, L.hkF2k.h)) {
            this.flash(openPreferences() ? "Preferences open: pick Keyboard Shortcuts" : "Could not open Preferences");
            return true;
        }
        if (pointInRect(x, y, L.hkSkin.x, L.hkSkin.y, L.hkSkin.w, L.hkSkin.h)) { this.subHotkeys.toggle(); return true; }
        if (pointInRect(x, y, L.saveBtn.x, L.saveBtn.y, L.saveBtn.w, L.saveBtn.h)) {
            this.saveCurrentProfile();
            return true;
        }
        if (this.scroll.checkDown(x, y)) return true;

        let idx = this.profRowAt(x, y, L);
        if (idx >= 0) {
            let ry = L.listY + (idx - Math.floor(this.scroll.pos)) * L.stepH;
            let B = this.profRowBtns(ry, L);
            if (pointInRect(x, y, B.del.x, B.del.y, B.del.w, B.del.h)) {
                let now = Date.now();
                if (this.confirmDelIdx === idx && now < this.confirmDelUntil) {
                    let removed = Profiles.list.splice(idx, 1)[0];
                    Profiles.save();
                    this.confirmDelIdx = -1;
                    if (this.activeName && removed && this.activeName.toLowerCase() === removed.name.toLowerCase()) this.activeName = "";
                    this.flash("Deleted \"" + (removed ? removed.name : "") + "\"");
                } else {
                    this.confirmDelIdx = idx;
                    this.confirmDelUntil = now + 3000;
                    this.flash("Click ? again to delete");
                }
                this.repaint();
                return true;
            }
            this.confirmDelIdx = -1;
            this.loadProfile(Profiles.list[idx]);
        }
        return true;
    }
    checkRightClickSelf(x, y) {
        return this.open && pointInRect(x, y, this.x, this.y, this.w, this.h);
    }
    checkRightClick(x, y) {
        if (!this.open) return false;
        if (this.subColours.open && this.subColours.checkRightClick(x, y)) return true;
        return this.checkRightClickSelf(x, y);
    }
    checkMoveSelf(x, y) {
        if (!this.open) return false;
        if (this.drag) {
            let ox = this.x, oy = this.y;
            this.x = this.drag.bx0 + (x - this.drag.x0);
            this.y = this.drag.by0 + (y - this.drag.y0);
            this.clampPos();
            let ux = Math.min(ox, this.x) - 6, uy = Math.min(oy, this.y) - 6;
            let uw = Math.max(ox, this.x) + this.w + 12 - ux, uh = Math.max(oy, this.y) + this.h + 12 - uy;
            Paint.rect(ux, uy, uw, uh);
            return true;
        }
        if (this.sliderDrag) {
            this.setSliderFromX(this.sliderDrag, x, this.layout());
            return true;
        }
        if (this.scroll.checkMove(x, y)) return true;
        if (!pointInRect(x, y, this.x, this.y, this.w, this.h)) {
            if (this.hoverProf !== -1) { this.hoverProf = -1; this.repaint(); }
            return false;
        }
        let L = this.layout(), idx = this.profRowAt(x, y, L);
        if (idx !== this.hoverProf) { this.hoverProf = idx; this.repaint(); }
        return true;
    }
    checkMove(x, y) {
        if (!this.open) return false;
        if (this.subHotkeys.open && (this.subHotkeys.drag || this.subHotkeys.scroll.drag)) return this.subHotkeys.checkMove(x, y);
        if (this.subColours.open && (this.subColours.drag || this.subColours.scroll.drag)) return this.subColours.checkMove(x, y);
        if (this.subHotkeys.open && this.subHotkeys.checkMove(x, y)) return true;
        if (this.checkMoveSelf(x, y)) return true;
        return !!(this.subColours.open && this.subColours.checkMove(x, y));
    }
    checkUpSelf() {
        if (this.sliderDrag === "blur") {
            if (BgArt._timer) { clearTimeout(BgArt._timer); BgArt._timer = null; }
            BgArt.invalidate();
            Paint.all();
        }
        let was = !!this.drag;
        this.drag = null;
        this.sliderDrag = null;
        this.scroll.checkUp();
        if (was) { DragSnap.end(); Paint.all(); }
    }
    checkUp() {
        this.subColours.checkUp();
        this.subHotkeys.checkUp();
        this.checkUpSelf();
    }
    mouseLeave() {
        if (!this.open) return;
        if (this.hoverProf !== -1) { this.hoverProf = -1; this.repaint(); }
        if (this.subColours.hoverIdx !== -1) { this.subColours.hoverIdx = -1; this.subColours.repaint(); }
        if (this.subHotkeys.hoverIdx !== -1) { this.subHotkeys.hoverIdx = -1; this.subHotkeys.repaint(); }
    }
    wheelSelf(x, y, step) {
        if (!this.open || !pointInRect(x, y, this.x, this.y, this.w, this.h)) return false;
        this.scroll.wheel(step);
        return true;
    }
    wheel(x, y, step) {
        if (!this.open) return false;
        if (this.subColours.open && this.subColours.wheel(x, y, step)) return true;
        if (this.subHotkeys.open && this.subHotkeys.wheel(x, y, step)) return true;
        return this.wheelSelf(x, y, step);
    }
}
