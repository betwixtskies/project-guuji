class Terminal {
    get cw() { let m = this._cwZ; return m ? (m[TermZoom.key()] || 0) : 0; }
    set cw(v) {
        if (!(v > 0)) { this._cwZ = null; return; }
        if (!this._cwZ) this._cwZ = {};
        this._cwZ[TermZoom.key()] = v;
    }
    cwNow(gr) {
        if (!(this.cw > 0)) { this.cw = TermStyle.metricW(FONTS.Terminal, gr); if (!(this.cw > 0)) this.cw = 8; }
        return this.cw;
    }
    lineHNow() {
        let cw = 0;
        try { cw = this.cw > 0 ? this.cw : (this.tw("W".repeat(40)) / 40); } catch (e) { ErrLog.note("Terminal.lineHNow:18531", e); }
        return Math.max(8, Math.round((cw > 0 ? cw : 8) / TERM_CELL_RATIO));
    }
    helperPreview(h, n) {
        let out = [];
        for (let i = h.logs.length - 1; i >= 0 && out.length < n; i--) {
            let t = entryText(h.logs[i]).replace(/\s+$/, "");
            if (t.trim()) out.unshift(t.length > 140 ? t.slice(0, 137) + "..." : t);
        }
        return out;
    }
    cycleFocus() {
        let cur = TermSessions.active, owner = TermSessions.ownerTab(cur);
        let ring = [owner].concat(HelperMgr.forOwner(owner.id).filter(h => h.bridge && h.bridge.active));
        if (ring.length < 2) { this.log("[*] No helper is running for this tab. Start one: cmd, powershell or gb"); return; }
        let at = ring.indexOf(cur), next = ring[(at + 1) % ring.length];
        if (!TermSessions.switchTo(next.id)) this.log("[!] Could not switch focus right now.");
    }
    termCols() {
        let cw = this.cw > 0 ? this.cw : 8;
        return Math.max(40, Math.min(100, Math.floor((this.termRightEdge() - 80) / cw)));
    }
    touch() { if (Shell.level === 0 && AppState.terminalOpen) Paint.all(); }
	tw(s) {
		s = String(s);
		if (!s) return 0;
		let g = this._mgr;
		if (!g) { try { this._mi = R.CreateImage(1, 1); g = this._mgr = this._mi.GetGraphics(); } catch (e) { ErrLog.note("Terminal.tw:18439", e); } }
		if (g) { try { g.SetTextRenderingHint(TextQ.hint(true)); } catch (e) { ErrLog.note("Terminal.tw:18440", e); } }
		if (!g) return cellCount(s) * (this.cw > 0 ? this.cw : 8);
		let c = this._twc || (this._twc = new Map());
		let ck = TermZoom.cur() + "|" + TextQ.mode + "|" + s;
		let v = c.get(ck);
		if (v === undefined) {
			v = g.CalcTextWidth(s, FONTS.Terminal);
			if (c.size > 4000) c.clear();
			c.set(ck, v);
		}
		return v;
	}
	
    printHelp(topic) {
		if (hasOwn(HELP_ALIASES, topic)) topic = HELP_ALIASES[topic];
        let cols = this.termCols();
        let blocks = list => list.forEach(b => {
            this.log({ text: b.title + ":", color: COL_TERM_GOLD });
            helpFormatRows(b.rows, cols).forEach(l => this.log(l));
            this.log("");
        });
        if (!topic) {
            this.log({ text: "Usage: <command> [arguments]", color: COL_TERM_PINK }, "");
            blocks(HELP_SECTIONS);
            let topics = Object.keys(HELP_DETAILS).concat(HELP_EXTRA_TOPICS);
            helpWrap("Type 'help <topic>' for details. Topics: " + topics.join(", ") + ".", cols).forEach(l => this.log(l));
            return;
        }
        if (topic === "f2k-art1") { this.printArtHelp(1); return; }
        if (topic === "f2k-art2") { this.printArtHelp(2); return; }
        if (topic === "profile") { this.printProfileHelp(); return; }
        if (topic === "db") { this.cmdDb(["db", "-h"]); return; }
        let d = hasOwn(HELP_DETAILS, topic) ? HELP_DETAILS[topic] : null;
        if (!d) { this.log("help: no help topic '" + topic + "'. Try: help"); return; }
        this.log({ text: "Usage: " + d.usage, color: COL_TERM_PINK }, "");
        blocks(d.blocks);
    }

    constructor() {
        this.scroll = new Scrollbar(0, 0, 12, 0);
        this._userScrolled = false;
        this.cw = 0;
        this.geom = null;
        this.inputGeom = null;
        this.selAnchor = null;
        this.selHead = null;
        this.selecting = false;
        this.inAnchor = null;
        this.inSelecting = false;
		this.artDrag = null;
        this.histIdx = -1;
        this.histDraft = "";
        this.pending = null;
        this.neoVisible = false;
        this.groupBar = !!window.GetProperty("Term.GroupBar", false);
        this.inputMode = window.GetProperty("Term.InputMode", "inline") === "box" ? "box" : "inline";
        this.drawerDocked = !!window.GetProperty("Term.DrawerDock", false);
        this.drawerOpen = this.drawerDocked;
        this.drawerProg = this.drawerDocked ? 1 : 0;
        this.drawerAnimOn = !!window.GetProperty("Term.DrawerAnim", true);
        this.drawerSecs = { session: true, tools: false, utils: false, styles: false };
        try { let ds = JSON.parse(window.GetProperty("Term.DrawerSecs", "null")); if (ds && typeof ds === "object") Object.keys(this.drawerSecs).forEach(k => { if (typeof ds[k] === "boolean") this.drawerSecs[k] = ds[k]; }); } catch (e) { ErrLog.note("Terminal.drawerSecs:18624", e); }
        this.drawerHover = "";
        this.drawerDrag = null;
        this._holdTimer = null;
        this._drawerTimer = null;
        this.drawerScroll = new PopupScroll();
        this.drawerScroll.classic = true;
        this.drawerScroll.repaintFn = () => Paint.all();
        this._drawerHits = [];
        this._tabHits = [];
        this._m = null;
        this._drawerBuf = null;
        this._drawerBufW = 0;
        this._drawerBufH = 0;
    }

    clearSelection() { this.selAnchor = null; this.selHead = null; this.selecting = false; }
    selRange() {
        let a = this.selAnchor, b = this.selHead;
        if (!a || !b) return null;
        if (a.line === b.line && a.col === b.col) return null;
        let aFirst = a.line < b.line || (a.line === b.line && a.col <= b.col);
        return aFirst ? { s: a, e: b } : { s: b, e: a };
    }
    selLogs() { return this._selView || AppState.terminalLogs; }
    inlineSel() { return TermStyle.selInline && this.inputMode !== "box" && !Bridge.active; }
    inlinePad() { return this.promptStr().length; }
    inlineLen() { return this.inlinePad() + AppState.terminalBuffer.length; }
    inlineColAt(x, y) {
        let ig = this.inputGeom;
        if (y < ig.rows[0].y + ig.h && x < ig.rows[0].x) return 0;
        return this.inlinePad() + this.inputColAt(x, y);
    }
    inlinePromptSel() {
        let r = this.selRange(), L = this.selLogs().length, P = this.inlinePad();
        if (!r || r.e.line < L) return null;
        let s = Math.min(P, r.s.line < L ? 0 : r.s.col), e = Math.min(P, r.e.col);
        return s < e ? { s: s, e: e } : null;
    }
    lineText(i) { let logs = this.selLogs(); if (this.inlineSel() && i === logs.length) return this.promptStr() + AppState.terminalBuffer; return i >= 0 && i < logs.length ? entryText(logs[i]) : ""; }
    cellW() { return this.cw > 0 ? this.cw : 8; }
    rowEnd(t) {
        let g = this.geom, pad = g ? g.padding : 20;
        let avail = g && g.right ? g.right - pad : this.termRightEdge() - pad * 2;
        return t.length + Math.max(0, Math.ceil((avail - this.tw(t)) / this.cellW()));
    }
    xAt(t, c) { return c <= t.length ? this.tw(t.slice(0, c)) : this.tw(t) + (c - t.length) * this.cellW(); }
    selCols(i, sel, t) {
        let logs = this.selLogs();
        let wrapped = i < sel.e.line && i + 1 < logs.length && isContRow(logs[i + 1]);
        let c0 = i === sel.s.line ? sel.s.col : 0;
        let c1 = i === sel.e.line ? sel.e.col : (wrapped ? t.length : this.rowEnd(t));
        return { c0: c0, c1: c1, wrapped: wrapped };
    }
    getSelectionText() {
        let r = this.selRange();
        if (!r) return "";
        let out = "";
        for (let i = r.s.line; i <= r.e.line; i++) {
            let t = this.lineText(i);
            let k = this.selCols(i, r, t);
            let seg = t.slice(k.c0, k.c1);
            out += k.wrapped ? seg : seg.replace(/ +$/, "");
            if (!k.wrapped && i < r.e.line) out += "\r\n";
        }
        return out;
    }
    selectAllOutput() {
        let logs = this.selLogs();
        this.inAnchor = null;
        if (this.inlineSel()) { this.selAnchor = { line: 0, col: 0 }; this.selHead = { line: logs.length, col: this.inlineLen() }; this.selecting = false; return; }
        if (logs.length === 0) return;
        let last = logs.length - 1;
        this.selAnchor = { line: 0, col: 0 };
        this.selHead = { line: last, col: this.rowEnd(entryText(logs[last])) };
        this.selecting = false;
    }
    startIndex() {
        if (this.geom && typeof this.geom.start === "number") return this.geom.start;
        let logs = this.selLogs();
        let visible = this.geom ? this.geom.visible : 1;
        let maxStart = Math.max(0, logs.length - visible);
        return Math.max(0, Math.min(maxStart, Math.round(this.scroll.pos)));
    }
    posAt(x, y, clampY) {
        if (this.inlineSel()) { let ig = this.inputGeom; if (ig && ig.rows && ig.rows.length && y >= ig.rows[0].y - 4 && y <= ig.rows[ig.rows.length - 1].y + ig.h + 4) return { line: this.selLogs().length, col: this.inlineColAt(x, y) }; }
        let g = this.geom, logs = this.selLogs();
        if (!g || logs.length === 0 || !(g.cw > 0)) return null;
        let areaBottom = g.top + g.visible * g.lineH;
        if (!clampY && (y < g.top || y >= areaBottom)) return null;
        let start = this.startIndex();
        let row = Math.floor((y - g.top) / g.lineH);
        row = Math.max(0, Math.min(g.visible - 1, row));
        let line = start + row;
        let txt = this.lineText(line), target = x - g.padding, col = 0, prev = 0;
		while (col < txt.length) { let w = this.tw(txt.slice(0, col + 1)); if ((prev + w) / 2 > target) break; prev = w; col++; }
        if (col >= txt.length) {
            let end = this.tw(txt);
            if (target > end) col = Math.min(this.rowEnd(txt), txt.length + Math.round((target - end) / g.cw));
        }
        return { line: line, col: col };
    }
	
    inputSelRange() {
        if (this.inlineSel()) {
            let r = this.selRange(), L = this.selLogs().length, P = this.inlinePad();
            if (!r || r.e.line < L) return null;
            let s = Math.max(0, (r.s.line < L ? 0 : r.s.col) - P), e = Math.min(AppState.terminalBuffer.length, Math.max(0, r.e.col - P));
            return s < e ? { s: s, e: e } : null;
        }
        let a = this.inAnchor;
        if (a === null) return null;
        let len = AppState.terminalBuffer.length;
        a = Math.max(0, Math.min(len, a));
        let c = Math.max(0, Math.min(len, AppState.terminalCursor));
        if (a === c) return null;
        return a < c ? { s: a, e: c } : { s: c, e: a };
    }
    deleteInputSel() {
        let r = this.inputSelRange();
        this.inAnchor = null;
        if (!r) return false;
        let b = AppState.terminalBuffer;
        AppState.terminalBuffer = b.slice(0, r.s) + b.slice(r.e);
        AppState.terminalCursor = r.s;
        return true;
    }
    insertText(t) {
        this.deleteInputSel();
        this.clearSelection();
        let buf = AppState.terminalBuffer, pos = Math.min(buf.length, AppState.terminalCursor);
        AppState.terminalBuffer = buf.slice(0, pos) + t + buf.slice(pos);
        AppState.terminalCursor = pos + t.length;
    }
    moveCursor(newPos, extend) {
        if (this.inlineSel()) {
            let L = this.selLogs().length, P = this.inlinePad();
            if (extend) { if (!this.selAnchor) this.selAnchor = { line: L, col: AppState.terminalCursor + P }; this.selHead = { line: L, col: newPos + P }; }
            else this.clearSelection();
            this.inAnchor = null;
            AppState.terminalCursor = newPos;
            return;
        }
        this.clearSelection();
        if (extend) { if (this.inAnchor === null) this.inAnchor = AppState.terminalCursor; }
        else this.inAnchor = null;
        AppState.terminalCursor = newPos;
    }
    inputLayout(lineH) {
        if (Bridge.active) return { bridge: true, nVis: 1, row0: 0, curRow: 0, starts: [0], cur: 0 };
        let buf = AppState.terminalBuffer, cols = this.inputWrapMax(), starts = [0], cells = 0, lim = Math.max(8, cols - cellCount(this.promptStr()));
        for (let i = 0; i < buf.length;) {
            if (buf.charAt(i) === "\n") { starts.push(i + 1); cells = 0; lim = cols; i++; continue; }
            let len = 1, hi = buf.charCodeAt(i);
            if (hi >= 0xD800 && hi <= 0xDBFF && i + 1 < buf.length) {
                let lo = buf.charCodeAt(i + 1);
                if (lo >= 0xDC00 && lo <= 0xDFFF) len = 2;
            }
            let c = cellCount(buf.slice(i, i + len));
            if (cells + c > lim) { starts.push(i); cells = 0; lim = cols; }
            cells += c;
            i += len;
        }
        let cur = Math.max(0, Math.min(buf.length, AppState.terminalCursor));
        if (buf.length > 0 && cur === buf.length && cells >= lim) starts.push(buf.length);
        let curRow = 0;
        for (let r = 0; r < starts.length; r++) if (starts[r] <= cur) curRow = r;
        let maxRows = Math.max(1, Math.floor((AppState.h - 160 - this.statH()) / lineH));
        let nVis = Math.min(starts.length, maxRows);
        let row0 = Math.max(0, Math.min(this.inRow0 || 0, starts.length - nVis));
        if (curRow < row0) row0 = curRow;
        if (curRow >= row0 + nVis) row0 = curRow - nVis + 1;
        this.inRow0 = row0;
        return { starts: starts, nVis: nVis, row0: row0, curRow: curRow, cur: cur };
    }
    drawInput(gr, padding, top, lineH, inp) {
        let buf = AppState.terminalBuffer;
        if (inp.bridge) { Bridge.drawLabel(gr, padding, top, lineH); this.inputGeom = null; return; }
        let blinkOn = !TermStyle.cursorBlink || Math.floor(Date.now() / 500) % 2 === 0, isel = this.inputSelRange(), rows = [];
        for (let k = 0; k < inp.nVis; k++) {
            let r = inp.row0 + k, s = inp.starts[r], e = r + 1 < inp.starts.length ? inp.starts[r + 1] : buf.length;
            let y = top + k * lineH, x0 = padding;
            if (r === 0 && this.inlineSel()) { let pr = this.inlinePromptSel(); if (pr) gr.FillSolidRect(Math.round(padding + this.tw(this.promptStr().slice(0, pr.s))), y, Math.max(1, Math.round(this.tw(this.promptStr().slice(pr.s, pr.e)))), lineH, COL_TERM_SEL); }
            if (r === 0) x0 = this.drawPrompt(gr, padding, y, lineH, this.promptStr());
            rows.push({ x: x0, y: y, s: s, e: e });
            if (isel) {
                let s0 = Math.max(s, isel.s), e0 = Math.min(e, isel.e);
                if (e0 > s0) gr.FillSolidRect(Math.round(x0 + this.tw(buf.slice(s, s0))), y, Math.max(1, Math.round(this.tw(buf.slice(s0, e0)))), lineH, COL_TERM_SEL);
            }
            if (blinkOn && TermStyle.cursorBlock && r === inp.curRow) {
                let bx = Math.round(x0 + this.tw(buf.slice(s, inp.cur))), bw = Math.max(4, Math.round(this.tw(buf.charAt(inp.cur) || " ")));
                gr.FillSolidRect(bx, y + 1, bw, lineH - 2, withAlpha(COL_TERM_PINK, 170));
            }
            if (e > s) gr.GdiDrawText(buf.slice(s, e).replace(/\n/g, ""), FONTS.Terminal, COL_TERM_TEXT, x0, y, this.termRightEdge() - padding - x0, lineH, 0x920);
            if (blinkOn && !TermStyle.cursorBlock && r === inp.curRow) gr.FillSolidRect(Math.round(x0 + this.tw(buf.slice(s, inp.cur))), y + 2, 2, lineH - 4, COL_TERM_PINK);
        }
        this.inputGeom = { rows: rows, h: lineH };
    }
    inputColAt(x, y) {
        let ig = this.inputGeom, buf = AppState.terminalBuffer, len = buf.length;
        if (!ig || !ig.rows || !ig.rows.length) return len;
        let row = ig.rows[ig.rows.length - 1];
        for (let k = 0; k < ig.rows.length; k++) { if (y < ig.rows[k].y + ig.h) { row = ig.rows[k]; break; } }
        let target = x - row.x, i = row.s, prev = 0;
        while (i < row.e) {
            let w = this.tw(buf.slice(row.s, i + 1));
            if ((prev + w) / 2 > target) break;
            prev = w; i++;
        }
        return Math.max(0, Math.min(len, i));
    }

    trimLogsFor(sess) {
        if (!sess) return;
        let logs = sess.logs, cap = LogCfg.maxLines;
        if (cap > 0 && logs.length > cap) {
            let cut = logs.length - cap;
            while (cut < logs.length && isContRow(logs[cut])) cut++;
            logs.splice(0, cut);
            if (sess === TermSessions.active) {
                if (this.selAnchor) this.selAnchor.line -= cut;
                if (this.selHead) this.selHead.line -= cut;
                if ((this.selAnchor && this.selAnchor.line < 0) || (this.selHead && this.selHead.line < 0)) this.clearSelection();
                if (this._userScrolled) this.scroll.pos = Math.max(0, this.scroll.pos - cut);
                this._seenLen -= cut;
            } else {
                if (sess.selAnchor) sess.selAnchor.line -= cut;
                if (sess.selHead) sess.selHead.line -= cut;
                if ((sess.selAnchor && sess.selAnchor.line < 0) || (sess.selHead && sess.selHead.line < 0)) {
                    sess.selAnchor = null; sess.selHead = null; sess.selecting = false;
                }
                if (sess.userScrolled) sess.scrollPos = Math.max(0, sess.scrollPos - cut);
            }
        }
    }
    trimLogs() { this.trimLogsFor(TermSessions.active); }
    calcMetrics(gr) {
        let sf = TextScale.get("ui");
        let compact = AppState.w < 860 || AppState.h < 500;
        let sc = compact ? Math.min(sf, 0.9) : sf;
        let thS = gr ? textHeight(gr, FONTS.Small) : Math.round(14 * sc);
        let thB = gr ? textHeight(gr, FONTS.Bold) : Math.round(16 * sc);
        let pad = Math.max(6, Math.round((compact ? 7 : 10) * sc));
        let gap = Math.max(3, Math.round((compact ? 4 : 5) * sc));
        let boxH = Math.max(22, Math.round(thS + (compact ? 8 : 10)));
        let backW = gr ? Math.max(60, Math.round(gr.CalcTextWidth("\u2190 Back", FONTS.Small) + 18)) : Math.max(64, Math.round(68 * sc));
        let boxW = Math.max(boxH + 2, Math.round(thS + 16));
        let btnH = Math.max(20, Math.round(thS + (compact ? 7 : 10)));
        let secH = Math.max(22, Math.round(thS + (compact ? 8 : 11)));
        let sessH = Math.max(34, Math.round(thS * 2 + (compact ? 10 : 14)));
        let noteH = Math.max(15, Math.round(thS + 4));
        let renW = gr ? Math.max(30, Math.round(gr.CalcTextWidth("Ren", FONTS.Small) + 10)) : Math.max(32, Math.round(34 * sc));
        let delW = Math.max(20, Math.round(thS + 10));
        let maxDw = Math.max(190, Math.floor(AppState.w * (AppState.w < 760 ? 0.42 : 0.34)));
        let wantDw = Math.max(210, Math.round((compact ? 236 : 290) * sc));
        let dw = Math.min(maxDw, wantDw);
        let minTermBody = Math.max(300, Math.round(40 * (this.cw > 0 ? this.cw : 8)));
        let canDock = AppState.w >= 620 && AppState.h >= 280 && (AppState.w - dw) >= minTermBody;
        let m = { sf: sc, compact: compact, thS: thS, thB: thB, pad: pad, gap: gap, boxH: boxH, backW: backW, boxW: boxW,
                  btnH: btnH, secH: secH, sessH: sessH, noteH: noteH, renW: renW, delW: delW, dw: dw, canDock: canDock };
        this._m = m;
        return m;
    }
    dockedActive() {
        let m = this._m || this.calcMetrics(null);
        return !!(this.drawerDocked && m.canDock);
    }
    drawerAreaW() { return this.dockedActive() ? this.drawerWidth() : 0; }
    termRightEdge() { return Math.max(120, AppState.w - this.drawerAreaW()); }
    sbMetrics(rightW) {
        let sbW = Math.max(10, Math.min(18, Math.round(AppState.w / 100)));
        let edge = Math.max(10, Math.min(28, Math.round(AppState.w / 85)));
        let gap = Math.max(8, Math.min(22, Math.round(sbW * 0.8)));
        let x = rightW - edge - sbW;
        return { x: x, w: sbW, textR: x - gap };
    }
    headerButtons(gr) {
        let m = gr ? this.calcMetrics(gr) : (this._m || this.calcMetrics(null));
        let padding = 20, backY = padding - 2;
        let backX = AppState.w - padding - m.backW;
        let docked = !!(this.drawerDocked && m.canDock);
        let menuX = docked ? backX : (backX - 8 - m.boxW);
        return {
            padding: padding, m: m, docked: docked,
            back: { x: backX, y: backY, w: m.backW, h: m.boxH },
            menu: { x: menuX, y: backY, w: docked ? 0 : m.boxW, h: m.boxH }
        };
    }
    drawerWidth() {
        let m = this._m || this.calcMetrics(null);
        return m.dw;
    }
    drawerRect() {
        let dw = this.drawerWidth();
        if (this.dockedActive()) return { x: AppState.w - dw, y: 0, w: dw, visW: dw, h: AppState.h };
        let visW = Math.round(dw * clamp01(this.drawerProg));
        return { x: AppState.w - visW, y: 0, w: dw, visW: visW, h: AppState.h };
    }
    setDrawerOpen(open) {
        if (this.dockedActive()) { this.drawerOpen = true; this.drawerProg = 1; Paint.all(); return; }
        this.drawerOpen = !!open;
        let target = this.drawerOpen ? 1 : 0;
        if (!this.drawerAnimOn || typeof setInterval !== "function") {
            if (this._drawerTimer) { clearInterval(this._drawerTimer); this._drawerTimer = null; }
            this.drawerProg = target;
            Paint.all();
            return;
        }
        if (this._drawerTimer) { clearInterval(this._drawerTimer); this._drawerTimer = null; }
        let start = this.drawerProg, t0 = Date.now(), dur = 180;
        this._drawerTimer = setInterval(() => {
            let t = clamp01((Date.now() - t0) / dur);
            this.drawerProg = start + (target - start) * easeOut(t);
            Paint.all();
            if (t >= 1) {
                clearInterval(this._drawerTimer);
                this._drawerTimer = null;
                this.drawerProg = target;
                Paint.all();
            }
        }, Math.max(12, UiFps.ms()));
    }
    toggleDrawer() { this.setDrawerOpen(!this.drawerOpen); }
    renameSessionDialog(sid) {
        let s = TermSessions.byId(sid);
        if (!s || s.id === 1) return;
        try {
            let nn = utils.InputBox(window.ID, "Enter new session name:", "Rename Session", s.name, true);
            if (nn !== undefined && nn !== null) TermSessions.rename(sid, nn);
        } catch (e) { ErrLog.note("Terminal.renameSessionDialog:18828", e); }
    }
    tabContextMenu(sid, x, y) {
        let s = TermSessions.byId(sid);
        if (!s) return;
        let owner = s.helper ? (TermSessions.byId(s.ownerId) || s) : s, cur = TermSessions.active;
        let m = window.CreatePopupMenu();
        if (!s.helper) {
            m.AppendMenuItem(s.id === 1 ? 3 : 0, 1, "Rename session...");
            m.AppendMenuItem(TermSessions.list.length >= HelperCfg.sessionMax() ? 3 : 0, 2, "New session");
            m.AppendMenuItem(TermSessions.list.length >= HelperCfg.sessionMax() ? 3 : 0, 5, "Split screen");
            m.AppendMenuItem(0, 6, "Change tab colour...");
            m.AppendMenuItem(TabCol.get(TermSessions.ownerTab(s).name) ? 0 : 3, 7, "Reset tab colour");
            if (s.bridge && s.bridge.active) m.AppendMenuItem(0, 3, "Detach xsh (" + s.bridge.name + ")");
            m.AppendMenuSeparator();
        }
        let hs = window.CreatePopupMenu(), anyRun = false;
        HELPER_SHELLS.forEach((kind, k) => {
            let run = HelperMgr.find(owner, kind);
            hs.AppendMenuItem(run ? 0 : 3, 300 + k, HELPER_LABEL[kind] + (run ? "" : "  (not running)"));
            if (run) { hs.CheckMenuItem(300 + k, run === cur); anyRun = true; }
        });
        hs.AppendMenuSeparator();
        hs.AppendMenuItem(owner === cur ? 3 : 0, 310, "Focus this tab");
        hs.AppendTo(m, 0, "Helpers" + (anyRun ? "" : " (none running)"));
        m.AppendMenuSeparator();
        m.AppendMenuItem(0, 4, s.helper ? "Close helper" : (s.pane ? "Close pane" : (s.id === 1 ? "Reset session" : "Close session")));
        let r = m.TrackPopupMenu(x, y);
        if (r === 1) this.renameSessionDialog(s.id);
        else if (r === 2) { if (!TermSessions.create()) this.log("[!] Session limit (" + HelperCfg.sessionMax() + ") or a script is busy."); }
        else if (r === 3) { if (s.bridge && s.bridge.active) s.bridge.stop(); }
        else if (r === 5) { if (TermSessions.active !== s) TermSessions.switchTo(s.id); if (!TermSessions.splitFocused("auto")) this.log("[!] Can't split: the session limit is reached or a script is busy."); }
        else if (r === 4) TermSessions.close(s.id);
        else if (r === 6 || r === 7) {
            let t = TermSessions.ownerTab(s);
            if (r === 7) { TabCol.set(t.name, null); Paint.all(); }
            else mainApp.colourWheel.show(this.tabAccent(t), "Tab " + t.name, rgb => { TabCol.set(t.name, rgb); this.tabColourWarn(rgb); Paint.all(); });
        }
        else if (r >= 300 && r < 303) { let run = HelperMgr.find(owner, HELPER_SHELLS[r - 300]); if (run) HelperMgr.focusLater(run.id); }
        else if (r === 310) HelperMgr.focusLater(owner.id);
    }
    dragTab(x) {
        let d = this.tabDrag;
        d.mx = x;
        if (!d.moved && Math.abs(x - d.x0) < 6) return;
        d.moved = true;
        let g = this._tabGeo;
        let tabs = TermSessions.tabs(), dragged = TermSessions.byId(d.sid);
        if (g && g.step > 0 && dragged && !dragged.helper) {
            let idx = Math.round((d.mx - d.grab - g.startX) / g.step);
            idx = Math.max(0, Math.min(tabs.length - 1, idx));
            let others = tabs.filter(s => s !== dragged);
            let next = others.slice(0, idx).concat([dragged], others.slice(idx));
            if (next.some((s, i) => s !== tabs[i])) TermSessions.reorderTabs(next);
        }
        Paint.all();
    }
    tabColourWarn(rgb) {
        if (!rgb || !TermStyle.cols.bg) return;
        let r = contrastRatio(rgb, TermStyle.cols.bg);
        if (r < 3) this.log("[!] That tab colour is hard to see on this theme (contrast " + r.toFixed(1) + ":1, 3:1 or more is easier). Kept anyway.");
    }
    cmdSelfTest() {
        let pass = 0, warn = 0, bad = 0, pending = 0, started = false, finished = false;
        const say = (tag, text) => { if (tag === "[OK]") pass++; else if (tag === "[--]") warn++; else bad++; this.log(tag + " " + text); };
        const pinSay = (status, msg, okText) => { if (status === "ok") say("[OK]", okText); else if (status === "unset") say("[--]", msg); else if (status === "bad") say("[!!]", msg); else say("[!!]", "no status from the check: " + (msg || "(empty)")); };
        const done = () => { if (started && pending === 0 && !finished) { finished = true; this.log("[selftest] " + pass + " ok, " + bad + " problem(s), " + warn + " not set up"); } };
        const errText = e => (e && e.message) || String(e);
        const check = (name, fn) => { try { fn(); } catch (e) { ErrLog.note("Terminal.check:18897", e); say("[!!]", name + " threw: " + errText(e)); } };
        const later = (name, start) => {
            pending++;
            let settled = false;
            const settle = () => { if (!settled) { settled = true; pending--; done(); } };
            try { start(settle); } catch (e) { ErrLog.note("Terminal.later:18902", e); say("[!!]", name + " threw: " + errText(e)); settle(); }
        };
        check("ids", () => {
            let ids = TermSessions.list.map(s => s.id);
            say(ids.every((id, i) => ids.indexOf(id) === i) ? "[OK]" : "[!!]", "tab ids are unique (" + ids.length + " sessions)");
        });
        check("layouts", () => say(TermSessions.list.every(s => !s.layout || paneLeaves(s.layout, []).every(sid => !!TermSessions.byId(sid))) ? "[OK]" : "[!!]", "split layouts point only at open sessions"));
        check("panes", () => say(TermSessions.list.every(s => { if (!s.pane) return true; let o = TermSessions.byId(s.paneOwner); return !!(o && o.layout && paneLeaves(o.layout, []).indexOf(s.id) >= 0); }) ? "[OK]" : "[!!]", "every pane belongs to a split in its tab"));
        check("settings", () => {
            let probe = "selftest-" + Date.now(), back = "";
            try { window.SetProperty("SelfTest.Probe", probe); back = String(window.GetProperty("SelfTest.Probe", "")); window.SetProperty("SelfTest.Probe", ""); } catch (e) { ErrLog.note("Terminal.cmdSelfTest:18912", e); }
            say(back === probe ? "[OK]" : "[!!]", "saved settings read back correctly");
        });
        check("fonts", () => {
            let face = TermStyle.faceName();
            say(FontProbe.installed(face) ? "[OK]" : "[!!]", "terminal font installed: " + face);
            say(FontProbe.installed("Segoe UI") ? "[OK]" : "[!!]", "UI font installed: Segoe UI");
        });
        check("editor", () => {
            let ed = Editor.pick();
            say(ed ? "[OK]" : "[--]", ed ? "editor: " + ed.path.replace(/^.*[\\\/]/, "") + (ed.custom ? " (yours)" : " (auto-detected)") : "no editor found (npad set \"...\")");
        });
        check("certutil", () => {
            let fso = art1Fso(), cert = (winEnv("SystemRoot") || "C:\\Windows") + "\\System32\\certutil.exe", hasCert = false;
            try { hasCert = fso.FileExists(cert); } catch (e) { ErrLog.note("Terminal.cmdSelfTest:18926", e); }
            say(hasCert ? "[OK]" : "[!!]", "certutil.exe present (the SHA-256 checks use it)");
        });
        later("bridge", settle => Bridge.verify((msg, status) => { pinSay(status, msg, "bridge exe matches its pin"); settle(); }));
        later("spectrum", settle => {
            let spPin = SpectrumFeeder.pin();
            if (!spPin) { say("[--]", "spectrum exe is not pinned"); settle(); return; }
            SpectrumFeeder.hash(h => { if (!h) say("[--]", "spectrum exe not found or unreadable"); else if (h === spPin) say("[OK]", "spectrum exe matches its pin"); else say("[!!]", "spectrum exe changed since you pinned it"); settle(); });
        });
        later("yemk", settle => {
            let libKeys = Object.keys(LibPin.get()).filter(k => LIB_YEMK_FILES.indexOf(k) >= 0);
            if (!libKeys.length) { say("[--]", "yemk scripts are not pinned"); settle(); return; }
            LibPin.verify(libKeys, (msg, status) => { pinSay(status, msg, "yemk scripts match their pins"); settle(); });
        });
        later("yemk-api", settle => {
            if (!ApiPkg.installed()) { say("[--]", "yemk-api is not installed"); settle(); return; }
            ApiPkg.verify((msg, status) => { pinSay(status, msg, "yemk-api matches its pins"); settle(); });
        });
        later("bashrc", settle => BashrcMgr.check(state => { say(state === "ok" ? "[OK]" : (state === "none" || state === "unpinned") ? "[--]" : "[!!]", "~/.bashrc: " + BashrcMgr.reason(state)); settle(); }));
        check("errlog", () => { if (ErrLog.total) this.log("[errlog] " + ErrLog.total + " error(s) caught at " + ErrLog.sites() + " site(s) so far; the first of each is in console.log"); });
        started = true;
        done();
        if (!finished && typeof setTimeout === "function") setTimeout(() => { if (!finished) this.log("[selftest] still waiting on " + pending + " check(s) after 15s"); }, 15000);
    }
    tabAccent(s) { let c = s ? (TabCol.get(s.name) || TabCol.fallback()) : null; return c ? RGB(c[0], c[1], c[2]) : COL_TERM_PINK; }
    paneTotal(s) { return s && s.layout ? paneLeaves(s.layout, []).length : 1; }
    paintTab(gr, s, i, cx, tw, y, h, m, lifted) {
        let acc = this.tabAccent(s);
        let cur = TermSessions.active, act = TermSessions.ownerTab(cur) === s;
        let bAct = !!(s.bridge && s.bridge.active);
        let tid = "tab:sw:" + s.id, xid = "tab:del:" + s.id;
        let hot = this.drawerHover === tid || this.drawerHover === xid;
        let fill = act ? withAlpha(acc, 30) : (hot ? withAlpha(COL_TERM_WHITE, 18) : withAlpha(COL_TERM_WHITE, 8));
        if (lifted) {
            roundBox(gr, cx + 2, y + 4, tw, h, 7, withAlpha(RGB(0, 0, 0), 120), 0);
            fill = withAlpha(acc, 64);
        }
        roundBox(gr, cx, y, tw, h, 7, fill, lifted ? withAlpha(acc, 170) : 0);
        if (act) gr.FillSolidRect(cx + 8, y + h - 2, Math.max(8, tw - 16), 2, acc);
        let closeW = tw >= 68 ? Math.max(16, Math.round(m.thS + 4)) : 0;
        let lightsW = tw >= Math.round(130 * m.sf) ? this.helperLightsWidth(m) : 0;
        let lx = cx + 8, lw = tw - 12 - closeW - lightsW;
        if (bAct || s.unread) {
            try { gr.SetSmoothingMode(4); } catch (e) { ErrLog.note("Terminal.paintTab:18965", e); }
            gr.FillEllipse(cx + 6, y + Math.round(h / 2) - 3, 5, 5, bAct ? COL_TERM_GOLD : acc);
            try { gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("Terminal.paintTab:18967", e); }
            lx += 9; lw -= 9;
        }
        if (lightsW) this.paintHelperLights(gr, s, cx, tw, y, h, closeW, m);
        let pn = TabCol.paneCount() ? this.paneTotal(s) : 1;
        let lbl = (pn > 1 ? "[" + pn + "] " : "") + (i + 1) + ": " + s.name;
        gr.GdiDrawText(lbl, FONTS.Small, act || lifted ? COL_TERM_WHITE : (hot ? COL_TERM_TEXT : withAlpha(COL_TERM_TEXT, 195)), lx, y, Math.max(12, lw), h, DT_ELLIPSIS_VCENTER);
        this._tabHits.push({ id: tid, sid: s.id, x: cx, y: y, w: tw - closeW, h: h });
        if (closeW > 0) {
            let rx = cx + tw - closeW - 3, ry = y + 3, rh = h - 6;
            if (this.drawerHover === xid) roundBox(gr, rx, ry, closeW, rh, 5, withAlpha(AppState.colors.toriiRed, 48), 0);
            gr.GdiDrawText(s.id === 1 ? "\u21BA" : "\u00D7", FONTS.Small, this.drawerHover === xid ? AppState.colors.toriiRed : withAlpha(COL_TERM_TEXT, 145), rx, ry, closeW, rh, DT_CENTRE_ELLIPSIS);
            this._tabHits.push({ id: xid, sid: s.id, x: rx, y: ry, w: closeW, h: rh });
        }
    }
    helperLightsWidth(m) {
        let d = Math.max(6, Math.round(m.thS * 0.38)), gap = Math.max(4, Math.round(d * 0.8));
        return d * HELPER_SHELLS.length + gap * (HELPER_SHELLS.length - 1) + 6;
    }
    paintHelperLights(gr, owner, cx, tw, y, h, closeW, m) {
        let d = Math.max(6, Math.round(m.thS * 0.38)), gap = Math.max(4, Math.round(d * 0.8));
        let total = d * HELPER_SHELLS.length + gap * (HELPER_SHELLS.length - 1);
        let x0 = cx + tw - closeW - 6 - total, cy = y + Math.round((h - d) / 2);
        let cur = TermSessions.active, hover = this.drawerHover;
        try { gr.SetSmoothingMode(4); } catch (e) { ErrLog.note("Terminal.paintHelperLights:18991", e); }
        HELPER_SHELLS.forEach((kind, k) => {
            let x = x0 + k * (d + gap), run = HelperMgr.find(owner, kind), col = HELPER_COL[kind];
            if (run) {
                let hid = "tab:hlp:" + run.id;
                gr.FillEllipse(x, cy, d, d, col);
                if (run === cur) gr.DrawEllipse(x - 3, cy - 3, d + 6, d + 6, 1.5, COL_TERM_PINK);
                else if (hover === hid) gr.DrawEllipse(x - 3, cy - 3, d + 6, d + 6, 1, withAlpha(col, 170));
                this._tabHits.push({ id: hid, sid: run.id, x: x - 2, y: cy - 2, w: d + 4, h: d + 4 });
            } else {
                gr.FillEllipse(x, cy, d, d, withAlpha(col, 40));
                gr.DrawEllipse(x, cy, d, d, 1, withAlpha(col, 120));
            }
        });
        try { gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("Terminal.paintHelperLights:19005", e); }
    }
    drawTopTabs(gr, startX, endX, y, h, m) {
        this._tabHits = [];
        this._tabGeo = null;
        let avail = endX - startX;
        if (avail < 70) return;
        let tabs = TermSessions.tabs(), plusW = h, gap = 6, count = tabs.length;
        let forTabs = avail - plusW - gap;
        let maxTW = Math.max(100, Math.round(156 * m.sf)), minTW = Math.max(46, Math.round(56 * m.sf));
        let tw = Math.min(maxTW, Math.floor((forTabs - gap * (count - 1)) / Math.max(1, count)));
        let cx = startX;
        if (tw >= minTW) {
            let d = this.tabDrag && this.tabDrag.moved ? this.tabDrag : null, anim = this._tabX || (this._tabX = {}), moving = false, lift = null;
            let step = tw + gap, lastX = startX + (count - 1) * step;
            this._tabGeo = { startX: startX, step: step };
            for (let i = 0; i < count; i++) {
                let s = tabs[i], slotX = startX + i * step, drawX = slotX;
                if (d && d.sid === s.id) {
                    drawX = Math.max(startX, Math.min(lastX, d.mx - d.grab));
                    anim[s.id] = drawX;
                    lift = { s: s, i: i, x: drawX };
                    roundBox(gr, slotX, y, tw, h, 7, withAlpha(COL_TERM_PINK, 22), 0);
                    continue;
                }
                let p = anim[s.id];
                if (p === undefined || typeof setTimeout !== "function") p = slotX;
                else { p += (slotX - p) * 0.35; if (Math.abs(slotX - p) < 0.5) p = slotX; else moving = true; }
                anim[s.id] = p;
                this.paintTab(gr, s, i, p, tw, y, h, m, false);
            }
            if (lift) this.paintTab(gr, lift.s, lift.i, lift.x, tw, y, h, m, true);
            if (moving && !this._tabAnimT) this._tabAnimT = setTimeout(() => { this._tabAnimT = null; Paint.all(); }, 16);
            cx = startX + count * step;
        } else {
            let w0 = Math.max(40, forTabs);
            let cur = TermSessions.active, owner = TermSessions.ownerTab(cur);
            let idx = tabs.indexOf(owner) + 1;
            roundBox(gr, cx, y, w0, h, 7, withAlpha(this.tabAccent(owner), 30), 0);
            gr.FillSolidRect(cx + 8, y + h - 2, Math.max(8, w0 - 16), 2, this.tabAccent(owner));
            gr.GdiDrawText("[" + idx + "/" + count + "] " + owner.name, FONTS.Small, COL_TERM_WHITE, cx + 8, y, w0 - 14, h, DT_ELLIPSIS_VCENTER);
            this._tabHits.push({ id: "tab:sw:" + owner.id, sid: owner.id, x: cx, y: y, w: w0, h: h });
            cx += w0 + gap;
        }
        let dis = TermSessions.list.length >= HelperCfg.sessionMax();
        let plusHot = !dis && this.drawerHover === "tab:new";
        roundBox(gr, cx, y, plusW, h, 7, dis ? withAlpha(COL_TERM_WHITE, 5) : (plusHot ? withAlpha(COL_TERM_PINK, 42) : withAlpha(COL_TERM_WHITE, 10)), 0);
        gr.GdiDrawText("+", FONTS.Small, dis ? withAlpha(COL_TERM_TEXT, 70) : (plusHot ? COL_TERM_PINK : COL_TERM_TEXT), cx, y, plusW, h, DT_CENTRE_ELLIPSIS);
        if (!dis) this._tabHits.push({ id: "tab:new", x: cx, y: y, w: plusW, h: h });
    }
    styleSegAction(k, v) {
        const has = (list, x) => list.indexOf(x) >= 0;
        if (k === "export") { this.exportAsciiArt("", false); return true; }
        if (k === "art") {
            if (!has(ASCII_STYLES, v)) return false;
            if (v === "custom" && !AsciiCfg.customPath) { this.startCustomBrowse(); return true; }
            AsciiCfg.set(v); AsciiUI.apply(); return true;
        }
        if (k === "layout") { if (!has(["side", "stacked"], v)) return false; AsciiCfg.layout = v; AsciiCfg.save(); AsciiUI.apply(); return true; }
        if (k === "anim") { if (!has(ASCII_ANIMS, v)) return false; AsciiCfg.setAnim(v, AsciiCfg.speed); syncAsciiTimer(); AsciiUI.apply(); return true; }
        if (k === "colour") { if (!has(["gradient", "accent", "gold", "text"], v)) return false; AsciiCfg.colour = v; AsciiCfg.save(); AsciiUI.apply(); return true; }
        if (k === "level") { if (!has(["basic", "advanced", "full"], v)) return false; AsciiCfg.level = v; AsciiCfg.save(); AsciiUI.apply(); return true; }
        if (k === "info" || k === "gtoggle") {
            if (v !== "on" && v !== "off") return false;
            if (k === "info") AsciiCfg.info = v === "on"; else AsciiCfg.gradOn = v === "on";
            AsciiCfg.save(); AsciiUI.apply(); return true;
        }
        if (k === "look") { if (v !== "classic" && v !== "restrained") return false; if ((TermStyle.look === "classic") !== (v === "classic")) TermStyle.toggleLook(); return true; }
        if (k === "cursor") { if (v !== "bar" && v !== "block") return false; if (TermStyle.cursorBlock !== (v === "block")) TermStyle.toggleCursor(); return true; }
        if (k === "blink") { if (v !== "on" && v !== "off") return false; if (TermStyle.cursorBlink !== (v === "on")) TermStyle.toggleBlink(); return true; }
        const steps = { speed: [0.25, 0.25, 4, 1], opacity: [0.05, 0.2, 1, 1], indent: [1, 0, 12, 0], gap: [1, 0, 16, 4] };
        if (steps[k] && has(["+", "-", "0"], v)) {
            let st = steps[k], cur = AsciiCfg[k], next = v === "0" ? st[3] : cur + (v === "+" ? st[0] : -st[0]);
            AsciiCfg[k] = Math.round(Math.min(st[2], Math.max(st[1], next)) * 100) / 100;
            AsciiCfg.save(); AsciiUI.apply(); return true;
        }
        return false;
    }
    styleAction(id) {
        let p = id.split(":"), k = p[1], v = p[2];
        if (this.styleSegAction(k, v)) { Paint.all(); return; }
        if (k === "prev" || k === "next") TermStyle.cycle(k === "next" ? 1 : -1);
        else if (k === "fit") { TermStyle.fitOn = !TermStyle.fitOn; TermStyle.save(); }
        else if (k === "inmode") {
            if (this.inputMode === "box") { this.inputMode = "inline"; TermStyle.selInline = true; }
            else if (TermStyle.selInline) TermStyle.selInline = false;
            else {
                this.inputMode = "box";
                TermSessions.list.forEach(s => { if (Array.isArray(s.logs)) s.logs = s.logs.filter(e => !(e && typeof e === "object" && e.prompt === true && !e.cont && !String(e.text || "").trim())); });
            }
            TermStyle.save();
            try { window.SetProperty("Term.InputMode", this.inputMode); } catch (e) { ErrLog.note("Terminal.styleAction:19064", e); }
        }
        else if (k === "tab") {
            if (v === "count") TabCol.togglePaneCount();
            else if (v === "wheel") { let cur = TabCol.fallback(); mainApp.colourWheel.show(cur ? RGB(cur[0], cur[1], cur[2]) : COL_TERM_PINK, "Default tab colour", rgb => { TabCol.setDefault(rgb); this.tabColourWarn(rgb); Paint.all(); }); return; }
            else if (v === "reset") TabCol.setDefault(null);
            else { let p = TAB_PRESETS[parseInt(v, 10)]; if (p) { TabCol.setDefault(p[1]); this.tabColourWarn(p[1]); } }
        }
        else if (k === "slot") {
            mainApp.colourWheel._nextSlot = v; mainApp.colourWheel.show(TermStyle.colOf(v), "Terminal " + v, rgb => {
                TermStyle.setColour(v, rgb);
                Paint.all();
            });
            return;
        }
        else if (k === "pre") TermStyle.preset(v);
        else if (k === "cursor") TermStyle.toggleCursor();
        else if (k === "blink") TermStyle.toggleBlink();        else if (k === "look") TermStyle.toggleLook(); else if (k === "ascii") AsciiUI.cycleStyle(); else if (k === "anim") AsciiUI.cycleAnim(); else if (k === "layout") AsciiUI.toggleLayout(); else if (k === "asciireset") AsciiUI.reset(); else if (k === "colour") AsciiUI.cycleColour(); else if (k === "import") this.startCustomBrowse(); else if (k === "profile") AsciiUI.nextProfile(); else if (k === "psave") AsciiUI.saveProfile(); else if (k === "pdel") AsciiUI.deleteProfile(); else if (k === "level") AsciiUI.cycleVal("level", ["basic", "advanced", "full"]); else if (k === "speed") AsciiUI.cycleVal("speed", [0.5, 1, 2, 3]); else if (k === "opacity") AsciiUI.cycleVal("opacity", [1, 0.85, 0.7, 0.5]); else if (k === "indent") AsciiUI.cycleVal("indent", [0, 1, 2, 4, 6, 8]); else if (k === "gap") AsciiUI.cycleVal("gap", [0, 2, 4, 6, 8, 12]); else if (k === "info") AsciiUI.toggleInfo(); else if (k === "gtoggle") AsciiUI.toggleGrad(); else if (k === "gtop") AsciiUI.pickGrad("Top"); else if (k === "gbot") AsciiUI.pickGrad("Bot"); else if (k === "greset") AsciiUI.resetGrad(); else if (k === "reset") TermStyle.reset(); // idc anymore lol
        Paint.all();
    }
    buildDrawerItems(innerW, m) {
        let items = [], cy = 0, gap = m.gap, narrow = innerW < 215;
        const addBtn = (id, label, x, y, w, h, style, disabled) => {
            let pal = typeof id === "string" && id.indexOf("sty:pre:") === 0 ? TermStyle.presets[id.slice(8)] : null;
            items.push({ kind: pal ? "preset" : "btn", id: id, label: label, x: x, y: y, w: w, h: h, style: style || "idle", disabled: !!disabled, pal: pal || null });
        };
        const addRow = (defs, bh) => {
            bh = bh || m.btnH;
            let xs = splitLine(innerW, defs.length, gap);
            defs.forEach((d, i) => addBtn(d[0], d[1], xs[i].x, cy, xs[i].w, bh, d[2] || "idle", d[3]));
            cy += bh + gap;
        };
        const addSec = (key, title, badge) => {
            items.push({ kind: "sec", id: "sec:" + key, key: key, title: title, badge: badge || "", x: 0, y: cy, w: innerW, h: m.secH });
            cy += m.secH + gap;
        };

        addSec("session", "Session Manager", TermSessions.list.length + "/" + HelperCfg.sessionMax());
        if (this.drawerSecs.session) {
            const sq = m.btnH, ind = sq + 10;
            TermSessions.tabs().forEach((t, ti) => {
                let kids = HelperMgr.forOwner(t.id), tk = TreeState.tabKey(t), open = TreeState.get(tk);
                let cur = TermSessions.active, here = TermSessions.ownerTab(cur) === t;
                let bAct = !!(t.bridge && t.bridge.active), canRen = t.id !== 1;
                let actW = (canRen ? m.renW + 4 : 0) + m.delW + 6;
                let byBtn = cy + Math.round((m.sessH - m.btnH) / 2), sqY = cy + Math.round((m.sessH - sq) / 2);
                let tail = t.cwd ? (t.cwd.replace(/^.*[\\\/]/, "") || t.cwd) : "~";
                let sub = (bAct ? "xsh: " + t.bridge.name : tail) + (kids.length ? "   " + kids.length + (kids.length > 1 ? " helpers" : " helper") : "");
                addBtn("tree:" + tk, open ? "-" : "+", 0, sqY, sq, sq, "idle", kids.length === 0);
                items.push({ kind: "sess", id: "sess:sw:" + t.id, sid: t.id, acc: this.tabAccent(t), title: "[" + (ti + 1) + "] " + t.name,
                             sub: sub, act: here, unread: !!t.unread, bAct: bAct, x: sq + 6, y: cy, w: Math.max(40, innerW - actW - sq - 6), h: m.sessH });
                if (canRen) addBtn("sess:ren:" + t.id, "Ren", innerW - m.renW - m.delW - 4, byBtn, m.renW, m.btnH, "idle");
                addBtn("sess:del:" + t.id, t.id === 1 ? "\u21BA" : "\u00D7", innerW - m.delW, byBtn, m.delW, m.btnH, "danger");
                cy += m.sessH + gap;
                if (!open) return;
                kids.forEach(h => {
                    let hk = TreeState.helperKey(t, h), hopen = TreeState.get(hk), focus = TermSessions.active === h;
                    let hh = Math.max(m.btnH + 6, Math.round(m.sessH * 0.7)), hsq = Math.max(16, m.btnH - 4);
                    let hy = cy, hsqY = hy + Math.round((hh - hsq) / 2), hByBtn = hy + Math.round((hh - m.btnH) / 2);
                    let bx = ind + hsq + 6, hActW = m.renW + 4 + m.delW + 6;
                    addBtn("tree:" + hk, hopen ? "-" : "+", ind, hsqY, hsq, hsq, "idle", false);
                    items.push({ kind: "sess", id: "sess:sw:" + h.id, sid: h.id, title: (focus ? "\u25B8 " : "") + HELPER_LABEL[h.helper],
                                 sub: focus ? "focused" : "running", act: false, unread: false, bAct: false, col: HELPER_COL[h.helper],
                                 x: bx, y: hy, w: Math.max(40, innerW - hActW - bx), h: hh });
                    addBtn("sess:ren:" + h.id, "Ren", innerW - m.renW - m.delW - 4, hByBtn, m.renW, m.btnH, "idle");
                    addBtn("sess:del:" + h.id, "\u00D7", innerW - m.delW, hByBtn, m.delW, m.btnH, "danger");
                    cy += hh + gap;
                    if (hopen) {
                        let lines = this.helperPreview(h, HELPER_PREVIEW_LINES);
                        if (!lines.length) lines = ["(no output yet)"];
                        lines.forEach(line => {
                            items.push({ kind: "note", text: line, x: bx + 4, y: cy, w: innerW - bx - 4, h: m.noteH });
                            cy += m.noteH;
                        });
                        cy += gap;
                    }
                });
            });
            if (Bridge.active) {
                addRow([["sess:new", narrow ? "+ New" : "+ NEW SESSION", "accent", TermSessions.list.length >= HelperCfg.sessionMax()], ["sess:detach", narrow ? "Detach" : "DETACH XSH", "danger"]], m.btnH);
            } else {
                addRow([["sess:new", "+ NEW SESSION", "accent", TermSessions.list.length >= HelperCfg.sessionMax()]], m.btnH);
            }
            let bgXsh = TermSessions.list.filter(s => s !== TermSessions.active && s.bridge && s.bridge.active).length;
            items.push({ kind: "note", text: bgXsh ? (bgXsh + " bg xsh throttled (~300ms)") : "Ctrl+1..9 tabs  \u2022  1 script at a time", x: 2, y: cy, w: innerW - 4, h: m.noteH });
            cy += m.noteH + gap;
        }

        let pbState = fb.IsPlaying ? (fb.IsPaused ? "Paused" : "Playing") : "Stopped";
        addSec("tools", "Useful Tools", pbState);
        if (this.drawerSecs.tools) {
            addRow([
                ["tool:prev", ICONS.prev],
                ["tool:play", (fb.IsPlaying && !fb.IsPaused) ? "||" : ICONS.play, "accent"],
                ["tool:stop", ICONS.stop, "danger"],
                ["tool:next", ICONS.next],
                ["tool:np", "NP"]
            ], m.btnH);
            let hObj = XshHosts.get(), hNames = Object.keys(hObj);
            if (hNames.length) {
                items.push({ kind: "note", text: "xsh attach:", x: 2, y: cy, w: innerW - 4, h: m.noteH });
                cy += m.noteH + 2;
                hNames.slice(0, 6).forEach(hn => {
                    addBtn("tool:xshnew:" + hn, hn, 0, cy, innerW, m.btnH, "accent", TermSessions.list.length >= HelperCfg.sessionMax());
                    cy += m.btnH + gap;
                });
            } else {
                addRow([["tool:xshhelp", "xsh hosts: none (keyhelp)"]], m.btnH);
            }
            addRow([["cmd:neofetch", "neofetch"], ["cmd:ifconfig", "ifconfig"]], m.btnH);
            addRow([["cmd:lrc status", "lrc status"], ["cmd:db -t", "db -t"]], m.btnH);
        }

        addSec("styles", "Terminal Styles", TermStyle.badge());
        if (this.drawerSecs.styles) {
            TermStyle.ensure();
            items.push({ kind: "note", text: "Font", x: 2, y: cy, w: innerW - 4, h: m.noteH });
            cy += m.noteH + 2;
            let aw = Math.max(m.btnH, 28), fw = innerW - aw * 2 - gap * 2;
            addBtn("sty:prev", "<", 0, cy, aw, m.btnH, "idle");
            addBtn("sty:next", TermStyle.shortName(), aw + gap, cy, fw, m.btnH, "accent");
            addBtn("sty:next", ">", innerW - aw, cy, aw, m.btnH, "idle");
            cy += m.btnH + gap;
            addRow([
                ["sty:fit", "Match size: " + (TermStyle.fitOn ? "On" : "Off"), TermStyle.fitOn ? "on" : "idle"],
                ["sty:inmode", "Input: " + (this.inputMode === "box" ? "Box" : TermStyle.selInline ? "Inline (Termux)" : "Inline (Local)"), this.inputMode === "inline" ? "on" : "idle"]
            ], m.btnH);
            items.push({ kind: "note", text: "Colours", x: 2, y: cy, w: innerW - 4, h: m.noteH });
            cy += m.noteH + 2;
            let sl = TermStyle.slots, sws = splitLine(innerW, 3, gap);
            for (let r = 0; r < 2; r++) {
                for (let c = 0; c < 3; c++) {
                    let k = sl[r * 3 + c];
                    items.push({ kind: "sw", id: "sty:slot:" + k[0], x: sws[c].x, y: cy, w: sws[c].w, h: m.btnH, col: TermStyle.colOf(k[0]), label: k[1], sel: false });
                }
                cy += m.btnH + gap;
            }
            items.push({ kind: "note", text: "Presets", x: 2, y: cy, w: innerW - 4, h: m.noteH });
            cy += m.noteH + 2;
            addRow([["sty:pre:Sakura", "Sakura"], ["sty:pre:Torii", "Torii"], ["sty:pre:Ink", "Ink"]], m.btnH);
            addRow([["sty:pre:Moss", "Moss"], ["sty:pre:Paper", "Paper"], ["sty:reset", "Reset", "danger"]], m.btnH);
            items.push({ kind: "note", text: "New session tabs", x: 2, y: cy, w: innerW - 4, h: m.noteH });
            cy += m.noteH + 2;
            let tcs = splitLine(innerW, 3, gap);
            for (let r = 0; r < 2; r++) {
                for (let c = 0; c < 3; c++) {
                    let idx = r * 3 + c, p = TAB_PRESETS[idx];
                    if (p) items.push({ kind: "sw", id: "sty:tab:" + idx, x: tcs[c].x, y: cy, w: tcs[c].w, h: m.btnH, col: RGB(p[1][0], p[1][1], p[1][2]), label: p[0], sel: false });
                }
                cy += m.btnH + gap;
            }
            addRow([["sty:tab:wheel", "Custom"], ["sty:tab:reset", "Default"]], m.btnH);
            addRow([["sty:tab:count", "Pane count: " + (TabCol.paneCount() ? "On" : "Off")]], m.btnH);
cy += gap * 3;
items.push({ kind: "note", text: "ASCII art", x: 2, y: cy, w: innerW - 4, h: m.noteH }); cy += m.noteH + 2;
const aLbl = Math.max(60, Math.round(64 * m.sf)), aSegW = innerW - aLbl - gap, aMin = Math.max(44, Math.round(60 * m.sf));
const addSeg = (label, opts, cur, idp) => { 
    let per = Math.max(1, Math.floor((aSegW + gap) / (aMin + gap))), first = true;
    for (let i = 0; i < opts.length; i += per) {
        let chunk = opts.slice(i, i + per), xs = splitLine(aSegW, chunk.length, gap);
        if (first) items.push({ kind: "note", text: label, x: 2, y: cy + Math.round((m.btnH - m.noteH) / 2), w: aLbl - 4, h: m.noteH });
        first = false;
        chunk.forEach((o, j) => addBtn(idp + o[0], o[1], aLbl + xs[j].x, cy, xs[j].w, m.btnH, o[0] === cur ? "accent" : "idle", false));
        cy += m.btnH + gap;
    }
};
const addStep = (label, key, valText) => {
    let bw = Math.floor((aSegW - gap * 2) / 3);
    items.push({ kind: "note", text: label, x: 2, y: cy + Math.round((m.btnH - m.noteH) / 2), w: aLbl - 4, h: m.noteH });
    addBtn("sty:" + key + ":-", "-", aLbl, cy, bw, m.btnH, "idle", false);
    addBtn("sty:" + key + ":0", valText, aLbl + bw + gap, cy, bw, m.btnH, "idle", false);
    addBtn("sty:" + key + ":+", "+", aLbl + (bw + gap) * 2, cy, aSegW - (bw + gap) * 2, m.btnH, "idle", false);
    cy += m.btnH + gap;
};
addSeg("Art", [["sakura", "Sakura"], ["modern", "Modern"], ["modern_small", "Small"], ["both", "Both"], ["custom", "Custom"]], AsciiCfg.style, "sty:art:");
addSeg("Layout", [["side", "Side"], ["stacked", "Stacked"]], AsciiCfg.layout, "sty:layout:");
addSeg("Motion", [["none", "Off"], ["wave", "Wave"], ["pulse", "Pulse"], ["shimmer", "Shimmer"], ["rainbow", "Rainbow"]], AsciiCfg.anim, "sty:anim:");
addSeg("Colour", [["gradient", "Gradient"], ["accent", "Accent"], ["gold", "Gold"], ["text", "Text"]], AsciiCfg.colour, "sty:colour:");
addSeg("Detail", [["basic", "Basic"], ["advanced", "Advanced"], ["full", "Full"]], AsciiCfg.level, "sty:level:");
addRow([["sty:import", "Import .txt"], ["sty:export", "Export .txt"], ["sty:asciireset", "Reset art"]], m.btnH);
addRow([["sty:profile", "Profile: " + AsciiUI.profileLabel()]], m.btnH);
addRow([["sty:psave", "Save profile"], ["sty:pdel", "Delete profile", "danger"]], m.btnH);
if (AsciiCfg.level !== "basic") {
    cy += gap * 2;
    addStep("Speed", "speed", AsciiCfg.speed + "x");
    addStep("Opacity", "opacity", Math.round(AsciiCfg.opacity * 100) + "%");
    addStep("Indent", "indent", String(AsciiCfg.indent));
    addStep("Gap", "gap", String(AsciiCfg.gap));
    addSeg("Info", [["on", "On"], ["off", "Off"]], AsciiCfg.info ? "on" : "off", "sty:info:");
}
if (AsciiCfg.level === "full") {
    addSeg("Gradient", [["on", "On"], ["off", "Off"]], AsciiCfg.gradOn ? "on" : "off", "sty:gtoggle:");
    addRow([["sty:gtop", "Top colour"], ["sty:gbot", "Bottom colour"], ["sty:greset", "Reset gradient", "danger"]], m.btnH);
}
cy += gap * 3;
items.push({ kind: "note", text: "Terminal", x: 2, y: cy, w: innerW - 4, h: m.noteH }); cy += m.noteH + 2;
addSeg("Look", [["restrained", "Restrained"], ["classic", "Classic"]], TermStyle.look === "classic" ? "classic" : "restrained", "sty:look:");
addSeg("Cursor", [["bar", "Bar"], ["block", "Block"]], TermStyle.cursorBlock ? "block" : "bar", "sty:cursor:");
addSeg("Blink", [["on", "On"], ["off", "Off"]], TermStyle.cursorBlink ? "on" : "off", "sty:blink:");        }

        addSec("utils", "Utilities", "");
        if (this.drawerSecs.utils) {
            addRow([["util:copy", "Copy All"], ["util:save", "Save Log"]], m.btnH);
            addRow([["util:tail", "Live Log"], ["util:clear", "Clear", "danger"]], m.btnH);
addRow([["util:keep", "Keep session on reload: " + (SessionKeep.on ? "On" : "Off")]], m.btnH);
addRow([["util:keeppanes", "Keep split panes on reload: " + (PaneKeep.on ? "On" : "Off")]], m.btnH);
addRow([["util:clearneo", "Clear removes neofetch: " + (ClearCfg.neo ? "On" : "Off")]], m.btnH);
addRow([["util:attachmode", "xsh attach: " + (XshAttachCfg.inline ? "Inline" : "New tab")]], m.btnH);
            cy += gap * 3;
            let lblW = Math.max(48, Math.round(56 * m.sf)), bw = Math.floor((innerW - lblW - gap * 2) / 3);
            items.push({ kind: "note", text: "Text", x: 2, y: cy + Math.round((m.btnH - m.noteH) / 2), w: lblW - 4, h: m.noteH });
            addBtn("util:ts-", "-", lblW, cy, bw, m.btnH, "idle");
            addBtn("util:ts0", Math.round(TextScale.getUser("terminal") * TermZoom.of(TermSessions.active) * 100) + "%", lblW + bw + gap, cy, bw, m.btnH, "idle");
            addBtn("util:ts+", "+", lblW + (bw + gap) * 2, cy, innerW - lblW - (bw + gap) * 2, m.btnH, "idle");
            cy += m.btnH + gap;
            items.push({ kind: "note", text: "Opacity", x: 2, y: cy + Math.round((m.btnH - m.noteH) / 2), w: lblW - 4, h: m.noteH });
            addBtn("util:op-", "-", lblW, cy, bw, m.btnH, "idle");
            addBtn("util:op0", Math.round(AppState.termOpacity * 100) + "%", lblW + bw + gap, cy, bw, m.btnH, "idle");
            addBtn("util:op+", "+", lblW + (bw + gap) * 2, cy, innerW - lblW - (bw + gap) * 2, m.btnH, "idle");
            cy += m.btnH + gap;
            cy += gap * 3;
            let dockProp = !!window.GetProperty("Term.DrawerDock", false);
            addRow([
                ["util:danim", "Slide: " + (this.drawerAnimOn ? "On" : "Off"), this.drawerAnimOn ? "on" : "idle"],
                ["util:dock", "Dock: " + (dockProp ? "On*" : "Off*"), dockProp ? "on" : "idle"],
                ["util:grp", "Bars: " + (this.groupBar ? "On" : "Off"), this.groupBar ? "on" : "idle"]
            ], m.btnH);
            cy += gap * 3;
            if (narrow) {
                addRow([["cmd:yemk-setup-storage status", "Storage"], ["util:killsrv", "Kill All", "danger"]], m.btnH);
                addRow([["util:reload", "Reload"]], m.btnH);
            } else {
                addRow([["cmd:yemk-setup-storage status", "Storage"], ["util:killsrv", "Kill All", "danger"], ["util:reload", "Reload"]], m.btnH);
            }
        }

        return { items: items, contentH: Math.max(40, cy) };
    }
    drawDrawer(gr, H) {
        this._drawerHits = [];
        let docked = this.dockedActive();
        if (!docked && this.drawerProg <= 0.005) return;
        let dr = this.drawerRect(), m = H.m, pad = m.pad;
        let bx = dr.x + pad, by = H.back.y + H.back.h + 12, bh = Math.max(40, dr.h - by - pad);

        let sbW = 10;
        let L = this.buildDrawerItems(dr.w - pad * 2, m);
        let needBar = L.contentH > bh;
        if (needBar) L = this.buildDrawerItems(dr.w - pad * 2 - sbW - 4, m);
        let innerW = needBar ? (dr.w - pad * 2 - sbW - 4) : (dr.w - pad * 2);

        this.drawerScroll.x = dr.x + dr.w - pad - sbW + 3;
        this.drawerScroll.y = by;
        this.drawerScroll.w = 6;
        this.drawerScroll.h = bh;
        this.drawerScroll.total = Math.max(1, L.contentH);
        this.drawerScroll.visible = bh;
        this.drawerScroll.clamp();
        let sy = Math.round(this.drawerScroll.pos);

        if (!docked) gr.FillSolidRect(dr.x - 10, 0, 10, dr.h, RGBA(0, 0, 0, Math.round((TermStyle.isLight() ? 26 : 115) * this.drawerProg)));
        gr.FillSolidRect(dr.x, 0, dr.visW + 2, dr.h, COL_TERM_BG_RGB);
        gr.DrawLine(dr.x, 0, dr.x, dr.h, 1, docked ? withAlpha(COL_TERM_TEXT, 22) : withAlpha(COL_TERM_PINK, 110));
        gr.DrawLine(dr.x + pad, by - 6, dr.x + dr.w - pad, by - 6, 1, withAlpha(COL_TERM_TEXT, 22));

        let bw = Math.max(1, Math.floor(innerW)), bhInt = Math.max(1, Math.floor(bh));
        if (!this._drawerBuf || this._drawerBufW !== bw || this._drawerBufH !== bhInt) {
            if (this._drawerBuf) { try { this._drawerBuf.Dispose(); } catch (e) { ErrLog.note("Terminal.drawDrawer:19306", e); } }
            this._drawerBufW = bw; this._drawerBufH = bhInt;
            try { this._drawerBuf = R.CreateImage(bw, bhInt); } catch (e) { ErrLog.note("Terminal.drawDrawer:19308", e); this._drawerBuf = null; }
        }
        let g = this._drawerBuf ? this._drawerBuf.GetGraphics() : gr;
        let ox = this._drawerBuf ? 0 : bx;
        if (this._drawerBuf) {
            g.FillSolidRect(0, 0, bw, bhInt, COL_TERM_BG_RGB);
            TextQ.apply(g, true);
        }

        for (let i = 0; i < L.items.length; i++) {
            let it = L.items[i], iy = it.y - sy;
            if (iy + it.h <= 0 || iy >= bhInt) continue;
            if (!this._drawerBuf && (by + iy < by || by + iy + it.h > by + bhInt)) continue;
            let dx = ox + it.x, dy = (this._drawerBuf ? 0 : by) + iy;
            let hot = this.drawerHover === it.id;

            if (it.kind === "sec") {
                let open = !!this.drawerSecs[it.key];
                roundBox(g, dx, dy, it.w, it.h, 7, hot ? withAlpha(COL_TERM_WHITE, 18) : withAlpha(COL_TERM_WHITE, 8), 0);
                g.DrawString((open ? "\u25BE " : "\u25B8 ") + it.title, FONTS.Bold, open ? COL_TERM_GOLD : COL_TERM_TEXT, dx + 8, dy, Math.max(20, it.w - 54), it.h, DT_VC | 0x1000 | DT_ELL);
                if (it.badge) g.DrawString(it.badge, FONTS.Small, withAlpha(COL_TERM_TEXT, 175), dx + it.w - 48, dy, 42, it.h, DT_CC | 0x1000 | DT_ELL);
            } else if (it.kind === "sess") {
                roundBox(g, dx, dy, it.w, it.h, 8, it.act ? withAlpha(it.acc || COL_TERM_PINK, 34) : (hot ? withAlpha(COL_TERM_WHITE, 18) : withAlpha(COL_TERM_WHITE, 8)), 0);
                if (it.act || it.unread || it.acc) roundBox(g, dx + 3, dy + 6, 3, it.h - 12, 1.5, it.act ? (it.acc || COL_TERM_PINK) : (it.unread ? COL_TERM_GOLD : it.acc), 0);
                if (it.col) roundBox(g, dx + 3, dy + Math.round(it.h / 2) - 3, 6, 6, 3, it.col, 0);
                let half = Math.floor((it.h - 4) / 2);
                g.DrawString(it.title, FONTS.Small, it.act ? COL_TERM_WHITE : COL_TERM_TEXT, dx + 11, dy + 2, Math.max(20, it.w - 15), half, DT_VC | 0x1000 | DT_ELL);
                g.DrawString(it.sub, FONTS.Small, it.bAct ? COL_TERM_GOLD : withAlpha(COL_TERM_TEXT, 155), dx + 11, dy + 2 + half, Math.max(20, it.w - 15), half, DT_VC | 0x1000 | DT_ELL);
            } else if (it.kind === "note") {
                g.DrawString(it.text, FONTS.Small, withAlpha(COL_TERM_TEXT, 145), dx, dy, it.w, it.h, DT_VC | 0x1000 | DT_ELL);
            } else if (it.kind === "sw") {
                let sq = Math.max(10, Math.min(14, it.h - 10)), sy0 = dy + Math.round((it.h - sq) / 2);
                roundBox(g, dx, dy, it.w, it.h, 7, withAlpha(COL_TERM_WHITE, hot ? 24 : 11), hot ? withAlpha(COL_TERM_PINK, 150) : 0, 1);
                roundBox(g, dx + 7, sy0, sq, sq, 3, it.col, withAlpha(COL_TERM_WHITE, 90), 1);
                if (it.label) g.DrawString(it.label, FONTS.Small, COL_TERM_TEXT, dx + 12 + sq, dy, Math.max(4, it.w - 16 - sq), it.h, DT_VC | 0x1000 | DT_ELL);
            } else if (it.kind === "preset") {
                let sq = 6, sg = 2, gw = sq * 2 + sg, showDots = it.w >= 66;
                roundBox(g, dx, dy, it.w, it.h, 7, withAlpha(COL_TERM_WHITE, hot ? 24 : 11), hot ? withAlpha(COL_TERM_PINK, 150) : 0, 1);
                g.DrawString(it.label, FONTS.Small, COL_TERM_TEXT, dx + 8, dy, Math.max(4, it.w - gw - 22), it.h, DT_VC | 0x1000 | DT_ELL);
                if (showDots) {
                    let gx = dx + it.w - gw - 7, gy = dy + Math.round((it.h - gw) / 2);
                    [it.pal.bg, it.pal.pink, it.pal.text, it.pal.gold].forEach((rgb, i) => {
                        roundBox(g, gx + (i % 2) * (sq + sg), gy + Math.floor(i / 2) * (sq + sg), sq, sq, 1.5, RGB(rgb[0], rgb[1], rgb[2]), withAlpha(COL_TERM_WHITE, 90), 1);
                    });
                }
            } else if (it.kind === "btn") {
                let st = it.style, dis = it.disabled;
                let fill = dis ? withAlpha(COL_TERM_WHITE, 4) : (st === "on" || st === "accent" ? withAlpha(COL_TERM_PINK, hot ? 64 : 34) : (st === "danger" ? withAlpha(AppState.colors.toriiRed, hot ? 52 : 24) : withAlpha(COL_TERM_WHITE, hot ? 24 : 11)));
                let txtC = dis ? withAlpha(COL_TERM_TEXT, 75) : (st === "on" ? COL_TERM_GOLD : (st === "accent" ? COL_TERM_PINK : (st === "danger" ? AppState.colors.toriiRed : COL_TERM_TEXT)));
                roundBox(g, dx, dy, it.w, it.h, 7, fill, 0);
                g.DrawString(it.label, FONTS.Small, txtC, dx + 3, dy, Math.max(4, it.w - 6), it.h, DT_CC | 0x1000 | DT_ELL);
            }
            if (it.id && !it.disabled && bx + it.x < AppState.w) {
                let y0 = Math.max(0, iy), y1 = Math.min(bhInt, iy + it.h);
                if (y1 > y0) this._drawerHits.push({ id: it.id, sid: it.sid, x: bx + it.x, y: by + y0, w: it.w, h: y1 - y0 });
            }
        }
        if (this._drawerBuf) {
            this._drawerBuf.ReleaseGraphics(g);
            let blitW = Math.max(0, Math.min(bw, AppState.w - bx));
            if (blitW > 0) gr.DrawImage(this._drawerBuf, bx, by, blitW, bhInt, 0, 0, blitW, bhInt, 0, 255);
        }
        if (needBar && dr.visW >= dr.w - 16) {
            let hnd = this.drawerScroll.getHandle();
            roundBox(gr, this.drawerScroll.x + 1, by, 3, bhInt, 1.5, withAlpha(COL_TERM_WHITE, 14), 0);
            roundBox(gr, this.drawerScroll.x, Math.round(hnd.y), 5, Math.round(hnd.h), 2.5, withAlpha(COL_TERM_PINK, 160), 0);
        }
    }
    runInLocalOrWarn(cmd) {
        if (xshOnly()) { this.log("[!] This tab is only for xsh. It closes when the connection ends."); return; }
        if (Bridge.active) {
            this.log("[!] Current session is attached to xsh (" + Bridge.name + "). Switch/create a session to run: " + cmd);
            return;
        }
        if (Shell.level > 0 || Shell.inTrap) {
            this.log("[!] A script is currently running in this session.");
            return;
        }
        if (this.pending) { this.pending = null; this.log("[*] Cancelled."); }
        let shown = redactCmd(cmd);
        let pe = { prompt: true, text: shown, ps: this.promptStr() }; this.pushLog(pe); this._curPe = pe;
        this.trimLogs();
        this._userScrolled = false;
        LogFile.append("~ $ " + shown);
        Shell.cmdNum++;
        Shell.run(cmd, "sh", [], false);
        Paint.all();
    }
    attachHostToSession(hostName, newTab) {
        if (Shell.level > 0 || Shell.inTrap) { this.log("[!] A script is busy."); return; }
        let hosts = XshHosts.get();
        if (!hasOwn(hosts, hostName)) { this.err("[!] xsh: no host named '" + hostName + "'."); return; }
        if (TermSessions.list.length >= HelperCfg.sessionMax()) { this.err("[!] Too many tabs: " + HelperCfg.sessionMax() + " is the most. Close a tab first."); return; }
        let originCwd = TermSessions.active.cwd;
        let sess = null;
        if (newTab) sess = TermSessions.create(hostName, false, true);
        else if (TermSessions.active && !(TermSessions.active.bridge && TermSessions.active.bridge.active)) sess = TermSessions.active;
        else { this.err("[!] xsh attach: this tab already has a live shell. Use a new tab: xsh attach " + hostName + " --tab"); return; }
        if (!sess) { this.err("[!] A script is busy. Wait for it to finish, then try again."); return; }
        let h = hosts[hostName];
        Bridge.verify((why) => {
            if (why) { this.errTo(sess, "[!] xsh attach: " + why); Paint.all(); return; }
            let cmdLine, cwd = "", env = ["TERM=xterm-256color"];
            if (h.kind === "local") {
                cmdLine = '"' + h.exe + '"' + (/(^|\\)bash\.exe$/i.test(h.exe) ? " --login -i" : "");
                cwd = originCwd || this.shellCwd();
                env.push("CHERE_INVOKING=1");
            } else {
                cmdLine = '"' + sshToolForBridge("ssh.exe") + '" -tt -o ServerAliveInterval=30 -p ' + h.port + " " + h.target;
                let home = "";
                try { home = String(getShell().ExpandEnvironmentStrings("%USERPROFILE%") || ""); } catch (e) { ErrLog.note("Terminal.attachHostToSession:19415", e); }
                cwd = (home && home.indexOf("%") < 0) ? home : "C:\\";
            }
            Bridge.attachTo(sess, hostName, cmdLine, cwd, env);
            Paint.all();
        });
    }
    runDrawerAction(id) {
        if (id.indexOf("tree:") === 0) { TreeState.toggle(id.slice(5)); Paint.all(); return; }
        if (id === "sess:new") {
            if (!TermSessions.create()) this.log("[!] Session limit (" + HelperCfg.sessionMax() + ") or a script is busy.");
            return;
        }
        if (id.indexOf("sec:") === 0) { let k = id.slice(4); this.drawerSecs[k] = !this.drawerSecs[k]; try { window.SetProperty("Term.DrawerSecs", JSON.stringify(this.drawerSecs)); } catch (e) { ErrLog.note("Terminal.runDrawerAction:19561", e); } Paint.all(); return; }
        if (id.indexOf("sess:sw:") === 0) { TermSessions.switchTo(parseInt(id.slice(8), 10)); return; }
        if (id.indexOf("sess:ren:") === 0) { this.renameSessionDialog(parseInt(id.slice(9), 10)); return; }
        if (id.indexOf("sess:del:") === 0) { TermSessions.close(parseInt(id.slice(9), 10)); return; }
        if (id === "sess:detach") { if (Bridge.active) Bridge.stop(); return; }
        if (id === "tool:prev") { fb.Prev(); Paint.all(); return; }
        if (id === "tool:play") { fb.PlayOrPause(); Paint.all(); return; }
        if (id === "tool:stop") { fb.Stop(); Paint.all(); return; }
        if (id === "tool:next") { fb.Next(); Paint.all(); return; }
        if (id === "tool:np") { this.runInLocalOrWarn("np -l"); return; }
        if (id === "tool:xshhelp") { this.runInLocalOrWarn("xsh keyhelp"); return; }
        if (id.indexOf("tool:xshcur:") === 0) { this.attachHostToSession(id.slice(12), false); return; }
        if (id.indexOf("tool:xshnew:") === 0) { this.attachHostToSession(id.slice(12), true); return; }
        if (id.indexOf("cmd:") === 0) { this.runInLocalOrWarn(id.slice(4)); return; }
        if (id === "util:copy") {
            let ps = TermSessions.active, txt = logLines(ps.logs).join("\r\n"), where = ps.pane ? "pane" : ps.helper ? "helper" : "tab";
            if (txt) { clipboardSet(txt); try { mainApp.left.flash("Copied all text from this " + where + "."); } catch (e) { ErrLog.note("Terminal.runDrawerAction:19444", e); } }
            else { try { mainApp.left.flash("This " + where + " has no text to copy yet."); } catch (e) { ErrLog.note("Terminal.runDrawerAction:19445", e); } }
            Paint.all();
            return;
        }
        if (xshOnly() && (id === "util:save" || id === "util:tail")) { this.log("[!] This tab is only for xsh. It closes when the connection ends."); return; }
        if (id === "util:save") { this.cmdConsole(["console", "save"]); return; }
        if (id === "util:tail") { this.cmdConsole(["console"]); return; }
        if (id.indexOf("sty:") === 0) { this.styleAction(id); return; }
        if (id === "util:clear") {
            if (Bridge.active) this.log("[!] Detach xsh (Ctrl+]) or switch sessions before clearing.");
            else { AppState.terminalLogs = xshOnly() ? [] : (ClearCfg.neo ? buildClearedWelcome() : buildTerminalWelcome()); this.clearSelection(); Paint.all(); }
            return;
        }
        if (id === "util:ts-" || id === "util:ts0" || id === "util:ts+") {
            if (id === "util:ts0") TermZoom.set(TermSessions.active, 1); else TermZoom.step(TermSessions.active, id === "util:ts+" ? 0.1 : -0.1);
            return;
        }
        if (id === "util:op-" || id === "util:op0" || id === "util:op+") {
            let v = id === "util:op0" ? 0.94 : ART1_clampNum(AppState.termOpacity + (id === "util:op+" ? 0.06 : -0.06), 0.1, 1, 0.94);
            AppState.termOpacity = Math.round(v * 100) / 100;
            try { window.SetProperty("Term.Opacity", AppState.termOpacity); } catch (e) { ErrLog.note("Terminal.runDrawerAction:19466", e); }
            invalidateTermBackdrop();
            Paint.all();
            return;
        }
        if (id === "util:danim") {
            this.drawerAnimOn = !this.drawerAnimOn;
            try { window.SetProperty("Term.DrawerAnim", this.drawerAnimOn); } catch (e) { ErrLog.note("Terminal.runDrawerAction:19473", e); }
            Paint.all();
            return;
        }
        if (id === "util:dock") {
            let next = !window.GetProperty("Term.DrawerDock", false);
            try { window.SetProperty("Term.DrawerDock", next); } catch (e) { ErrLog.note("Terminal.runDrawerAction:19479", e); }
            this.log("[*] Integrated drawer on startup: " + (next ? "ON" : "OFF") + ". Restart foobar2000 to apply.");
            Paint.all();
            return;
        }
        if (id === "util:grp") {
            this.groupBar = !this.groupBar;
            try { window.SetProperty("Term.GroupBar", this.groupBar); } catch (e) { ErrLog.note("Terminal.runDrawerAction:19486", e); }
            Paint.all();
            return;
        }
        if (id === "util:killsrv") { this.killAllServers(); return; }
        if (id === "util:keep") { SessionKeep.toggle(); Paint.all(); return; } if (id === "util:keeppanes") { PaneKeep.toggle(); Paint.all(); return; } if (id === "util:clearneo") { ClearCfg.setNeo(!ClearCfg.neo); Paint.all(); return; } if (id === "util:attachmode") { XshAttachCfg.setInline(!XshAttachCfg.inline); Paint.all(); return; } if (id === "util:reload") { this.cmdReload(); return; }
    }
    draw(gr) {
        if (!AppState.terminalOpen) return;
        let logs = AppState.terminalLogs;
        this.trimLogs();

        TermZoom.at(1, () => {
            for (let k = 0; k < 3; k++) {
                this.cwNow(gr);
                if (!TermStyle.calib(gr, this.cw)) break;
                this.cw = 0;
            }
        });
        let cw = this.cwNow(gr);

        let padding = 20;
        if (!AppState.termBackdropActive) gr.FillSolidRect(0, 0, AppState.w, AppState.h, withAlpha(COL_TERM_BG_RGB, termAlpha()));
        drawArtLayer(gr, this.termArt(AppState.art2), 0, 0, AppState.w, AppState.h);
        let H = this.headerButtons(gr), ty = padding, lineH = this.lineHNow();
        let rightW = this.termRightEdge(), docked = H.docked;
        try { this.reflow(); } catch (e) { ErrLog.note("Terminal.draw:19511", e); }
        let hdrBot = H.back.y + H.back.h + 8;
        gr.FillSolidRect(0, 0, AppState.w, hdrBot, withAlpha(COL_TERM_WHITE, 5));
        gr.DrawLine(0, hdrBot, AppState.w, hdrBot, 1, withAlpha(COL_TERM_TEXT, 20));

        let titleStr = "Grand Narukami Shrine \uFF08\u9CF4\u795E\u5927\u793E\uFF09 Shell 1.0" + (Root.on ? "   [ ROOT ]" : "");
        let titleW = Math.min(Math.round(gr.CalcTextWidth(titleStr, termFixedFont()) + 10), Math.max(100, Math.round(rightW * 0.36)));
        gr.DrawString(titleStr, termFixedFont(), Root.on ? AppState.colors.toriiRed : TermStyle.heading(), padding, H.back.y, titleW, H.back.h, DT_VC | 0x1000 | DT_ELL);

        let zoomLeft = artZoomEligible(AppState.art2) ? H.menu.x - 108 : H.menu.x;
        let drawerLeft = (docked || this.drawerProg > 0.005) ? this.drawerRect().x : AppState.w;
        this.drawTopTabs(gr, padding + titleW + 12, Math.min(zoomLeft, drawerLeft) - 10, H.back.y, H.back.h, H.m);

        ty = hdrBot + 6;
        let inp = this.inputLayout(lineH), isBox = this.inputMode === "box";
        let inpRows = inp.bridge ? 1 : inp.nVis;
        let logAreaTop = ty;
        let logAreaBottom = isBox ? (AppState.h - 34 - this.statH() - lineH * inp.nVis) : (AppState.h - 20 - this.statH()); this._autoGeom = { w: rightW, h: Math.max(0, logAreaBottom - logAreaTop), cw: cw, lh: lineH, pad: padding };
        let owner = TermSessions.ownerTab(TermSessions.active);
        if (owner && owner.layout) this.drawSplitLogs(gr, owner, logAreaTop, logAreaBottom, rightW, padding, lineH, cw, inp, isBox);
        else {
            this._paneRects = null;
            let logAreaH = Math.max(0, logAreaBottom - logAreaTop);
            let visibleCount = Math.max(1, Math.floor(logAreaH / lineH));
            let totalRows = isBox ? logs.length : (logs.length + inpRows);

            this.geom = { top: logAreaTop, lineH: lineH, visible: visibleCount, padding: padding, cw: cw };
            this._selView = null;

            let sbm = this.sbMetrics(rightW); this.scroll.x = sbm.x; this.scroll.y = logAreaTop; this.scroll.w = sbm.w; this.scroll.h = logAreaH;
            this.scroll.total = totalRows; this.scroll.visible = visibleCount;

            if (!this._userScrolled) this.scroll.pos = Math.max(0, totalRows - visibleCount);

            let start = Math.max(0, Math.min(Math.max(0, totalRows - visibleCount), Math.round(this.scroll.pos)));
            this.geom.start = start; // exact top row drawn now, so clicks line up with the screen
            let end = Math.min(logs.length, start + visibleCount);
            let ly = logAreaTop;
            let textW = Math.max(20, sbm.textR - padding);
            let sel = this.selRange();
            this.neoVisible = false;
            this._neoNewest = NeoLive.newestGen(logs);

            for (let i = start; i < end; i++) {
                let entry = logs[i];

                this.drawGroupBar(gr, logs, i, start, ly, lineH, padding);
                if (sel && i >= sel.s.line && i <= sel.e.line) {
                    let t = entryText(entry), k = this.selCols(i, sel, t);
                    if (k.c1 > k.c0) {
                        let sx = padding + this.xAt(t, k.c0), ex = Math.min(sbm.textR, padding + this.xAt(t, k.c1));
                        gr.FillSolidRect(Math.round(sx), ly, Math.max(1, Math.round(ex - sx)), lineH, COL_TERM_SEL);
                    }
                }

                this.drawLogEntry(gr, entry, ly, { pad: padding, textW: textW, textR: sbm.textR, cw: cw, lineH: lineH, clip: false, right: sbm.textR });
                ly += lineH;
            }
            if (sel) {
                for (let i = Math.max(logs.length, start); i < start + visibleCount; i++) {
                    if (i < sel.s.line || i > sel.e.line || (this.inlineSel() && i >= logs.length)) continue;
                    let k = this.selCols(i, sel, "");
                    if (k.c1 > k.c0) {
                        let sx = padding + this.xAt("", k.c0), ex = Math.min(rightW - padding, padding + this.xAt("", k.c1));
                        gr.FillSolidRect(Math.round(sx), logAreaTop + (i - start) * lineH, Math.max(1, Math.round(ex - sx)), lineH, COL_TERM_SEL);
                    }
                }
            }
            this.scroll.draw(gr);
            this.drawNewPill(gr, logs, logAreaBottom, rightW, padding);
            if (isBox) {
                let inTop = AppState.h - 20 - this.statH() - lineH * inp.nVis;
                roundBox(gr, padding - 10, inTop - 5, rightW - padding * 2 + 20, lineH * inp.nVis + 10, 10, withAlpha(COL_TERM_WHITE, 8), Bridge.active ? withAlpha(COL_TERM_GOLD, 90) : withAlpha(COL_TERM_PINK, 45), 1);
                this.drawInput(gr, padding, inTop, lineH, inp);
            } else if (start + visibleCount > logs.length) {
                this.drawInput(gr, padding, ly, lineH, inp);
            } else {
                this.inputGeom = null;
            }
        }
        this.drawStatus(gr, padding, rightW);
        let H2 = this.headerButtons(gr);
        if (H2.docked || this.drawerProg > 0.005) this.drawDrawer(gr, H2);

        if (!H2.docked) {
            let hasUnread = TermSessions.list.some(s => s !== TermSessions.active && s.unread);
            let boxHot = this.drawerOpen || this.drawerDrag || this.drawerHover === "hdr:menu";
            roundBox(gr, H2.menu.x, H2.menu.y, H2.menu.w, H2.menu.h, 8, boxHot ? withAlpha(COL_TERM_PINK, 36) : withAlpha(COL_TERM_WHITE, 12), this.drawerOpen ? withAlpha(COL_TERM_GOLD, 160) : withAlpha(COL_TERM_PINK, 80), 1);
            gr.GdiDrawText(this.drawerOpen ? "\u25B8" : "\u2630", FONTS.Small, this.drawerOpen ? COL_TERM_GOLD : COL_TERM_PINK, H2.menu.x, H2.menu.y, H2.menu.w, H2.menu.h, DT_CENTRE_ELLIPSIS);
            if (hasUnread) {
                try { gr.SetSmoothingMode(4); } catch (e) { ErrLog.note("Terminal.draw:19600", e); }
                gr.FillEllipse(H2.menu.x + H2.menu.w - 8, H2.menu.y + 4, 5, 5, COL_TERM_GOLD);
                try { gr.SetSmoothingMode(0); } catch (e) { ErrLog.note("Terminal.draw:19602", e); }
            }
        }

        let backHot = this.drawerHover === "hdr:back";
        roundBox(gr, H2.back.x, H2.back.y, H2.back.w, H2.back.h, 8, backHot ? withAlpha(COL_TERM_PINK, 42) : withAlpha(COL_TERM_WHITE, 12), withAlpha(COL_TERM_PINK, backHot ? 220 : 120), 1);
        gr.GdiDrawText("\u2190 Back", FONTS.Small, COL_TERM_PINK, H2.back.x, H2.back.y, H2.back.w, H2.back.h, DT_CENTRE_ELLIPSIS);
        if (artZoomEligible(AppState.art2)) drawZoomButtons(gr, AppState.art2, H2.menu.x - 10, H2.menu.y, COL_TERM_BG_RGB, COL_TERM_TEXT, COL_TERM_PINK);
    }
    drawSplitLogs(gr, owner, top, bottom, rightW, padding, lineH, cw, inp, isBox) {
        this.inputGeom = null;
        let rects = paneRects(owner.layout, { x: 0, y: top + PANE_EDGE, w: rightW, h: Math.max(0, bottom - top - 2 * PANE_EDGE) }, []);
        this._paneRects = rects;
        let focusId = TermSessions.active.id, many = rects.length > 1, rpad = many ? 26 : 0;
        rects.forEach(r => {
            let s = TermSessions.byId(r.sid);
            if (s) TermZoom.at(TermZoom.of(s), () => this.drawPaneLogs(gr, s, r, s.id === focusId, this.lineHNow(), this.cwNow(gr), padding, inp, isBox, rpad));
        });
        let f = rects.find(r => r.sid === focusId);
        if (many) rects.forEach(r => { if (r.sid !== focusId) roundBox(gr, r.x, r.y, r.w, r.h, 3, 0, withAlpha(COL_TERM_WHITE, 34), 1); });
        if (f) roundBox(gr, f.x, f.y, f.w, f.h, 3, 0, withAlpha(COL_TERM_PINK, 230), 2);
        this._paneCloseHits = [];
        if (many) rects.forEach(r => {
            let bx = r.x + r.w - 22, by = r.y + 4;
            roundBox(gr, bx, by, 18, 18, 5, withAlpha(COL_TERM_WHITE, 16), 0);
            gr.GdiDrawText("\u00D7", FONTS.Small, COL_TERM_TEXT, bx, by, 18, 18, DT_CENTRE_ELLIPSIS);
            this._paneCloseHits.push({ sid: r.sid, x: bx, y: by, w: 18, h: 18 });
        });
        if (isBox && inp) {
            let inTop = AppState.h - 20 - this.statH() - lineH * inp.nVis;
            roundBox(gr, padding - 10, inTop - 5, rightW - padding * 2 + 20, lineH * inp.nVis + 10, 10, withAlpha(COL_TERM_WHITE, 8), Bridge.active ? withAlpha(COL_TERM_GOLD, 90) : withAlpha(COL_TERM_PINK, 45), 1);
            this.drawInput(gr, padding, inTop, lineH, inp);
        }
    }
    drawPaneLogs(gr, s, r, focused, lineH, cw, padding, inp, isBox, rpad) {
        let x = r.x + padding, w = Math.max(20, r.w - padding * 2 - rpad), right = x + w;
        let rows = this.paneRows(s, Math.max(12, Math.floor(w / cw)));
        let vh = Math.max(lineH, r.h - 2 * padding), visible = Math.max(1, Math.floor(vh / lineH)), top = r.y + padding + Math.floor(Math.max(0, vh - visible * lineH) / 2);
        let inpRows = focused ? (!isBox && inp ? (inp.bridge ? 1 : inp.nVis) : 0) : 1;
        let total = rows.length + inpRows;
        if (s.bridge && s.bridge.active) s.bridge.applySize(Math.max(40, Math.min(220, Math.floor(w / cw))), Math.max(8, Math.min(120, visible - 1)));
        let pos;
        if (focused) {
            if (!this._userScrolled) this.scroll.pos = Math.max(0, total - visible);
            pos = this.scroll.pos;
            this.scroll.total = total;
            this.scroll.visible = visible;
            this.geom = { top: top, lineH: lineH, visible: visible, padding: x, cw: cw, right: right };
            this._selView = rows;
            if (this._selOwnerId === s.id && this._selRowsLen > rows.length) this.clearSelection();
            this._selOwnerId = s.id; this._selRowsLen = rows.length;
        } else pos = s.userScrolled ? s.scrollPos : Math.max(0, total - visible);
        let start = Math.max(0, Math.min(Math.max(0, total - visible), Math.round(pos)));
        if (focused) this.geom.start = start;
        this._neoNewest = NeoLive.newestGen(rows);
        let end = Math.min(rows.length, start + visible), sc = 1;
        let ly = top;
        for (let i = start; i < end; i++) {
            let k = rows[i] && rows[i].neo ? sc : 1;
            if (focused) {
                let sel = this.selRange();
                if (sel && i >= sel.s.line && i <= sel.e.line) {
                    let t = entryText(rows[i]), cs = this.selCols(i, sel, t);
                    if (cs.c1 > cs.c0) {
                        let sx = x + this.xAt(t, cs.c0), ex = Math.min(right, x + this.xAt(t, cs.c1));
                        gr.FillSolidRect(Math.round(sx), ly, Math.max(1, Math.round(ex - sx)), lineH, COL_TERM_SEL);
                    }
                }
            }
            this.drawLogEntry(gr, rows[i], ly, { pad: x, textW: w, textR: right, cw: cw * k, lineH: lineH, clip: true, right: right, font: k < 1 ? termFontScaled(k) : FONTS.Terminal, scale: k });
            ly += lineH;
        }
        if (focused && !isBox && inp && start + visible > rows.length) this.drawInput(gr, x, ly, lineH, inp);
        else if (!focused && start + visible > rows.length) this.drawInlineIdle(gr, s, x, ly, lineH, right);
    }
    drawInlineIdle(gr, s, x, y, lineH, right) {
        let nx = this.drawPrompt(gr, x, y, lineH, s.promptText || "~ $ ");
        let t = this.paneFit(String(s.buffer || ""), right - nx);
        if (t) gr.GdiDrawText(t, FONTS.Terminal, COL_TERM_TEXT, nx, y, right - nx, lineH, 0x920);
    }
    paneRows(s, cols) {
        let logs = s.logs || [];
        if (s.bridge && s.bridge.active) return logs;
        if (s.paneWelcome && s.welcomeN > 0 && logs.length >= s.welcomeN) logs = s.paneWelcome.concat(logs.slice(s.welcomeN));
        if (!TermSessions.asciiOk(s)) logs = logs.filter(e => !(e && (e.neo || e.ascii)));
        else if (s.pane && TermSessions.ownerTab(s).paneWelcome) logs = TermSessions.ownerTab(s).paneWelcome.concat(logs);
        let c = s._pr;
        if (c && c.cols === cols && c.len === logs.length && c.last === logs[logs.length - 1] && c.pw === s.paneWelcome) return c.rows;
        let out = [], i = 0;
        while (i < logs.length) {
            let e = logs[i];
            if (typeof e === "string") e = { text: e, color: COL_TERM_LOG };
            if (e && typeof e === "object" && e.neo) { this.wrappyWrap(e, cols).forEach(x => out.push(x)); i++; continue; }
            if (!e || typeof e !== "object" || typeof e.text !== "string") { out.push(e); i++; continue; }
            let j = i + 1;
            while (j < logs.length && logs[j] && typeof logs[j] === "object" && logs[j].cont === true && !logs[j].neo) j++;
            let group = [e].concat(logs.slice(i + 1, j)), text = "", runs = [];
            group.forEach(g => {
                let base = text.length;
                text += String(g.text || "");
                (g.runs || []).forEach(rn => runs.push({ text: rn.text, col: rn.col + base, color: rn.color, bg: rn.bg }));
            });
            let isPrompt = !!e.prompt;
            let first = isPrompt ? Math.max(8, cols - (e.ps ? cellCount(e.ps) : 4)) : cols;
            let starts = [0], cells = 0, lim = first;
            for (let k = 0; k < text.length; k++) {
                let cc = cellCount(text.charAt(k));
                if (cells + cc > lim) { starts.push(k); cells = 0; lim = cols; }
                cells += cc;
            }
            for (let k = 0; k < starts.length; k++) {
                let s0 = starts[k], e0 = k + 1 < starts.length ? starts[k + 1] : text.length, seg = text.slice(s0, e0), ne;
                if (isPrompt) ne = { prompt: true, text: seg, ps: e.ps };
                else {
                    ne = Object.assign({}, e, { text: seg });
                    if (runs.length) ne.runs = runs.filter(rn => rn.col + rn.text.length > s0 && rn.col < e0).map(rn => {
                        let x0 = Math.max(rn.col, s0), x1 = Math.min(rn.col + rn.text.length, e0);
                        return { text: rn.text.slice(x0 - rn.col, x1 - rn.col), col: x0 - s0, color: rn.color, bg: rn.bg };
                    });
                    else delete ne.runs;
                }
                if (k > 0) ne.cont = true; else delete ne.cont;
                out.push(ne);
            }
            i = j;
        }
        s._pr = { cols: cols, len: logs.length, last: logs[logs.length - 1], pw: s.paneWelcome, rows: out };
        return out;
    }
    paneFit(text, maxW) {
        if (!(maxW > 0)) return "";
        if (this.tw(text) <= maxW) return text;
        let lo = 0, hi = text.length;
        while (lo < hi) {
            let mid = (lo + hi + 1) >> 1;
            if (this.tw(text.slice(0, mid)) <= maxW) lo = mid; else hi = mid - 1;
        }
        return text.slice(0, lo);
    }
    dtClip(gr, o, text, font, col, x, y, w, h, flags) {
        if (!o.clip) { gr.GdiDrawText(text, font, col, x, y, w, h, flags); return; }
        let t = this.paneFit(String(text == null ? "" : text), (o.right - x) / (o.scale || 1));
        if (t) gr.GdiDrawText(t, font, col, x, y, Math.max(0, Math.min(w, o.right - x)), h, flags);
    }
    clipW(o, x, w) { return o.clip ? Math.max(0, Math.min(w, o.right - x)) : w; }
    termArt(a) { return a && a.mode === "tile" ? Object.assign({}, a, { mode: "center" }) : a; }
    drawLogEntry(gr, entry, ly, o) {
        let F = o.font || FONTS.Terminal;
        if (entry && typeof entry === "object" && entry.prompt) {
            let nx = entry.cont ? o.pad : this.drawPrompt(gr, o.pad, ly, o.lineH, entry.ps);
            this.dtClip(gr, o, entry.text, F, COL_TERM_TEXT, nx, ly, Math.max(20, o.textR - nx), o.lineH, 0x920);
        } else if (entry && typeof entry === "object" && entry.neo) {
            this.neoVisible = true;
            NeoLive.apply(entry, this._neoNewest);
            let ec = AsciiUI.alpha(TermStyle.artTone(asciiAnimColor(entry.color, entry.row || 0, entry.rows || 1, 0)));
            this.dtClip(gr, o, entry.art, F, ec, o.pad, ly, o.textW, o.lineH, 0x920);
            if (entry.art2) this.dtClip(gr, o, entry.art2, F, AsciiUI.alpha(TermStyle.artTone(asciiAnimColor(entry.color2, entry.row || 0, entry.rows || 1, 1))), Math.round(o.pad + entry.art2Col * o.cw), ly, o.textW, o.lineH, 0x920);
            let ix = Math.round(o.pad + entry.artCols * o.cw);
            let iw = Math.max(0, o.textR - ix);
            if (entry.label) {
                let lt = entry.label + ": ";
                this.dtClip(gr, o, lt, F, TermStyle.labelCol(ec), ix, ly, iw, o.lineH, 0x920);
                let lw = Math.round(this.tw(lt) * (o.scale || 1));
                this.dtClip(gr, o, entry.value, F, COL_TERM_WHITE, ix + lw, ly, Math.max(0, iw - lw), o.lineH, 0x920);
            } else if (entry.value) {
                this.dtClip(gr, o, entry.value, F, entry.head ? TermStyle.headCol(ec, entry.value) : ec, ix, ly, iw, o.lineH, 0x920);
            } else if (entry && typeof entry === "object" && entry.runs) {
                for (let k = 0; k < entry.runs.length; k++) {
                    let r = entry.runs[k], rx = Math.round(o.pad + this.tw(entry.text.slice(0, r.col))), rw = Math.max(0, Math.round(this.tw(r.text)));
                    if (r.bg && rw > 0) gr.FillSolidRect(rx, ly, this.clipW(o, rx, rw), o.lineH, r.bg);
                    this.dtClip(gr, o, r.text, F, r.color, rx, ly, o.textW, o.lineH, 0x920);
                }
            }
        } else if (entry && typeof entry === "object") {
            if (entry.runs) {
                for (let k = 0; k < entry.runs.length; k++) {
                    let r = entry.runs[k], rx = Math.round(o.pad + this.tw(entry.text.slice(0, r.col))), rw = Math.max(0, Math.round(this.tw(r.text)));
                    if (r.bg && rw > 0) gr.FillSolidRect(rx, ly, this.clipW(o, rx, rw), o.lineH, r.bg);
                    this.dtClip(gr, o, r.text, F, r.color, rx, ly, o.textW, o.lineH, 0x920);
                }
            } else this.dtClip(gr, o, entry.text, F, entry.colKey ? TermStyle.roleCol(entry.colKey) : entry.color, o.pad, ly, o.textW, o.lineH, 0x920);
        } else {
            this.dtClip(gr, o, String(entry), F, COL_TERM_LOG, o.pad, ly, o.textW, o.lineH, 0x920);
        }
    }
    statH() { return 16; }
    promptStr() {
        let ap = this.attachedPrompt(); if (ap) return ap;
        let act = TermSessions.active; if (act && act.bridge && act.bridge.active) return "";
        let cwd = AppState.shellCwd || this.shellCwd();
        if (this._pcSrc !== cwd) {
            this._pcSrc = cwd;
            let home = stripSlash(F2kEnv.get("HOME") || ""), s = cwd;
            if (home && s.toLowerCase().indexOf(home.toLowerCase()) === 0 && (s.length === home.length || /[\\\/]/.test(s.charAt(home.length)))) s = "~" + s.slice(home.length);
            s = s.replace(/\\/g, "/");
            if (s.length > 1) s = s.replace(/\/+$/, "");
            if (s.length > 28) { let p = s.split("/"); s = "…/" + p.slice(-2).join("/"); if (s.length > 28) s = "…" + s.slice(-27); }
            this._pcStr = s;
        }
        return this._pcStr + (Root.on ? " # " : " $ ");
    }
    drawPrompt(gr, x, y, h, ps) {
        ps = ps || "~ $ ";
        let m = /^(.*?)( [❯#$] )$/.exec(ps);
        let path = m ? m[1] : ps, sym = m ? m[2] : "";
        let pw = Math.round(this.tw(path));
        gr.GdiDrawText(path, FONTS.Terminal, COL_TERM_GOLD, x, y, 400, h, 0x920);
        if (sym) gr.GdiDrawText(sym, FONTS.Terminal, Root.on ? AppState.colors.toriiRed : COL_TERM_PINK, x + pw, y, 100, h, 0x920);
        return x + Math.round(this.tw(ps));
    }
    drawGroupBar(gr, logs, i, start, y, h, pad) {
        if (!this.groupBar) return;
        let e = logs[i], head = !!(e && typeof e === "object" && e.prompt && !e.cont);
        if (i === start) {
            this._gh = null;
            for (let k = i; k >= 0 && k > i - 5000; k--) {
                let q = logs[k];
                if (q && typeof q === "object" && q.prompt && !q.cont) { this._gh = q; break; }
            }
        } else if (head) this._gh = e;
        let g = this._gh;
        if (!g) return;
        let rc = (g.wrapSrc || g).rc;
        let col = rc === undefined ? withAlpha(COL_TERM_GOLD, 120) : (rc === 0 ? withAlpha(COL_TERM_PINK, 130) : withAlpha(AppState.colors.toriiRed, 210));
        let top = head ? y + 3 : y;
        gr.FillSolidRect(pad - 12, top, 2, y + h - top, col);
        if (head && i > 0) gr.DrawLine(pad - 12, y, this.termRightEdge() - pad, y, 1, withAlpha(COL_TERM_TEXT, 14));
    }
    drawNewPill(gr, logs, bottom, rightW, pad) {
        this._pillHit = null;
        let sess = TermSessions.active;
        if (this._seenSess !== sess || !this._userScrolled) { this._seenSess = sess; this._seenLen = logs.length; }
        let n = logs.length - this._seenLen;
        if (!this._userScrolled || !(n > 0) || this.scroll.pos >= this.scroll.maxPos() - 0.5) return;
        let txt = "↓ " + n + " new line" + (n === 1 ? "" : "s");
        let w = Math.round(gr.CalcTextWidth(txt, FONTS.Small)) + 24, h = 22;
        let x = this.sbMetrics(rightW).textR - w, y = bottom - h - 6;
        roundBox(gr, x, y, w, h, 11, withAlpha(COL_TERM_BG_RGB, 235), withAlpha(COL_TERM_PINK, 140), 1);
        gr.GdiDrawText(txt, FONTS.Small, COL_TERM_PINK, x, y, w, h, DT_CENTRE_ELLIPSIS);
        this._pillHit = { x: x, y: y, w: w, h: h };
    }
    statusNow(gr, room) {
        try {
            if (!fb.IsPlaying) return "stopped";
            let a = String(TF.artist.Eval() || ""), t = String(TF.title.Eval() || ""), f = s => Math.floor(s / 60) + ":" + ("0" + Math.floor(s % 60)).slice(-2);
            let len = fb.PlaybackLength, pre = (fb.IsPaused ? "paused: " : "playing: ") + (a ? a + " - " : ""), tail = len > 0 ? " " + f(fb.PlaybackTime) + " / " + f(len) : "", cut = false;
            while (t.length > 1 && gr.CalcTextWidth(pre + t + (cut ? "…" : "") + tail, FONTS.Small) > room) { t = t.slice(0, -1); cut = true; }
            return pre + t + (cut ? "…" : "") + tail;
        } catch (e) { ErrLog.note("Terminal.statusNow:19848", e); return ""; }
    }
    drawStatus(gr, pad, rightW) {
        let h = this.statH(), y = AppState.h - h - 12, rc = Shell.rc | 0;
        let lt = "exit " + rc, lw = Math.ceil(gr.CalcTextWidth(lt, FONTS.Small));
        gr.GdiDrawText(lt, FONTS.Small, rc ? AppState.colors.toriiRed : TermStyle.dimText(120), pad, y, lw + 4, h, 0x824);
        let room = rightW - pad * 2 - lw - 24, right = this.statusNow(gr, room);
        if (right) gr.GdiDrawText(right, FONTS.Small, TermStyle.dimText(120), pad + lw + 20, y, rightW - pad * 2 - lw - 20, h, 0x826);
    }
    termContextMenu(x, y) {
        let inR = this.inputSelRange(), inTxt = inR ? AppState.terminalBuffer.slice(inR.s, inR.e) : "", selTxt = inTxt || this.getSelectionText(), hasSel = !!selTxt;
        let m = window.CreatePopupMenu();
        m.AppendMenuItem(hasSel ? 0 : 3, 1, "Copy");
        m.AppendMenuItem(0, 2, "Paste");
        m.AppendMenuItem(0, 3, "Preferences...");
        let r = m.TrackPopupMenu(x, y);
        if (r === 1) { if (selTxt) { if (!clipboardSet(selTxt)) this.log("Clipboard is not available from this panel."); this.clearSelection(); } }
        else if (r === 2) { let t = clipboardGet(); if (t) { t = t.replace(/\r\n?/g, "\n").replace(/[\x00-\x09\x0b-\x1f]/g, ""); if (pasteLimitOn() && t.length > 572) this.log("[!] paste blocked: " + t.length + " characters (max 572). Turn the limit off: pastelimit off"); else this.insertText(t); } }
        else if (r === 3) openPreferences();
        Paint.all();
    }
    drawerZone(x, y) {
        if (!(this.dockedActive() || this.drawerProg > 0.05)) return false;
        let dr = this.drawerRect(), HB = this.headerButtons();
        if (pointInRect(x, y, HB.back.x, HB.back.y, HB.back.w, HB.back.h)) return false;
        if (HB.menu.w > 0 && pointInRect(x, y, HB.menu.x, HB.menu.y, HB.menu.w, HB.menu.h)) return false;
        return pointInRect(x, y, dr.x, dr.y, dr.w, dr.h);
    }
    dblClick(x, y) {
        if (this.drawerZone(x, y)) { if (this.drawerProg > 0.5) for (let i = 0; i < this._drawerHits.length; i++) { let h = this._drawerHits[i]; if (h.id.indexOf("sess:sw:") === 0 && pointInRect(x, y, h.x, h.y, h.w, h.h)) { this.renameSessionDialog(h.sid); return true; } } return true; }
        for (let i = 0; i < this._tabHits.length; i++) {
            let h = this._tabHits[i];
            if (h.id.indexOf("tab:sw:") === 0 && pointInRect(x, y, h.x, h.y, h.w, h.h)) { this.renameSessionDialog(h.sid); return true; }
        }
        if (this.drawerProg > 0.5) {
            for (let i = 0; i < this._drawerHits.length; i++) {
                let h = this._drawerHits[i];
                if (h.id.indexOf("sess:sw:") === 0 && pointInRect(x, y, h.x, h.y, h.w, h.h)) { this.renameSessionDialog(h.sid); return true; }
            }
        }
        return false;
    }
    rightClick(x, y) {
		if (!this.drawerZone(x, y) && !this._tabHits.some(h => pointInRect(x, y, h.x, h.y, h.w, h.h))) { this.termContextMenu(x, y); return true; }
        if (this.drawerZone(x, y)) { if (this.drawerProg > 0.5) for (let i = 0; i < this._drawerHits.length; i++) { let h = this._drawerHits[i]; if (h.id.indexOf("sess:sw:") === 0 && pointInRect(x, y, h.x, h.y, h.w, h.h)) { this.tabContextMenu(h.sid, x, y); return true; } } return true; }
        for (let i = 0; i < this._tabHits.length; i++) {
            let h = this._tabHits[i];
            if (h.id.indexOf("tab:sw:") === 0 && pointInRect(x, y, h.x, h.y, h.w, h.h)) { this.tabContextMenu(h.sid, x, y); return true; }
        }
        if (this.drawerProg > 0.5) {
            for (let i = 0; i < this._drawerHits.length; i++) {
                let h = this._drawerHits[i];
                if (h.id.indexOf("sess:sw:") === 0 && pointInRect(x, y, h.x, h.y, h.w, h.h)) { this.tabContextMenu(h.sid, x, y); return true; }
            }
        }
        return false;
    }
    checkDown(x, y) {
        if (this.drawerZone(x, y)) {
            if (this.drawerScroll.checkDown(x, y)) return true;
            for (let i = 0; i < this._drawerHits.length; i++) {
                let hit = this._drawerHits[i];
                if (pointInRect(x, y, hit.x, hit.y, hit.w, hit.h)) { this.runDrawerAction(hit.id); return true; }
            }
            return true;
        }
        let cb = (this._paneCloseHits || []).find(h => pointInRect(x, y, h.x, h.y, h.w, h.h));
        if (cb) { TermSessions.close(cb.sid); return true; }
        if (this._paneRects && this._paneRects.length > 1) {
            let hit = this._paneRects.find(r => pointInRect(x, y, r.x, r.y, r.w, r.h));
            if (hit && hit.sid !== TermSessions.active.id) { TermSessions.switchTo(hit.sid, true); return true; }
        }
        let H = this.headerButtons();
        if (pointInRect(x, y, H.back.x, H.back.y, H.back.w, H.back.h)) { setTerminalOpen(false); return true; }
        if (H.menu.w > 0 && pointInRect(x, y, H.menu.x, H.menu.y, H.menu.w, H.menu.h)) {
            this.drawerDrag = { x0: x, prog0: this.drawerProg, moved: false, toggledByHold: false };
            if (typeof setTimeout === "function") {
                if (this._holdTimer) clearTimeout(this._holdTimer);
                this._holdTimer = setTimeout(() => {
                    this._holdTimer = null;
                    if (this.drawerDrag && !this.drawerDrag.moved) {
                        this.drawerDrag.toggledByHold = true;
                        this.toggleDrawer();
                    }
                }, 260);
            }
            Paint.all();
            return true;
        }
        for (let i = 0; i < this._tabHits.length; i++) {
            let h = this._tabHits[i];
            if (!pointInRect(x, y, h.x, h.y, h.w, h.h)) continue;
            if (h.id === "tab:new") { if (!TermSessions.create()) this.log("[!] Session limit (" + HelperCfg.sessionMax() + ") or a script is busy."); }
            else if (h.id.indexOf("tab:del:") === 0) TermSessions.close(h.sid);
            else if (h.id.indexOf("tab:hlp:") === 0) TermSessions.switchTo(h.sid);
            else if (h.id.indexOf("tab:sw:") === 0) { TermSessions.switchTo(h.sid); this.tabDrag = { sid: h.sid, x0: x, moved: false, grab: x - h.x, mx: x }; }
            return true;
        }
        if (!this.dockedActive() && this.drawerProg > 0.05) { this.setDrawerOpen(false); return true; }
        let a2 = AppState.art2;
        let zk = artZoomHit(a2, x, y, H.menu.x - 10, H.menu.y);
        if (zk) { artZoomClick(a2, zk, 0, 0, AppState.w, AppState.h); Art2.save(); Paint.all(); return true; }
        if (artZoomEligible(a2) && utils.IsKeyPressed(17)) {
            this.artDrag = { x0: x, y0: y, fx0: a2.fx, fy0: a2.fy };
            return true;
        }
        let ph = this._pillHit;
        if (ph && pointInRect(x, y, ph.x, ph.y, ph.w, ph.h)) { this._userScrolled = false; this._pillHit = null; Paint.all(); return true; }
        if (this.scroll.checkDown(x, y)) { this._userScrolled = true; return true; }

        let ig = this.inputGeom;
        if (ig && ig.rows && ig.rows.length && this.cw > 0 && y >= ig.rows[0].y - 4 && y <= ig.rows[ig.rows.length - 1].y + ig.h + 4) {
            if (this.inlineSel()) { let q = this.posAt(x, y, false); this.inAnchor = null; this.clearSelection(); this.selAnchor = { line: q.line, col: q.col }; this.selHead = { line: q.line, col: q.col }; this.selecting = true; AppState.terminalCursor = Math.max(0, q.col - this.inlinePad()); Paint.all(); return true; }
            this.clearSelection();
            let p = this.inputColAt(x, y);
            AppState.terminalCursor = p;
            this.inAnchor = p;
            this.inSelecting = true;
            Paint.all();
            return true;
        }
        this.inAnchor = null;

        let p = this.posAt(x, y, false);
        if (p) {
            this.selAnchor = p;
            this.selHead = { line: p.line, col: p.col };
            this.selecting = true;
        } else {
            this.clearSelection();
        }
        Paint.all();
        return true;
    }
    checkMove(x, y) {
        if (this.tabDrag) { this.dragTab(x); return; }
        if (this.drawerDrag) {
            let d = this.drawerDrag;
            if (!d.moved && Math.abs(x - d.x0) >= 6) {
                d.moved = true;
                if (this._holdTimer) { clearTimeout(this._holdTimer); this._holdTimer = null; }
                if (this._drawerTimer) { clearInterval(this._drawerTimer); this._drawerTimer = null; }
            }
            if (d.moved) {
                this.drawerProg = clamp01(d.prog0 + (d.x0 - x) / this.drawerWidth());
                this.drawerOpen = this.drawerProg > 0.02;
                Paint.all();
            }
            return;
        }
        let dVis = this.dockedActive() || this.drawerProg > 0.05;
        if (dVis && this.drawerScroll.checkMove(x, y)) { Paint.all(); return; }
        let H = this.headerButtons(), hov = "";
        if (pointInRect(x, y, H.back.x, H.back.y, H.back.w, H.back.h)) hov = "hdr:back";
        else if (H.menu.w > 0 && pointInRect(x, y, H.menu.x, H.menu.y, H.menu.w, H.menu.h)) hov = "hdr:menu";
        if (!hov && !this.drawerZone(x, y)) {
            for (let i = 0; i < this._tabHits.length; i++) {
                let r = this._tabHits[i];
                if (pointInRect(x, y, r.x, r.y, r.w, r.h)) { hov = r.id; break; }
            }
        }
        if (!hov && dVis) {
            for (let i = 0; i < this._drawerHits.length; i++) {
                let r = this._drawerHits[i];
                if (pointInRect(x, y, r.x, r.y, r.w, r.h)) { hov = r.id; break; }
            }
        }
        if (hov !== this.drawerHover) { this.drawerHover = hov; Paint.all(); }
        if (dVis) {
            let dr = this.drawerRect();
            if (pointInRect(x, y, dr.x, dr.y, dr.w, dr.h)) return;
        }
        if (this.artDrag) {
            let a = AppState.art2;
            if (a) artDragUpdate(a, this.artDrag, x, y, AppState.w, AppState.h);
            Paint.all();
            return;
        }
        if (this.inSelecting) {
            AppState.terminalCursor = this.inputColAt(x, y);
            Paint.all();
            return;
        }
        if (this.selecting && this.geom) {
            let g = this.geom;
            let ig = this.inputGeom, onInput = this.inlineSel() && ig && ig.rows && ig.rows.length && y >= ig.rows[0].y - 4;
            if (!onInput && y < g.top) { this.scroll.pos = Math.max(0, this.scroll.pos - 1); this._userScrolled = true; }
            else if (!onInput && y > g.top + g.visible * g.lineH) { this.scroll.pos = Math.min(this.scroll.maxPos(), this.scroll.pos + 1); this._userScrolled = true; }
            let p = this.posAt(x, y, true);
            if (p) this.selHead = p;
            Paint.all();
            return;
        }
        if (this.scroll.checkMove(x, y) && this.scroll.drag) this._userScrolled = true;
    }
    checkUp() {
        if (this._holdTimer) { clearTimeout(this._holdTimer); this._holdTimer = null; }
        if (this.tabDrag && this.tabDrag.moved) Paint.all();
        this.tabDrag = null;
        if (this.drawerDrag) {
            let d = this.drawerDrag;
            this.drawerDrag = null;
            if (d.moved) this.setDrawerOpen(this.drawerProg >= (d.prog0 > 0.5 ? 0.7 : 0.3));
            else if (!d.toggledByHold) this.toggleDrawer();
        }
        this.drawerScroll.checkUp();
        if (this.artDrag) { this.artDrag = null; Art2.save(); }
        this.scroll.checkUp();
        this.selecting = false;
        if (this.inSelecting) {
            this.inSelecting = false;
            if (this.inAnchor === AppState.terminalCursor) this.inAnchor = null;
        }
    }
    wheel(step) {
        if (this.dockedActive() || this.drawerProg > 0.05) {
            let dr = this.drawerRect();
            if (pointInRect(mainApp.mx, mainApp.my, dr.x, dr.y, dr.w, dr.h)) {
                this.drawerScroll.wheel(step, 48);
                return;
            }
        }
        this._userScrolled = true;
        this.scroll.wheel(step, 3, true); // instant on purpose: terminal skips glide, so brake/settle/momentum do not apply here (will apply for regular playlists? yeah i think)
        if (this.scroll.pos >= this.scroll.total - this.scroll.visible - 0.5) this._userScrolled = false;
    }
    on_key_down(vkey) {
        let ctrl = utils.IsKeyPressed(17), shift = utils.IsKeyPressed(16), alt = utils.IsKeyPressed(18);
        let buf = AppState.terminalBuffer, pos = AppState.terminalCursor;
        if (ctrl && !shift && !alt && ((vkey >= 49 && vkey <= 57) || (vkey >= 97 && vkey <= 105))) {
            let idx = vkey >= 97 ? vkey - 97 : vkey - 49;
            let tabs = TermSessions.tabs(), tgt = idx === 8 ? tabs[tabs.length - 1] : tabs[idx];
            if (tgt) TermSessions.switchTo(tgt.id);
            return;
        }
        if (ctrl && !shift && !alt && !Bridge.active && vkey === 84) {
            if (!TermSessions.create()) this.log("[!] Session limit (" + HelperCfg.sessionMax() + ") or a script is busy.");
            return;
        }
        if (ctrl && !shift && !alt && !Bridge.active && vkey === 87) {
            let cur = TermSessions.active, first = cur.id === 1;
            TermSessions.close(cur.id);
            if (first) this.log("[*] Session 1 can't be closed, so it was cleared (its helpers were stopped). Ctrl+W closes tabs 2 and up.");
            return;
        }
        if (vkey === 27 && !this.dockedActive() && this.drawerOpen && !Bridge.active && !this.pending) { this.setDrawerOpen(false); return; }
        if (ctrl && !alt && !shift && vkey === 221 && TermSessions.active.helper) {
            HelperMgr.focusOwner(TermSessions.active);
            return;
        }
        if (alt && !ctrl && !shift && vkey >= 37 && vkey <= 40 && this._paneRects && this._paneRects.length > 1) { TermSessions.moveFocus(["left", "up", "right", "down"][vkey - 37]); return; }
        if (alt && shift && !ctrl && vkey >= 37 && vkey <= 40 && TermSessions.inSplit(TermSessions.active)) { TermSessions.resizeFocus(["left", "up", "right", "down"][vkey - 37], 0.05); Paint.all(); return; }
        if (alt && shift && !ctrl && (vkey === 187 || vkey === 107 || vkey === 189 || vkey === 109)) {
            if (!TermSessions.splitFocused("auto")) this.log("[!] Can't split: the session limit is reached or a script is busy.");
            return;
        }
        if (ctrl && shift && !alt && vkey === 87) { TermSessions.close(TermSessions.active.id); return; }
        if (ctrl && shift && !alt && vkey === 9) { this.cycleFocus(); return; }
        if (Bridge.active && Bridge.key(vkey, ctrl, shift)) return;
        if (xshOnly()) return;
		if (ctrl && (vkey === 32 || vkey === 73)) { this.tabComplete(); return; }
        let inSel = this.inputSelRange();

        if (ctrl && (vkey === 187 || vkey === 107 || vkey === 189 || vkey === 109 || vkey === 48 || vkey === 96)) {
            let up = vkey === 187 || vkey === 107, reset = vkey === 48 || vkey === 96;
            if (reset) TermZoom.set(TermSessions.active, 1); else TermZoom.step(TermSessions.active, up ? 0.09 : -0.09);
            return;
        }

        if (ctrl && vkey === 65) {
            if (this.inlineSel()) { this.selectAllOutput(); Paint.all(); return; }
            let allIn = !!(inSel && inSel.s === 0 && inSel.e === buf.length);
            if (this.selRange() && buf.length > 0) {
                this.clearSelection();
                this.inAnchor = 0; AppState.terminalCursor = buf.length;
            } else if (buf.length > 0 && !allIn) {
                this.inAnchor = 0; AppState.terminalCursor = buf.length;
            } else {
                this.selectAllOutput();
            }
            Paint.all();
            return;
        }

        if (ctrl && vkey === 67 && !inSel && !buf && !this.getSelectionText() && this.interruptAttached()) { Paint.all(); return; }
        if (ctrl && (vkey === 67 || vkey === 88)) {
            let outSel = this.getSelectionText();
            let text = (this.inlineSel() && this.selRange()) ? outSel : (inSel ? buf.slice(inSel.s, inSel.e) : (outSel || buf));
            if (text) {
                if (!clipboardSet(text)) this.log("Clipboard is not available from this panel.");
            }
            if (vkey === 88) {
                if (inSel) this.deleteInputSel();
                else if (!outSel && buf) { AppState.terminalBuffer = ""; AppState.terminalCursor = 0; }
            }
            Paint.all();
            return;
        }
        if (ctrl && vkey === 86) {
            let t = clipboardGet();
            if (t) {
                t = t.replace(/\r\n?/g, "\n").replace(/[\x00-\x09\x0b-\x1f]/g, "");
                if (pasteLimitOn() && t.length > 572) this.log("[!] paste blocked: " + t.length + " characters (max 572). Turn the limit off: pastelimit off");
                else this.insertText(t);
            }
            Paint.all();
            return;
        }

        if (vkey === 8) {
            if (!this.deleteInputSel()) {
                this.clearSelection();
                if (ctrl) { let start = wordLeftBoundary(buf, pos); AppState.terminalBuffer = buf.slice(0, start) + buf.slice(pos); AppState.terminalCursor = start; }
                else if (pos > 0) { AppState.terminalBuffer = buf.slice(0, pos - 1) + buf.slice(pos); AppState.terminalCursor = pos - 1; }
            }
        } else if (vkey === 46) {
            if (!this.deleteInputSel()) {
                this.clearSelection();
                if (ctrl) { let end = wordRightBoundary(buf, pos); AppState.terminalBuffer = buf.slice(0, pos) + buf.slice(end); }
                else if (pos < buf.length) { AppState.terminalBuffer = buf.slice(0, pos) + buf.slice(pos + 1); }
            }
        } else if (vkey === 37) {
            if (!shift && !ctrl && inSel) { this.clearSelection(); this.inAnchor = null; AppState.terminalCursor = inSel.s; }
            else this.moveCursor(ctrl ? wordLeftBoundary(buf, pos) : Math.max(0, pos - 1), shift);
        } else if (vkey === 39) {
            if (!shift && !ctrl && inSel) { this.clearSelection(); this.inAnchor = null; AppState.terminalCursor = inSel.e; }
            else this.moveCursor(ctrl ? wordRightBoundary(buf, pos) : Math.min(buf.length, pos + 1), shift);
        } else if (vkey === 38 || vkey === 40) {
            this.historyStep(vkey === 38 ? -1 : 1);
        } else if (vkey === 36) { this.moveCursor(0, shift); }
        else if (vkey === 35) { this.moveCursor(buf.length, shift); }
        else if (vkey === 27) { this.clearSelection(); this.inAnchor = null; if (this.pending) { this.pending = null; this.log("[*] Cancelled."); } }
        else if (vkey === 9) { this.tabComplete(); return; }
        else if (vkey === 13) { this.runBufferLines(); return; }
        Paint.all();
    }
    on_char(code) {
        if (utils.IsKeyPressed(17) && !utils.IsKeyPressed(18)) return;
        if (code < 32 || code === 127) return;
        if (Bridge.active) { Bridge.send(String.fromCharCode(code)); return; }
        if (xshOnly()) return;
        this.insertText(String.fromCharCode(code));
        Paint.all();
    }
    findPlaylistByName(name) {
        let lower = String(name).toLowerCase();
        for (let i = 0; i < plman.PlaylistCount; i++) if (plman.GetPlaylistName(i).toLowerCase() === lower) return i;
        return -1;
    }
    historyStep(dir) {
        let h = AppState.terminalCmdHistory;
        if (h.length === 0) return;
        this.clearSelection(); this.inAnchor = null;
        if (this.histIdx === -1) {
            if (dir > 0) return;
            this.histDraft = AppState.terminalBuffer;
            this.histIdx = h.length;
        }
        this.histIdx += dir;
        if (this.histIdx < 0) this.histIdx = 0;
        if (this.histIdx >= h.length) { this.histIdx = -1; AppState.terminalBuffer = this.histDraft; }
        else AppState.terminalBuffer = h[this.histIdx];
        AppState.terminalCursor = AppState.terminalBuffer.length;
    }
    inputWrapMax() {
        let R = this._paneRects, f = R && TermSessions.active ? R.find(r => r.sid === TermSessions.active.id) : null;
        if (!f) return this.wrapMax();
        let cw = this.cw > 0 ? this.cw : (this.tw("W".repeat(40)) / 40 || 8);
        return Math.max(12, Math.floor((f.w - 40) / cw));
    }
    wrapMax() {
        let cw = this.cw > 0 ? this.cw : (this.tw("W".repeat(40)) / 40 || 8);
        return Math.max(20, Math.floor((this.sbMetrics(this.termRightEdge()).textR - 20) / cw));
    }
    wrappyWrap(a, over) {
        let isObj = a && typeof a === "object";
        let max = over || this.wrapMax();
        if (!over) this._wrapCols = max;
        let isPrompt = !!(isObj && a.prompt);
        let t = isPrompt ? String(a.text) : entryText(a);
        let first = isPrompt ? Math.max(8, max - (a.ps ? cellCount(a.ps) : 4)) : max;
        if (cellCount(t) <= first) return [a];
        if (isObj && a.neo) return [a]; 

        let starts = [0], cells = 0, lim = first;
        for (let i = 0; i < t.length; i++) {
            let c = cellCount(t.charAt(i));
            if (cells + c > lim) { starts.push(i); cells = 0; lim = max; }
            cells += c;
        }
        let colorAt = null;
        if (isObj && a.neo) {
            let vs = t.length - String(a.value || "").length, ec = TermStyle.artTone(a.color);
            colorAt = [];
            for (let i = 0; i < t.length; i++) colorAt.push(COL_TERM_LOG);
            let fill = (from, to, col) => { for (let i = Math.max(0, from); i < Math.min(t.length, to); i++) colorAt[i] = col; };
            fill(0, String(a.art || "").length, ec);
            if (a.art2) fill(a.art2Col, a.art2Col + a.art2.length, a.color2);
            if (a.label) fill(a.artCols, vs, ec);
            fill(vs, t.length, a.label ? COL_TERM_WHITE : ec);
        }

        let out = [];
        for (let k = 0; k < starts.length; k++) {
            let s = starts[k], e = k + 1 < starts.length ? starts[k + 1] : t.length;
            let seg = t.slice(s, e), ne;
            if (isPrompt) {
                ne = { prompt: true, text: seg, ps: a.ps };
            } else if (colorAt) {
                let runs = [];
                for (let i = 0; i < seg.length; i++) {
                    let col = colorAt[s + i], last = runs[runs.length - 1];
                    if (last && last.color === col) last.text += seg.charAt(i);
                    else runs.push({ text: seg.charAt(i), col: i, color: col });
                }
                ne = { text: seg, color: COL_TERM_LOG, runs: runs, ascii: true };
            } else {
                ne = isObj ? Object.assign({}, a, { text: seg }) : { text: seg, color: COL_TERM_LOG };
                if (isObj && a.runs) {
                    ne.runs = [];
                    a.runs.forEach(r => {
                        let rs = r.col, re = r.col + r.text.length;
                        let x0 = Math.max(rs, s), x1 = Math.min(re, e);
                        if (x1 > x0) ne.runs.push({ text: r.text.slice(x0 - rs, x1 - rs), col: x0 - s, color: r.color, bg: r.bg });
                    });
                }
            }
            if (k > 0) ne.cont = true; else ne.wrapSrc = a;
            out.push(ne);
        }
        return out;
    }
    reflow() {
        if (Bridge.active || !AppState.welcomeDone) return;
        let max = this.wrapMax();
        if (max === this._wrapCols) return;
        let logs = AppState.terminalLogs, oldLen = logs.length, lines = [], i = 0, welcomed = false, wsrc = new Set();
        while (i < logs.length) {
            let start = i, head = logs[i++];
            let hasSrc = !!(head && typeof head === "object" && head.wrapSrc !== undefined);
            while (i < logs.length && isContRow(logs[i])) i++;
            let src = hasSrc ? head.wrapSrc : head;
            if (src && typeof src === "object" && src.welcome) {
                if (!welcomed) { welcomed = true; (src.noNeo ? buildClearedWelcome() : NeoLive.keepGen(src.gen, () => welcomeSources(max))).forEach(x => { wsrc.add(x); lines.push(x); }); }
                continue;
            }
            if (hasSrc) lines.push(head.wrapSrc);
            else for (let k = start; k < i; k++) lines.push(logs[k]);
        }
        this.clearSelection();
        logs.length = 0;
        let wRows = 0;
        for (let k = 0; k < lines.length; k++) {
            let w = this.wrappyWrap(lines[k]);
            if (wsrc.has(lines[k])) wRows += w.length;
            for (let j = 0; j < w.length; j++) logs.push(w[j]);
        }
        if (welcomed) AppState.welcomeN = wRows;
        this._wrapCols = max;
        this.trimLogs();
        if (this._userScrolled) { this.scroll.pos = Math.round(this.scroll.pos * logs.length / Math.max(1, oldLen)); this._seenLen = Math.round(this._seenLen * logs.length / Math.max(1, oldLen)); }
        Paint.all();
    }
    pushLog(a) {
        let w = this.wrappyWrap(a);
        for (let i = 0; i < w.length; i++) AppState.terminalLogs.push(w[i]);
    }
    pushLogTo(sess, a) {
        let w = TermZoom.at(TermZoom.of(sess), () => this.wrappyWrap(a, this.wrapMax()));
        for (let i = 0; i < w.length; i++) sess.logs.push(w[i]);
    }
    logTo(sess) {
        let args = [];
        for (let i = 1; i < arguments.length; i++) args.push(arguments[i]);
        if (!sess || sess === TermSessions.active) { this.log.apply(this, args); return; }
        let failed = false;
        for (let i = 0; i < args.length; i++) {
            let a = args[i], t = entryText(a);
            if (failed || (typeof a === "string" && /^(\[!\]|Usage:|Unknown command|Error:|grep:|wc:|df:|No (playlist|station|match|active playlist)|Nothing is playing)/.test(t))) {
                failed = true;
                this.errTo(sess, a);
                continue;
            }
            this.pushLogTo(sess, a);
            if (t) LogFile.append(t);
        }
        sess.unread = true;
        this.trimLogsFor(sess);
        if (AppState.terminalOpen && this.drawerOpen) Paint.all();
    }
    outTo(sess) {
        let args = [];
        for (let i = 1; i < arguments.length; i++) args.push(ansiWrap(arguments[i]));
        if (!sess || sess === TermSessions.active) { this.out.apply(this, args); return; }
        for (let i = 0; i < args.length; i++) {
            let a = args[i], t = entryText(a);
            this.pushLogTo(sess, a);
            if (t) LogFile.append(t);
        }
        sess.unread = true;
        this.trimLogsFor(sess);
        if (AppState.terminalOpen && this.drawerOpen) Paint.all();
    }
    errTo(sess) {
        let args = [];
        for (let i = 1; i < arguments.length; i++) args.push(arguments[i]);
        if (!sess || sess === TermSessions.active) { this.err.apply(this, args); return; }
        for (let i = 0; i < args.length; i++) {
            let a = args[i], t = entryText(a);
            this.pushLogTo(sess, a);
            if (t) LogFile.append(t);
        }
        sess.unread = true;
        this.trimLogsFor(sess);
        if (AppState.terminalOpen && this.drawerOpen) Paint.all();
    }
    log() {
        let failed = false;
        for (let i = 0; i < arguments.length; i++) {
            let a = arguments[i], t = entryText(a);
            if (failed || (typeof a === "string" && /^(\[!\]|Usage:|Unknown command|Error:|grep:|wc:|df:|No (playlist|station|match|active playlist)|Nothing is playing)/.test(t))) {
                failed = true;
                this.err(a);
                continue;
            }
            if (Shell.cap) { Shell.cap.push(a); continue; }
            this.pushLog(a);
            if (t) LogFile.append(t);
        }
        this.trimLogs();
		this.touch();
    }
    out() {
        for (let i = 0; i < arguments.length; i++) arguments[i] = ansiWrap(arguments[i]);
        for (let i = 0; i < arguments.length; i++) {
            let a = arguments[i], t = entryText(a);
            if (Shell.cap) {
                if (Shell.cap.noNl && Shell.cap.length && typeof a === "string" && typeof Shell.cap[Shell.cap.length - 1] === "string") {
                    Shell.cap[Shell.cap.length - 1] += a;
                } else {
                    Shell.cap.push(a);
                }
                Shell.cap.noNl = false;
                continue;
            }
            this.pushLog(a);
            if (t) LogFile.append(t);
        }
        this.trimLogs();
        this.touch();
    }
    warn() { if (Root.on) return; 
        for (let i = 0; i < arguments.length; i++) {
            let a = arguments[i], t = entryText(a);
            this.pushLog(a);
            if (t) LogFile.append(t);
        }
        this.trimLogs();
		this.touch();
    }
    err() { // stderr: sets rc = 1, bypasses Shell.cap unless 2>&1 (impossible) (cops called)
        Shell.rc = 1;
        if (Shell.errSink === "null") return;
        for (let i = 0; i < arguments.length; i++) {
            let a = arguments[i], t = entryText(a);
            if (Shell.errSink) {
                Shell.errSink.push(a);
                Shell.errSink.noNl = false;
                continue;
            }
            this.pushLog(a);
            if (t) LogFile.append(t);
        }
        this.trimLogs();
		this.touch();
    }

    plNameTaken(name, exceptIdx) { let i = this.findPlaylistByName(name); return i >= 0 && i !== exceptIdx; }
    askConfirm(text, onYes) {
        if (this.pending) { this.err("[!] Another question is still waiting. Answer it first."); return; }
        this.log(text);
        this.pending = { kind: "yn", onYes: onYes };
    }
    ask(skip, text, onYes) {
        if (skip && Shell.depth === 0) { onYes(); return; }
        if (Shell.depth > 0) { this.log("[!] confirmation needed: scripts cannot skip prompts, type the command yourself"); return; }
        this.askConfirm(text + " [y/N]  (type y to confirm)", onYes);
    }
    logPrivate(text) { pushTermLine({ text: String(text), color: COL_TERM_GOLD, priv: true }); this.trimLogs(); }
    shellCwd() {
        let ok = p => { try { return p && art1Fso().FolderExists(p) ? p : ""; } catch (e) { ErrLog.note("Terminal.ok:20424", e); return ""; } };
        let home = stripSlash(F2kEnv.get("HOME")), prefix = stripSlash(F2kEnv.get("PREFIX"));
        if (!ok(AppState.shellCwd)) {
            AppState.shellCwd = ok(home) || ok(prefix) || ok(home + "\\playlists") || "C:\\";
        }
        return AppState.shellCwd;
    }
    lanIP() {
        runCmdCaptureAsync("ipconfig", (x) => { this._ipText = x; });
        return pickLanIp(this._ipText);
    }
    lanIPAsync(callback) {
        runCmdCaptureAsync("ipconfig", (t) => { callback(pickLanIp(t)); });
    }
    setShellCwd(p) {
        let abs = toWinPath(p);
        if (!isAbsWinPath(abs)) abs = this.shellCwd() + "\\" + abs;
        try { abs = art1Fso().GetAbsolutePathName(abs); } catch (e) { ErrLog.note("Terminal.setShellCwd:20441", e); return false; }
        try { if (!art1Fso().FolderExists(abs)) return false; } catch (e) { ErrLog.note("Terminal.setShellCwd:20442", e); return false; }
        AppState.shellCwd = stripSlash(abs);
        AppState.lsFolder = true;
        return true;
    }
    fsResolve(p) {
        if (!p) return this.shellCwd();
        let abs = toWinPath(p);
		if (!isAbsWinPath(abs)) abs = this.shellCwd() + "\\" + abs;
		try { abs = fsoResolvePath(abs); } catch (e) { ErrLog.note("Terminal.fsResolve:20451", e); }
		return abs;
	}
    runCmdCapture(cmd) {
        try {
            let sh = getShell();
            let dir = stripSlash(F2kEnv.get("TMPDIR"));
            let tmp = dir + "\\cmd-" + Date.now() + ".txt"; if (!pathVarSafe(tmp) || /[\r\n\x00]/.test(cmd)) return "";
            try { fsoMkdirP(art1Fso(), dir); } catch (e) { ErrLog.note("Terminal.runCmdCapture:20459", e); }
            sh.Run('cmd /s /c "' + cmd + ' > "' + tmp + '" 2>&1"', 0, true);
            let t = art1ReadText(tmp);
            try { art1Fso().DeleteFile(tmp, true); } catch (e) { ErrLog.note("Terminal.runCmdCapture:20462", e); }
            return t || "";
        } catch (e) { ErrLog.note("Terminal.runCmdCapture:20464", e); return ""; }
    }
    cmdCd(parts) {
        let a = parts.slice(1), phys = false;
        while (a.length && /^-[LP]+$/.test(a[0])) { if (a[0].indexOf("P") >= 0) phys = true; else phys = false; a.shift(); }
        if (a[0] === "--") a.shift();
        let name = a.join(" ").trim();
        if (!name) { this.handleFsCommand(["fs", "cd", "$HOME"]); return; }
        if (FS_PATHLIKE.test(name) || name === "-") { this.handleFsCommand(["fs", "cd", name]); return; }
        if (Shell.depth === 0 && !phys) {
            let idx = this.findPlaylistByName(name);
            if (idx < 0 && /^\d+$/.test(name)) { let vis = visiblePlaylists(); if (+name >= 1 && +name <= vis.length) idx = vis[+name - 1]; }
            if (idx >= 0) { plman.ActivePlaylist = idx; AppState.lsFolder = false; this.log('Switched to "' + plman.GetPlaylistName(idx) + '".'); try { if (art1Fso().FolderExists(this.fsResolve(name))) this.log("[~] A folder with this name also exists. For the folder type: cd ./" + name); } catch (e) { ErrLog.note("Terminal.cmdCd:20476", e); } return; }
        }
        try { if (art1Fso().FolderExists(this.fsResolve(name))) { this.handleFsCommand(["fs", "cd", name]); return; } } catch (e) { ErrLog.note("Terminal.cmdCd:20478", e); }
        if (Shell.shopt.cdable_vars && /^[A-Za-z_]\w*$/.test(name)) {
            let v = Shell.val(name, true);
            if (v && art1Fso().FolderExists(this.fsResolve(v))) { this.log(v); this.handleFsCommand(["fs", "cd", v]); return; }
        }
        if (Shell.shopt.cdspell && !/[\\\/]/.test(name)) {
            try {
                let fd = art1Fso().GetFolder(this.shellCwd()), subs = [];
                for (let e = new Enumerator(fd.SubFolders); !e.atEnd(); e.moveNext()) subs.push(e.item().Name);
                let sm = this.spellMatch(name, subs);
                if (sm.length === 1) { this.out(sm[0]); this.handleFsCommand(["fs", "cd", sm[0]]); return; }
            } catch (e) { ErrLog.note("Terminal.cmdCd:20489", e); }
        }
        this.err("cd: " + name + ": No such file or directory");
        Shell.rc = 1;
    }

    lsRow(x, f) {
        let name = x.name + (x.dir ? "\\" : "");
        if (!f.l) return name;
        let size = x.dir ? "" : (f.h ? humanSize(x.size, true) : String(x.size));
        return (x.mode || (x.dir ? "d" : "-")) + "  " + fmtDate(x.date) + "  " + size.padStart(12) + "  " + name;
    }
    fsLs(args) { // wrote in one go. dizzy, i am
        let o = unixArgs(args || []), f = o.flags, fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.fsLs:20503", e); this.log("[!] File access is unavailable here."); return; }
        let joined = o.rest.join(" ");
        let multi = o.rest.length > 1 && !(joined && (fso.FileExists(this.fsResolve(joined)) || fso.FolderExists(this.fsResolve(joined))));
        let specs = multi ? o.rest : [joined];
        let anyDir = multi && specs.some(sp => { try { return fso.FolderExists(this.fsResolve(sp)); } catch (e) { ErrLog.note("Terminal.anyDir:20507", e); return false; } });
        specs.forEach((sp, si) => {
        if (anyDir) { if (si > 0) this.out(""); this.out(sp + ":"); }
        let target = this.fsResolve(sp), wildRe = null;
        try { let nm = art1Fso().GetFileName(target); if (/[*?]/.test(nm)) { wildRe = new RegExp("^" + nm.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i"); target = art1Fso().GetParentFolderName(target); } } catch (e) { ErrLog.note("Terminal.fsLs:20511", e); }
        if (!this.fsAllow(target, "r", "ls")) return;
        try {
            if (fso.FileExists(target)) {
                let fl = fso.GetFile(target);
                this.out(this.lsRow({ name: fl.Name, dir: false, size: fl.Size, date: fl.DateLastModified, mode: modeString(fl.Name, false, fl.Attributes) }, f));
                return;
            }
            if (!fso.FolderExists(target)) { this.log("[!] No such file or folder: " + target); return; }
            let folder = fso.GetFolder(target), list = [];
            let add = (it, dir) => {
                if (wildRe && !wildRe.test(it.Name)) return;
                let hidden = false; try { hidden = (it.Attributes & 2) !== 0; } catch (e) { ErrLog.note("Terminal.add:20523", e); }
                if (hidden && !f.a) return;
                let size = 0; if (!dir) { try { size = it.Size; } catch (e) { ErrLog.note("Terminal.add:20525", e); } }
                let at = 0; try { at = it.Attributes; } catch (e) { ErrLog.note("Terminal.add:20526", e); }
                list.push({ name: it.Name, dir: dir, size: size, date: it.DateLastModified, mode: modeString(it.Name, dir, at) });
            };
            for (let e = new Enumerator(folder.SubFolders); !e.atEnd(); e.moveNext()) add(e.item(), true);
            if (!f.d) for (let e2 = new Enumerator(folder.Files); !e2.atEnd(); e2.moveNext()) add(e2.item(), false);
            list.sort((a, b) => a.dir !== b.dir ? (a.dir ? -1 : 1) : (a.name.toLowerCase() < b.name.toLowerCase() ? -1 : 1));
            if (!list.length) { this.out("(empty)"); return; }
            if (f.l) this.out("total " + list.length);
            list.forEach(x => this.out(this.lsRow(x, f)));
        } catch (e) { ErrLog.note("Terminal.fsLs:20535", e); this.log("[!] " + e.message); }
        });
    }
    shortArgs(args, who, flags, vals, longs) {
        let out = { f: {}, o: {}, multi: {}, rest: [] };
        const set = (c, v) => { out.o[c] = v; (out.multi[c] = out.multi[c] || []).push(v); };
        for (let i = 0; i < args.length; i++) {
            let x = args[i];
            if (x === "--") { out.rest = out.rest.concat(args.slice(i + 1)); break; }
            if (x.slice(0, 2) === "--") {
                let eq = x.indexOf("="), name = eq < 0 ? x.slice(2) : x.slice(2, eq), c = longs && hasOwn(longs, name) ? longs[name] : null;
                if (c === null) { this.err(who + ": unsupported option --" + name); return null; }
                if (vals.indexOf(c) >= 0) set(c, eq < 0 ? args[++i] : x.slice(eq + 1)); else out.f[c] = true;
                continue;
            }
            if (x.length > 1 && x.charAt(0) === "-") {
                for (let j = 1; j < x.length; j++) {
                    let c = x.charAt(j);
                    if (vals.indexOf(c) >= 0) {
                        let v = j + 1 < x.length ? x.slice(j + 1) : args[++i];
                        if (v === undefined) { this.err(who + ": option -" + c + " needs a value"); return null; }
                        set(c, v);
                        break;
                    }
                    if (flags.indexOf(c) < 0) { this.err(who + ": unsupported option -" + c); return null; }
                    out.f[c] = true;
                }
                continue;
            }
            out.rest.push(x);
        }
        return out;
    }
    fsCat(args) {
        LogFile.flush();
        let o = this.shortArgs((args || []).filter(a => a !== ""), "cat", "nbsETAvu", "", { number: "n", "number-nonblank": "b", "squeeze-blank": "s", "show-ends": "E", "show-tabs": "T", "show-all": "A" });
        if (!o) return;
        let f = o.f, files = o.rest, ends = f.E || f.A, tabs = f.T || f.A;
        let fso = art1Fso(), direct = Shell.direct, budget = direct ? 2000 : Infinity, printed = 0, hidden = 0, num = 0, blank = false;
        const emit = l => {
            if (f.s && l === "") { if (blank) return; blank = true; } else blank = false;
            if (tabs) l = l.replace(/\t/g, "^I");
            if (ends) l += "$";
            if (f.b ? l !== (ends ? "$" : "") : f.n) l = String(++num).padStart(6) + "\t" + l;
            if (printed < budget) { this.out(l); printed++; } else hidden++;
        };
        if (!files.length && Shell.stdin !== null) files = ["-"];
        if (!files.length) { this.err("Usage: fs cat <file>..."); return; }
        files = this.globList(files);
        let noNl = false;
        files.forEach(p => {
            noNl = false;
            if (p === "/dev/null") return;
            if (p === "-" && Shell.stdin !== null) { let s = Shell.consumeStdin(); noNl = !!s.noNl; s.forEach(emit); return; }
            if (p === "-" && Shell.stdin !== null) { Shell.stdin.forEach(l => this.out(l)); return; } //
            let target = this.fsResolve(p);
            if (!this.fsAllow(target, "r", "cat")) return;
            try {
                if (!fso.FileExists(target)) { this.err("cat: " + p + ": No such file"); return; }
                if (fso.GetFile(target).Size > (direct ? MB : 32 * MB)) { this.err("cat: " + p + ": " + formatBytes(fso.GetFile(target).Size) + " is too big to print. Use: fs head / fs tail, or redirect: cat file > out"); return; }
            } catch (e) { ErrLog.note("Terminal.fsCat:20595", e); this.err("cat: " + p + ": " + e.message); return; }
            let t = readTextUtf8(target);
            if (t === null) { this.err("cat: " + p + ": could not read"); return; }
            if (t.indexOf("\u0000") >= 0) { this.err("cat: " + p + ": looks like a binary file"); return; }
            let lines = t.split(/\r?\n/);
            if (lines.length && lines[lines.length - 1] === "") lines.pop();
            else noNl = lines.length > 0 && t.length > 0;
            lines.forEach(emit);
        });
        if (noNl && Shell.cap && !ends) Shell.cap.noNl = true;
        if (hidden > 0) this.log("... " + hidden + " more lines (use fs tail / head, or redirect to a file)");
    }
    fsMkdir(args) {
        let o = unixArgs(args || []);
        if (!o.rest.length) { this.log("Usage: fs mkdir <path>..."); return; }
        let fso = art1Fso();
        o.rest.forEach(a => {
            if (!a) { this.err("[!] mkdir: empty path"); return; }
            let p = this.fsResolve(a);
			if (!this.fsAllow(p, "w", "mkdir")) return;
            try {
                if (fso.FileExists(p)) { this.log("[!] A file with that name exists: " + p); return; }
                if (fso.FolderExists(p)) { this.log("[*] Already exists: " + p); return; }
                fsoMkdirP(fso, p); this.log("[OK] Created " + p);
            } catch (e) { ErrLog.note("Terminal.fsMkdir:20619", e); this.log("[!] " + p + ": " + e.message); }
        });
    }
    fsTouch(args) {
        let o = unixArgs(args || []);
        if (!o.rest.length) { this.log("Usage: fs touch <file>..."); return; }
        let fso = art1Fso();
        o.rest.forEach(a => {
            let p = this.fsResolve(a);
			if (!this.fsAllow(p, "w", "touch")) return;
            try {
                if (fso.FolderExists(p)) { this.log("[*] That is a folder: " + p); return; }
                if (fso.FileExists(p)) { this.log("[*] Exists: " + p); return; }
                let ts = fso.CreateTextFile(p, false, false); ts.Close(); this.log("[OK] Created " + p);
            } catch (e) { ErrLog.note("Terminal.fsTouch:20633", e); this.log("[!] " + p + ": " + e.message); }
        });
    }
    fsProtected(p, ownOk) {
        let n = stripSlash(p).toLowerCase();
        if (!n || /^[a-z]:$/.test(n) || /^\\\\[^\\]+(\\[^\\]+)?$/.test(n)) return "a drive or network root";
        let d0 = F2kEnv.defaults();
        let list = [winEnv("SystemRoot"), winEnv("ProgramFiles"), winEnv("ProgramFiles(x86)"), winEnv("ProgramData"),
                    winEnv("USERPROFILE")];
        if (!ownOk) list.push(d0.HOME, d0.PREFIX);
        try { list.push(cleanPath(fb.ProfilePath), cleanPath(fb.FoobarPath)); } catch (e) { ErrLog.note("Terminal.fsProtected:20643", e); }
        for (let i = 0; i < list.length; i++) {
            let q = stripSlash(list[i] || "").toLowerCase();
            if (!q) continue;
            if (q === n || q.indexOf(n + "\\") === 0) return stripSlash(list[i]);
        }
        return "";
    }
    fsRm(args) {
        let o = unixArgs(args || []), f = o.flags, fso;
        let rec = !!(f.r || f.R || f.recursive), force = !!(f.f || f.force), skip = !!(f.y || f.yes || force);
        if (!o.rest.length) { this.log("Usage: fs rm [-r] [-f] [-y] <path>...", "  -r folders too   -f ignore missing files, no prompt   -y no prompt"); return; }
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.fsRm:20655", e); this.log("[!] File access is unavailable here."); return; }
        let targets = [];
        o.rest.forEach(a => {
            let p = this.fsResolve(a);
			if (!this.fsAllow(p, "w", "rm")) return;
			try { if (fso.FolderExists(p) && Perm.treeHasReparse(p)) { this.err("[!] " + p + " contains a junction/symlink. Remove the link itself first."); return; } } catch (e) { ErrLog.note("Terminal.fsRm:20660", e); }
            try {
                if (/[*?]/.test(fso.GetFileName(p))) {
                    let parent = fso.GetParentFolderName(p);
                    if (!fso.FolderExists(parent)) { this.log("[!] No such folder: " + parent); return; }
                    let pat = fso.GetFileName(p);
                    let _bs = String.fromCharCode(92), _esc = "";
                    for (let _gi = 0; _gi < pat.length; _gi++) { let _gc = pat.charAt(_gi); if (".+^$(){}|[]".indexOf(_gc) >= 0 || _gc === _bs) _esc += _bs + _gc; else _esc += _gc; }
                    _esc = _esc.replace(/[*]/g, ".*").replace(/[?]/g, ".");
                    let re = new RegExp("^" + _esc + "$", "i");
                    let folder = fso.GetFolder(parent);
                    for (let e = new Enumerator(folder.Files); !e.atEnd(); e.moveNext()) {
                        let f = e.item();
                        if (re.test(f.Name)) targets.push({ p: f.Path });
                    }
                    if (rec) {
                        for (let e2 = new Enumerator(folder.SubFolders); !e2.atEnd(); e2.moveNext()) {
                            let d = e2.item();
                            if (!re.test(d.Name)) continue;
                            let why = this.fsProtected(d.Path);
                            if (why) { this.log("[!] Refusing to delete " + d.Path + " (it is or contains " + why + ")."); continue; }
                            try { if (Perm.treeHasReparse(d.Path)) { this.err("[!] " + d.Path + " contains a junction/symlink. Remove the link itself first."); continue; } } catch (e3) { ErrLog.note("Terminal.fsRm:20681", e3); }
                            targets.push({ p: d.Path, dir: true });
                        }
                    }
                } else if (fso.FileExists(p)) targets.push({ p: p });
                else if (fso.FolderExists(p)) {
                    if (!rec) { this.log("[!] " + p + " is a folder (use -r)."); return; }
                    let why = this.fsProtected(p);
                    if (why) { this.log("[!] Refusing to delete " + p + " (it is or contains " + why + ")."); return; }
                    targets.push({ p: p, dir: true });
                } else if (!force) this.log("[!] Not found: " + p);
            } catch (e) { ErrLog.note("Terminal.fsRm:20692", e); this.log("[!] " + p + ": " + e.message); }
        });
        if (!targets.length) return;
        let what = targets.length === 1 ? targets[0].p : targets.length + " items";
        this.ask(skip, "Permanently delete " + what + (targets.some(t => t.dir) ? " (including folders, recursively)" : "") + "?", () => {
            targets.forEach(t => {
                try {
                    if (t.dir) fso.DeleteFolder(t.p, true); else fso.DeleteFile(t.p, true);
                    this.log("[OK] Removed " + t.p);
                } catch (e) { ErrLog.note("Terminal.fsRm:20701", e); this.log("[!] " + t.p + ": " + e.message); }
            });
        });
    }
    fsRmdir(args) {
        let o = unixArgs(args || []), skip = !!(o.flags.y || o.flags.yes), fso;
        if (!o.rest.length) { this.log("Usage: fs rmdir [-y] <folder>   (empty folders only; fs rm -r for the rest)"); return; }
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.fsRmdir:20708", e); this.log("[!] File access is unavailable here."); return; }
        let p = this.fsResolve(o.rest.join(" "));
		if (!this.fsAllow(p, "w", "rmdir")) return;
        try {
            if (!fso.FolderExists(p)) { this.log("[!] Not a folder: " + p); return; }
            let d = fso.GetFolder(p);
            if (d.Files.Count > 0 || d.SubFolders.Count > 0) { this.log("[!] Folder is not empty: " + p, "    Use: fs rm -r \"" + p + "\""); return; }
            let why = this.fsProtected(p);
            if (why) { this.log("[!] Refusing to remove " + p + " (it is or contains " + why + ")."); return; }
        } catch (e) { ErrLog.note("Terminal.fsRmdir:20717", e); this.log("[!] " + e.message); return; }
        this.ask(skip, "Remove empty folder " + p + "?", () => {
            try { fso.DeleteFolder(p, true); this.log("[OK] Removed " + p); } catch (e) { ErrLog.note("Terminal.fsRmdir:20719", e); this.log("[!] " + e.message); }
        });
    }
    fsCp(args, move) {
        let verb = move ? "mv" : "cp", o = unixArgs(args || []), f = o.flags, fso;
        let rec = !!(f.r || f.R || f.recursive), skip = !!(f.y || f.yes || f.f || f.force);
        if (o.rest.length < 2) { this.log("Usage: fs " + verb + (move ? "" : " [-r]") + " [-y] <src>... <dst>   (quote paths with spaces; * and ? allowed)"); return; }
        if (o.rest.length > 2 || /[*?]/.test(o.rest[0])) { this.fsCpMany(o, move); return; }
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.fsCp:20727", e); this.log("[!] File access is unavailable here."); return; }
        let src = this.fsResolve(o.rest[0]), dst = this.fsResolve(o.rest[1]);
		if (!this.fsAllow(src, move ? "w" : "r", verb) || !this.fsAllow(dst, "w", verb)) return;
        try {
            let srcDir = fso.FolderExists(src), srcFile = fso.FileExists(src);
            if (!srcDir && !srcFile) { this.log("[!] Not found: " + src); return; }
            if (srcDir && !move && !rec) { this.log("[!] " + src + " is a folder (use -r)."); return; }
            if (/[\\\/]$/.test(o.rest[1]) && !fso.FolderExists(dst)) fsoMkdirP(fso, dst);
            if (fso.FolderExists(dst)) dst = stripSlash(dst) + "\\" + fso.GetFileName(src);
            if (src.toLowerCase() === dst.toLowerCase()) { this.log("[!] Source and destination are the same."); return; }
            if (srcDir && Perm.treeHasReparse(src)) { this.err("[!] " + src + " contains a junction/symlink. Refusing."); return; }
            if (srcDir && (dst.toLowerCase() + "\\").indexOf(src.toLowerCase() + "\\") === 0) { this.log("[!] Cannot put a folder inside itself."); return; }
            if (move && srcDir) { let why = this.fsProtected(src); if (why) { this.log("[!] Refusing to move " + src + " (it is or contains " + why + ")."); return; } }
            let dstFile = fso.FileExists(dst), dstDir = fso.FolderExists(dst), exists = dstFile || dstDir;
            if ((srcDir && dstFile) || (srcFile && dstDir)) { this.log("[!] A " + (dstFile ? "file" : "folder") + " with that name is already at the destination."); return; }
            let go = () => {
                try {
                    if (move) {
                        if (srcFile) { let bak = dst + ".f2kbak"; while (exists && (fso.FileExists(bak) || fso.FolderExists(bak))) bak += "_"; if (exists) fso.MoveFile(dst, bak); try { fso.MoveFile(src, dst); } catch (e1) { ErrLog.note("Terminal.go:20745", e1); if (exists) fso.MoveFile(bak, dst); throw e1; } if (exists) fso.DeleteFile(bak, true); }
                        else {
                            let bak = dst + ".f2kbak";
                            while (exists && (fso.FileExists(bak) || fso.FolderExists(bak))) bak += "_";
                            if (exists) fso.MoveFolder(dst, bak);
                            try {
                                try { fso.MoveFolder(src, dst); } catch (e) { ErrLog.note("Terminal.go:20751", e); fso.CopyFolder(src, dst, true); fso.DeleteFolder(src, true); }
                            } catch (e1) { ErrLog.note("Terminal.go:20752", e1);
                                if (exists) { try { if (!fso.FolderExists(dst) && fso.FolderExists(bak)) fso.MoveFolder(bak, dst); } catch (e2) { ErrLog.note("Terminal.go:20753", e2); } }
                                throw e1;
                            }
                            if (exists) { try { fso.DeleteFolder(bak, true); } catch (e3) { ErrLog.note("Terminal.go:20756", e3); } }
                        }
                        this.log("[OK] Moved " + src + " -> " + dst);
                    } else {
                        if (srcFile) fso.CopyFile(src, dst, true); else fso.CopyFolder(src, dst, true);
                        this.log("[OK] Copied " + src + " -> " + dst);
                    }
                } catch (e) { ErrLog.note("Terminal.go:20763", e); this.log("[!] " + e.message); }
            };
            if (!exists) go(); else this.ask(skip, "Overwrite " + dst + "?", go);
        } catch (e) { ErrLog.note("Terminal.fsCp:20766", e); this.log("[!] " + e.message); }
    }
    fsAllow(path, need, who) {
        let r = Perm.check(path, need);
        if (r.ok) return true;
        this.err("[!] " + who + ": permission denied (" + r.why + "): " + path);
        if (r.hint) this.err("    To allow it, type:  " + r.hint);
        else if (r.why === "protected location") this.err("    This is a system, credentials, or foobar2000 folder. It can never be granted.");
        else if (r.why === "not granted") this.err("    This location can never be granted (system, profile or drive root).");
        else if (r.why === "goes through a junction/symlink") this.err("    Junction/symlink path. Use the real target folder instead.");
        return false;
    }
    askTyped(text, word, onYes) {
        if (this.pending) { this.err("[!] Another question is still waiting. Answer it first."); return; } if (Shell.depth > 0) { this.err("[!] scripts cannot start this, type the command yourself"); return; }
        this.log(text, 'Type "' + word + '" and press Enter to confirm (anything else cancels).');
        this.pending = { kind: "typed", word: word, onYes: onYes };
    }
    cmdSetupStorage(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, sub = (o.rest[0] || "setup").toLowerCase();
        let tag = g => (g.r ? "r" : "-") + (g.w ? "w" : "-") + (g.n ? "n" : "-") + (g.s ? "  (this session only)" : "");
        if (sub === "help" || f.h || f.help) {
            this.log("yemk-setup-storage [setup | status | grant <folder> [--rw] [--net] [--session] | revoke <folder|all> | lock]",
                "  setup    offer READ access to Music / Documents / Downloads / Desktop / Pictures / Videos",
                "  grant    allow a folder (read-only unless --rw; --net also lets serve/ftpd/smb share it)",
                "  revoke   take a grant back (lock = revoke everything)",
                "  Never grantable: drive roots, Windows, Program Files, AppData, profile root, .ssh/.aws, foobar folders.");
            return;
        }
        if (sub === "status" || sub === "list") {
            this.log({ text: "Always allowed (private zone):", color: COL_TERM_GOLD });
            Perm.zone().forEach(z => this.log("  rw" + (z.n ? "n" : "-") + "  " + z.p));
            this.log("", { text: "Granted by you:", color: COL_TERM_GOLD });
            if (!Perm.grants.length) this.log("  (nothing)");
            Perm.grants.forEach(g => this.log("  " + tag(g) + "  " + g.path));
            this.log("", "r = read   w = change / delete   n = share over the network (serve, ftpd, smb)");
            return;
        }
        if (sub === "revoke" || sub === "lock") {
            let what = o.rest.slice(1).join(" ").trim();
            if (sub === "lock" || what.toLowerCase() === "all") {
                let n = Perm.grants.length; Perm.grants = []; Perm.save();
                this.log("[OK] Revoked " + n + " grant(s). Only the private zone is left.");
                return;
            }
            if (!what) { this.err("Usage: yemk-setup-storage revoke <folder|all>"); return; }
            let p = Perm.clean(this.fsResolve(what));
            this.log(Perm.revoke(p) ? "[OK] Revoked " + p : "[*] No grant on: " + p);
            return;
        }
        // everything below WIDENS access. you're only human after all; only a human typing at the prompt may do it heh. unless you're witty. alieeen gambitttttttttttt my gambit my legacy my precious is this not what you came for are you not entertained alien gambittttt
        if (Shell.depth > 0 || Shell.stdin !== null || !Shell.direct) {
            this.err("[!] yemk-setup-storage: permissions can only be granted by typing the command yourself (not from scripts, pipes, $(...) or redirects).");
            return;
        }
        if (sub === "grant") {
            let what = o.rest.slice(1).join(" ").trim();
            if (!what) { this.err("Usage: yemk-setup-storage grant <folder> [--rw] [--net] [--session]"); return; }
            let p = Perm.clean(this.fsResolve(what)), fso = art1Fso();
            try { if (!p || !fso.FolderExists(p)) { this.err("[!] Not a folder: " + what); return; } } catch (e) { ErrLog.note("Terminal.cmdSetupStorage:20824", e); return; }
            try { let cur = p, bad = false; for (let g = 0; g < 40 && cur; g++) { if (fso.FolderExists(cur) && (fso.GetFolder(cur).Attributes & 1024)) { bad = true; break; } let par = fso.GetParentFolderName(cur); if (!par || par === cur) break; cur = par; } if (bad) { this.err("[!] That folder, or one above it, is a junction/symlink. Grant the real folder instead."); return; } } catch (e) { ErrLog.note("Terminal.cmdSetupStorage:20825", e); }
            if (!Perm.grantable(p)) {
                this.err("[!] " + p + " can never be granted (system/profile/credentials location, a drive root, or it contains one).",
                         "    Grant a sub-folder instead, e.g. C:\\Users\\username\\Music");
                return;
            }
            if (f.net && Perm.inside(p, F2kEnv.defaults().HOME)) {
                this.err("[!] --net is disabled inside $HOME (" + F2kEnv.defaults().HOME + ").");
                this.err("    That folder already has read/write access; serve / ftpd / smb refuse to publish it.");
                return;
            }
            let w = !!f.rw, n = !!f.net, s = !!f.session;
            this.askTyped("Grant " + (w ? "READ + WRITE/DELETE" : "READ-only") + (n ? " + NETWORK SHARING" : "") + " on " + p + (s ? " (this session only)" : "") + "?",
                "grant", () => { Perm.add(p, w, n, s); this.log("[OK] Granted on " + p); });
            return;
        }
        if (sub !== "setup") { this.err("Usage: yemk-setup-storage [setup|status|grant|revoke|lock|help]"); return; }
        let fso2 = art1Fso(), up = stripSlash(winEnv("USERPROFILE"));
        if (!up) { this.err("[!] Could not read %USERPROFILE%."); return; }
        let cands = [stripSlash(F2kEnv.get("MUSIC") || "")].concat(["Documents", "Downloads", "Desktop", "Pictures", "Videos"].map(n => up + "\\" + n)).filter(p => {
            try {
                if (!p || !fso2.FolderExists(p) || !Perm.grantable(p) || Perm.grants.some(g => Perm.key(g.path) === Perm.key(p))) return false;
                let cur = p;
                for (let g = 0; g < 40 && cur; g++) { if (fso2.FolderExists(cur) && (fso2.GetFolder(cur).Attributes & 1024)) return false; let par = fso2.GetParentFolderName(cur); if (!par || par === cur) break; cur = par; }
                return true;
            } catch (e) { ErrLog.note("Terminal.cands:20850", e); return false; }
        });
        if (!cands.length) { this.log("[*] Nothing new to offer. See: yemk-setup-storage status   (or grant a folder yourself)"); return; }
        this.log({ text: "yemk-setup-storage: allow the shell to READ these folders?", color: COL_TERM_GOLD });
        cands.forEach(p => this.log("   r--  " + p));
        this.log("   Nothing in them can be changed or shared. More power later: grant <folder> --rw  /  --net");
        this.askTyped("Grant read access to the folders above?", "grant", () => {
            cands.forEach(p => Perm.add(p, false, false, false));
            this.log("[OK] Read access granted to " + cands.length + " folder(s).");
        });
    }
    fsMv(args) { this.fsCp(args, true); }
    globList(list) {
        let out = [], fso = art1Fso(), miss = false;
        const magic = x => /[*?[]/.test(x) || (Shell.shopt.extglob && /[@!+*?]\(/.test(x));
        list.forEach(sp => {
            let p = this.fsResolve(sp);
            let cut = p.search(/[*?[]|[@!+]\(/);
            if (cut < 0 || !magic(p)) { out.push(sp); return; }
            let head = p.slice(0, cut), at = Math.max(head.lastIndexOf("\\"), head.lastIndexOf("/"));
            if (at < 0) { out.push(sp); return; }
            let base = p.slice(0, at), segs = p.slice(at + 1).split(/[\\\/]+/), found = [], seen = 0;
            if (/^[A-Za-z]:$/.test(base) || base === "") base += p.charAt(at);
            const join = (d, n) => /[\\\/]$/.test(d) ? d + n : d + p.charAt(at) + n;
            const list1 = (dir, dirsOnly) => {
                let res = [];
                try {
                    let folder = fso.GetFolder(dir);
                    for (let e2 = new Enumerator(folder.SubFolders); !e2.atEnd(); e2.moveNext()) res.push({ n: e2.item().Name, p: e2.item().Path, d: true });
                    if (!Shell.shopt.globskipdots) res.push({ n: ".", p: join(dir, "."), d: true }, { n: "..", p: join(dir, ".."), d: true });
                    if (!dirsOnly) for (let e = new Enumerator(folder.Files); !e.atEnd(); e.moveNext()) res.push({ n: e.item().Name, p: e.item().Path, d: false });
                } catch (e) { ErrLog.note("Terminal.list1:20881", e); }
                return res;
            };
            const walk = (dir, k, depth) => {
                if (depth > 16 || seen > 5000) return;
                let seg = segs[k], last = k === segs.length - 1;
                if (seg === "**" && Shell.shopt.globstar) {
                    if (!last) walk(dir, k + 1, depth);
                    list1(dir, !last).forEach(it => {
                        if (!Shell.shopt.dotglob && it.n.charAt(0) === ".") return;
                        seen++;
                        if (last) found.push(it.p);
                        if (it.d && it.n !== "." && it.n !== ".." && Perm.check(it.p, "r").ok) walk(it.p, k, depth + 1);
                    });
                    return;
                }
                if (!magic(seg)) {
                    let next = join(dir, seg);
                    if (!last) walk(next, k + 1, depth);
                    else if (fso.FileExists(next) || fso.FolderExists(next)) found.push(next);
                    return;
                }
                let re = Shell.globRe(seg, false, !!Shell.shopt.nocaseglob), wantDot = seg.charAt(0) === "." || Shell.shopt.dotglob;
                list1(dir, !last).forEach(it => {
                    seen++;
                    if (!wantDot && it.n.charAt(0) === ".") return;
                    if (!re.test(it.n)) return;
                    if (last) found.push(it.p);
                    else if (Perm.check(it.p, "r").ok) walk(it.p, k + 1, depth + 1);
                });
            };
            try {
                if (!this.fsAllow(base, "r", "glob")) return;
                walk(base, 0, 0);
            } catch (e) { ErrLog.note("Terminal.globList:20915", e); }
            if (found.length) {
                let gs = String(Shell.val("GLOBSORT", true) || "name").toLowerCase();
                let rev = gs.charAt(0) === "-";
                if (rev || gs.charAt(0) === "+") gs = gs.slice(1);
                if (gs === "none" || gs === "nosort") { /* keep filesystem order smth */ }
                else if (gs === "size" || gs === "mtime" || gs === "time") {
                    let meta = p0 => {
                        try {
                            let it = fso.FolderExists(p0) ? fso.GetFolder(p0) : fso.GetFile(p0);
                            return gs === "size" ? (fso.FolderExists(p0) ? 0 : it.Size) : new Date(it.DateLastModified).getTime();
                        } catch (e) { ErrLog.note("Terminal.meta:20926", e); return 0; }
                    };
                    let m = new Map();
                    found.forEach(p0 => m.set(p0, meta(p0)));
                    found.sort((a, b) => (m.get(a) - m.get(b)) || (a < b ? -1 : 1));
                } else if (gs === "numeric") {
                    found.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
                } else {
                    found.sort();
                }
                if (rev) found.reverse();
                found.forEach(n => out.push(n));
            }
            else { out.push(sp); miss = true; }
        });
        if (miss) out._miss = true;
        return out;
    }
    fsCpMany(o, move) {
        let verb = move ? "mv" : "cp", f = o.flags, fso;
        let rec = !!(f.r || f.R || f.recursive);
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.fsCpMany:20947", e); this.err("[!] File access is unavailable here."); return; }
        let specs = o.rest.slice(0, -1), dst = this.fsResolve(o.rest[o.rest.length - 1]);
        if (!this.fsAllow(dst, "w", verb)) return;
        try { if (!fso.FolderExists(dst)) { this.err("[!] " + verb + ": with many sources or a wildcard, the last path must be an existing folder: " + dst); return; } } catch (e) { ErrLog.note("Terminal.fsCpMany:20950", e); return; }
        let srcs = [];
        specs.forEach(sp => {
            let p = this.fsResolve(sp), nm = "";
            try { nm = fso.GetFileName(p); } catch (e) { ErrLog.note("Terminal.fsCpMany:20954", e); }
            if (/[*?]/.test(nm)) {
                try {
                    let parent = fso.GetParentFolderName(p);
                    if (!fso.FolderExists(parent)) { this.err("[!] " + verb + ": no such folder: " + parent); return; }
                    let re = new RegExp("^" + nm.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".") + "$", "i");
                    let fd = fso.GetFolder(parent);
                    for (let e = new Enumerator(fd.Files); !e.atEnd(); e.moveNext()) if (re.test(e.item().Name)) srcs.push(e.item().Path);
                    if (rec) for (let e2 = new Enumerator(fd.SubFolders); !e2.atEnd(); e2.moveNext()) if (re.test(e2.item().Name)) srcs.push(e2.item().Path);
                } catch (e) { ErrLog.note("Terminal.fsCpMany:20963", e); }
            } else srcs.push(p);
        });
        if (!srcs.length) { this.err("[!] " + verb + ": nothing matched."); return; }
        let ok = 0, skipped = 0;
        srcs.forEach(s => {
            if (!this.fsAllow(s, move ? "w" : "r", verb)) return;
            try {
                let isDir = fso.FolderExists(s), isFile = fso.FileExists(s);
                if (!isDir && !isFile) { this.err("[!] Not found: " + s); return; }
                if (isDir && !rec && !move) { this.err("[!] " + s + " is a folder (use -r)."); return; }
                if (isDir && Perm.treeHasReparse(s)) { this.err("[!] " + s + " contains a junction/symlink. Refusing."); return; }
                if (move && isDir) { let why = this.fsProtected(s); if (why) { this.err("[!] Refusing to move " + s + " (it is or contains " + why + ")."); return; } }
                let target = stripSlash(dst) + "\\" + fso.GetFileName(s);
                if (target.toLowerCase() === s.toLowerCase()) return;
                if (isDir && (target.toLowerCase() + "\\").indexOf(s.toLowerCase() + "\\") === 0) { this.err("[!] Cannot put a folder inside itself: " + s); return; }
                if (fso.FileExists(target) || fso.FolderExists(target)) { skipped++; if (skipped <= 3) this.log("[~] already there, skipped: " + target); return; }
                if (move) {
                    if (isFile) fso.MoveFile(s, target);
                    else { try { fso.MoveFolder(s, target); } catch (e1) { ErrLog.note("Terminal.fsCpMany:20982", e1); fso.CopyFolder(s, target, false); fso.DeleteFolder(s, true); } }
                } else {
                    if (isFile) fso.CopyFile(s, target, false); else fso.CopyFolder(s, target, false);
                }
                ok++;
            } catch (e) { ErrLog.note("Terminal.fsCpMany:20987", e); this.err("[!] " + s + ": " + e.message); }
        });
        this.log("[OK] " + (move ? "Moved " : "Copied ") + ok + " item(s) into " + dst + (skipped ? ", " + skipped + " skipped (files with same name already there, never overwritten here)" : "") + ".");
    }
    fsStat(args) {
        let o = unixArgs(args || []);
        if (!o.rest.length) { this.log("Usage: fs stat <path>"); return; }
        let p = this.fsResolve(o.rest.join(" "));
        if (!this.fsAllow(p, "r", "stat")) return;
        try {
            let fso = art1Fso();
            if (fso.FileExists(p)) {
                let f = fso.GetFile(p);
                this.log("File:     " + f.Path, "Size:     " + f.Size + " bytes (" + humanSize(f.Size, true) + ")",
                         "Modified: " + fmtDate(f.DateLastModified), "Created:  " + fmtDate(f.DateCreated), "Attrs:    " + f.Attributes);
            } else if (fso.FolderExists(p)) {
                let d = fso.GetFolder(p), sz = "?";
                try { sz = humanSize(d.Size, true); } catch (e) { ErrLog.note("Terminal.fsStat:21004", e); }
                this.log("Dir:      " + d.Path, "Items:    " + d.Files.Count + " files, " + d.SubFolders.Count + " folders",
                         "Size:     " + sz + " (recursive)", "Modified: " + fmtDate(d.DateLastModified), "Created:  " + fmtDate(d.DateCreated));
            } else this.log("[!] Not found: " + p);
        } catch (e) { ErrLog.note("Terminal.fsStat:21008", e); this.log("[!] " + e.message); }
    }
    utf8Bytes(str) {
        let out = "";
        for (let ch of String(str)) {
            let c = ch.codePointAt(0);
            if (c >= 0xD800 && c <= 0xDFFF) c = 0xFFFD;
            if (c < 0x80) out += String.fromCharCode(c);
            else if (c < 0x800) out += String.fromCharCode(0xC0 | (c >> 6), 0x80 | (c & 63));
            else if (c < 0x10000) out += String.fromCharCode(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
            else out += String.fromCharCode(0xF0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
        }
        return out;
    }
    utf8Text(bytes) {
        let esc = "";
        for (let i = 0; i < bytes.length; i++) esc += "%" + (bytes.charCodeAt(i) < 16 ? "0" : "") + bytes.charCodeAt(i).toString(16);
        try { return decodeURIComponent(esc); } catch (e) { ErrLog.note("Terminal.utf8Text:21025", e); return null; }
    }
    readBytes(spec, who) {
        let p = this.fsResolve(spec);
        if (!this.fsAllow(p, "r", who)) return null;
        try {
            if (!art1Fso().FileExists(p)) { this.err(who + ": " + spec + ": No such file"); return null; }
            if (art1Fso().GetFile(p).Size > 4 * 1024 * 1024) { this.err(who + ": " + spec + ": file is over 4 MB"); return null; }
            let st = new ActiveXObject("ADODB.Stream");
            st.Type = 2; st.Charset = "iso-8859-1"; st.Open(); st.LoadFromFile(p);
            let data = st.ReadText(-1);
            st.Close();
            return data;
        } catch (e) { ErrLog.note("Terminal.readBytes:21038", e); this.err(who + ": cannot read raw bytes: " + e.message); return null; }
    }
    inputBytes(files, who) {
        if (files.length) {
            let all = "";
            for (let f of files) {
                let b = this.readBytes(f, who);
                if (b === null) return null;
                all += b;
            }
            return all;
        }
        if (Shell.stdin === null) return null;
        let lines = Shell.consumeStdin();
        return this.utf8Bytes(lines.join("\n") + (lines.length && !lines.noNl ? "\n" : ""));
    }
    fsHead(args, tail) {
        LogFile.flush();
        let name = tail ? "tail" : "head", count = "10", bytes = false, quiet = false, verbose = false, files = [];
        args = args || [];
        for (let i = 0; i < args.length; i++) {
            let x = args[i], m;
            if (x === "--") { files = files.concat(args.slice(i + 1)); break; }
            if ((m = /^-([nc])(.*)$/.exec(x))) {
                bytes = m[1] === "c";
                count = m[2] !== "" ? m[2] : args[++i];
            } else if (/^-\d+$/.test(x)) { count = x.slice(1); bytes = false; }
            else if (x === "-q") quiet = true;
            else if (x === "-v") verbose = true;
            else if (x.length > 1 && x.charAt(0) === "-") { this.err(name + ": unsupported option " + x); return; }
            else if (x !== "") files.push(x);
        }
        let cm = /^([+-]?)(\d+)$/.exec(String(count));
        if (!cm) { this.err(name + ": invalid count: " + count); return; }
        let sign = cm[1], n = parseInt(cm[2], 10);
        const pick = len => {
            if (tail) return sign === "+" ? [Math.max(0, n - 1), len] : [Math.max(0, len - n), len];
            return sign === "-" ? [0, Math.max(0, len - n)] : [0, Math.min(n, len)];
        };
        const emit = (lines, noNl, raw) => {
            if (!bytes) {
                let r = pick(lines.length), part = lines.slice(r[0], r[1]);
                part.forEach(l => this.out(l));
                if (noNl && part.length && r[1] === lines.length && Shell.cap) Shell.cap.noNl = true;
                return;
            }
            let data = this.utf8Bytes(raw !== undefined ? raw : lines.join("\n") + (lines.length && !noNl ? "\n" : ""));
            let r = pick(data.length), cut = data.slice(r[0], r[1]);
            if (cut === "") return;
            let text = this.utf8Text(cut);
            if (text === null) text = cut;
            let ended = /\n$/.test(text);
            text.replace(/\r?\n$/, "").split(/\r?\n/).forEach(l => this.out(l));
            if (!ended && Shell.cap) Shell.cap.noNl = true;
        };
        if (!files.length && Shell.stdin !== null) { let s = Shell.consumeStdin(); emit(s, !!s.noNl); return; }
        if (!files.length) { this.err("Usage: " + name + " [-n N | -c N] <file>..."); return; }
        let head = verbose || (files.length > 1 && !quiet), fso = art1Fso(), shown = 0;
        files.forEach(p => {
            let target = this.fsResolve(p);
            if (!this.fsAllow(target, "r", name)) return;
            try { if (!fso.FileExists(target)) { this.err(name + ": " + p + ": No such file"); return; } } catch (e) { ErrLog.note("Terminal.fsHead:21099", e); }
            let t = readTextUtf8(target);
            if (t === null) { this.err(name + ": " + p + ": could not read"); return; }
            let lines = t.split(/\r?\n/);
            if (lines.length && lines[lines.length - 1] === "") lines.pop();
            if (head) { if (shown++) this.out(""); this.out("==> " + p + " <=="); }
            emit(lines, t.length > 0 && !/\n$/.test(t), t);
        });
    }

    fsFind(args) {
        args = args || [];
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.fsFind:21112", e); this.err("find: file access is unavailable here"); return; }
        let starts = [], i = 0;
        while (i < args.length && args[i] !== "!" && args[i].charAt(0) !== "-") starts.push(args[i++]);
        if (!starts.length) starts = ["."];
        let tests = [], maxDepth = 32, minDepth = 0, neg = false;
        const glob = (pat, icase) => {
            let src = pat.replace(/[.+^${}()|\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".");
            return new RegExp("^" + src + "$", icase ? "i" : "");
        };
        for (; i < args.length; i++) {
            let x = args[i], test = null;
            if (x === "!" || x === "-not") { neg = !neg; continue; }
            if (x === "-print" || x === "-a" || x === "-and") continue;
            if (x === "-name" || x === "-iname" || x === "-type" || x === "-maxdepth" || x === "-mindepth") {
                let v = args[++i];
                if (v === undefined) { this.err("find: missing argument to " + x); return; }
                if (x === "-maxdepth" || x === "-mindepth") {
                    if (!/^\d+$/.test(v)) { this.err("find: " + x + " needs a number"); return; }
                    if (x === "-maxdepth") maxDepth = +v; else minDepth = +v;
                    continue;
                }
                if (x === "-type") {
                    if (v !== "f" && v !== "d") { this.err("find: -type supports only f and d"); return; }
                    test = it => it.dir === (v === "d");
                } else {
                    let re = glob(v, true);
                    test = it => re.test(it.name);
                }
            } else { this.err("find: unsupported " + x); return; }
            if (neg) { let inner = test; test = it => !inner(it); neg = false; }
            tests.push(test);
        }
        let found = 0, failed = false, cap = Shell.direct ? 300 : 20000;
        const visit = (it, depth) => {
            if (found >= cap) return;
            if (depth >= minDepth && tests.every(t => t(it))) { this.out(it.label); found++; }
            if (!it.dir || depth >= maxDepth || it.link) return;
            try {
                let folder = fso.GetFolder(it.path), base = it.label.replace(/[\\\/]$/, "") + "/";
                const kids = (list, dir) => {
                    for (let e = new Enumerator(list); !e.atEnd(); e.moveNext()) {
                        let k = e.item();
                        visit({ path: k.Path, name: k.Name, label: base + k.Name, dir: dir, link: dir && !!(k.Attributes & 1024) }, depth + 1);
                    }
                };
                kids(folder.Files, false);
                kids(folder.SubFolders, true);
            } catch (e) { ErrLog.note("Terminal.visit:21159", e); }
        };
        starts.forEach(s => {
            let p = this.fsResolve(s);
            if (!this.fsAllow(p, "r", "find")) return;
            let dir = fso.FolderExists(p);
            if (!dir && !fso.FileExists(p)) { failed = true; this.err("find: " + s + ": No such file or directory"); return; }
            visit({ path: p, name: s.replace(/[\\\/]+$/, "").replace(/^.*[\\\/]/, "") || s, label: s, dir: dir, link: false }, 0);
        });
        if (!found && !failed && Shell.direct) this.out("(no matches)");
        else if (found >= cap) this.log("... stopped at " + cap + " matches (narrow the search)");
    }
    fsDu(args) {
        let o = unixArgs(args || []), f = o.flags, human = !!f.h, fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.fsDu:21173", e); this.log("[!] File access is unavailable here."); return; }
        let p = this.fsResolve(o.rest.join(" ") || ".");
        if (!this.fsAllow(p, "r", "du")) return;
        if (!fso.FolderExists(p)) { this.log("[!] No such folder: " + p); return; }
        let size = (fl) => { try { return fl.Size; } catch (e) { ErrLog.note("Terminal.size:21177", e); return -1; } };
        let show = (b, name) => this.log((b < 0 ? "?" : humanSize(b, human)).padStart(9) + "  " + name);
        try {
            let folder = fso.GetFolder(p);
            if (!f.s) for (let e = new Enumerator(folder.SubFolders); !e.atEnd(); e.moveNext()) { let s = e.item(); show(size(s), s.Name + "\\"); }
            show(size(folder), p + "   (total" + (human ? "" : ", KB") + ")");
        } catch (e) { ErrLog.note("Terminal.fsDu:21183", e); this.log("[!] " + e.message); }
    }
    fsBase64(args) {
        let sub = String(args[0] || "").toLowerCase();
        if ((sub === "encode" || sub === "decode") && args.length > 1) {
            let rest = args.slice(1).join(" ");
            try { this.out(sub === "encode" ? b64Encode(rest) : b64Decode(rest)); } catch (e) { ErrLog.note("Terminal.fsBase64:21189", e); this.err("[!] Not valid Base64 text."); }
            return;
        }
        let o = this.shortArgs(args, "base64", "di", "w", { decode: "d", "ignore-garbage": "i", wrap: "w" });
        if (!o) return;
        let data = this.inputBytes(o.rest.filter(x => x !== "-"), "base64");
        if (data === null) { if (!o.rest.length) this.err("Usage: base64 [-d] [-w N] [FILE]  or pipe into it"); return; }
        const abc = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        if (o.f.d) {
            let s = data.replace(/\s+/g, "");
            if (o.f.i) s = s.replace(/[^A-Za-z0-9+\/=]/g, "");
            if (!/^[A-Za-z0-9+\/]*={0,2}$/.test(s) || s.length % 4 === 1) { this.err("base64: invalid input"); return; }
            let raw = "", buf = 0, bits = 0;
            for (let ch of s.replace(/=+$/, "")) {
                buf = ((buf << 6) | abc.indexOf(ch)) & 0xFFFFFF;
                bits += 6;
                if (bits >= 8) { bits -= 8; raw += String.fromCharCode((buf >> bits) & 255); }
            }
            if (raw === "") return;
            let text = this.utf8Text(raw);
            if (text === null) { this.err("base64: result is binary and cannot be written as text here"); return; }
            let ended = /\n$/.test(text);
            text.replace(/\n$/, "").split("\n").forEach(l => this.out(l));
            if (!ended && Shell.cap) Shell.cap.noNl = true;
            return;
        }
        let out = "";
        for (let i = 0; i < data.length; i += 3) {
            let n = Math.min(3, data.length - i);
            let v = (data.charCodeAt(i) << 16) | ((n > 1 ? data.charCodeAt(i + 1) : 0) << 8) | (n > 2 ? data.charCodeAt(i + 2) : 0);
            out += abc[v >> 18] + abc[(v >> 12) & 63] + (n > 1 ? abc[(v >> 6) & 63] : "=") + (n > 2 ? abc[v & 63] : "=");
        }
        let w = o.o.w === undefined ? 76 : parseInt(o.o.w, 10);
        if (!(w >= 0)) { this.err("base64: invalid wrap size"); return; }
        if (!out) return;
        if (w === 0) { this.out(out); if (Shell.cap) Shell.cap.noNl = true; return; }
        for (let i = 0; i < out.length; i += w) this.out(out.slice(i, i + w));
    }
    fsHash(args, algo) {
        if (!args.length) { this.log("Usage: fs " + algo.toLowerCase() + " <file>"); return; }
        let p = this.fsResolve(args.join(" "));
        if (!this.fsAllow(p, "r", algo.toLowerCase())) return;
        try { if (!art1Fso().FileExists(p)) { this.log("[!] Not a file: " + p); return; } } catch (e) { ErrLog.note("Terminal.fsHash:21231", e); }
        if (!cmdSafe(p)) { this.log("[!] Refusing: the path contains characters that are unsafe for cmd.exe (& | < > ^ % \")."); return; }
        let cmd = 'certutil -hashfile "' + p + '" ' + algo;
        let show = (t) => {
            let lines = (t || "").split(/\r?\n/).map(l => l.trim()).filter(l => l);
            let h = lines.length >= 2 ? lines[1].replace(/\s+/g, "") : "";
            if (/^[0-9a-f]{16,}$/i.test(h)) this.out(h + "  " + p); else this.err("[!] Hash failed. " + (t || "").trim());
        };
        if (Shell.direct && Shell.depth === 0) runCmdCaptureAsync(cmd, (t) => { show(t); Paint.all(); });
        else show(this.runCmdCapture(cmd));
    }
    handleFsCommand(parts) {
        let sub = (parts[1] || "").toLowerCase(), rest = parts.slice(2);
        let alias = { dir: "ls", type: "cat", copy: "cp", move: "mv", del: "rm", md: "mkdir", rd: "rmdir", sha256sum: "sha256", sha1sum: "sha1", md5sum: "md5" };
        if (hasOwn(alias, sub)) sub = alias[sub];
        if (sub === "cd") {
            if (!rest.length) { this.log("[cwd] " + this.shellCwd()); return; }
            let p = rest.join(" ").trim(), here = this.shellCwd();
            if (p === "-") {
                if (!AppState.shellPrev) { this.log("[cwd] " + here + "   (no previous folder)"); return; }
                let prev = AppState.shellPrev;
                if (!this.fsAllow(prev, "r", "cd")) return;
                if (this.setShellCwd(prev)) { AppState.shellPrev = here; this.log("[cwd] " + this.shellCwd()); }
                else this.log("[!] No such folder: " + prev);
                return;
            }
            if (!this.fsAllow(this.fsResolve(p), "r", "cd")) return;
            if (this.setShellCwd(p)) { AppState.shellPrev = here; this.log("[cwd] " + this.shellCwd()); }
            else this.log("[!] No such folder: " + p);
            return;
        }
        if (sub === "pwd")    { this.log(this.shellCwd()); return; }
        if (sub === "ls")     { this.fsLs(rest); return; }
        if (sub === "cat")    { this.fsCat(rest); return; }
        if (sub === "mkdir")  { this.fsMkdir(rest); return; }
        if (sub === "rmdir")  { this.fsRmdir(rest); return; }
        if (sub === "rm")     { this.fsRm(rest); return; }
        if (sub === "cp")     { this.fsCp(rest, false); return; }
        if (sub === "mv")     { this.fsMv(rest); return; }
        if (sub === "touch")  { this.fsTouch(rest); return; }
        if (sub === "stat")   { this.fsStat(rest); return; }
        if (sub === "head")   { this.fsHead(rest, false); return; }
        if (sub === "tail")   { this.fsHead(rest, true); return; }
        if (sub === "find")   { this.fsFind(rest); return; }
        if (sub === "du")     { this.fsDu(rest); return; }
        if (sub === "base64") { this.fsBase64(rest); return; }
        if (sub === "md5")    { this.fsHash(rest, "MD5"); return; }
        if (sub === "sha1")   { this.fsHash(rest, "SHA1"); return; }
        if (sub === "sha256") { this.fsHash(rest, "SHA256"); return; }
        this.log("Usage: fs <cd|pwd|ls|cat|mkdir|rmdir|rm|cp|mv|touch|stat|head|tail|find|du|base64|md5|sha1|sha256> [args]",
                 "       (also usable without 'fs': cat mkdir rmdir rm cp mv touch stat head tail find du)");
    }

    cmdIfconfig(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags;
        if (f.h || f.help) { this.printHelp("ifconfig"); return; }
        if (!(Shell.direct && Shell.depth === 0)) {
			this.err("[!] ifconfig: reads adapters in the background, so it can't be piped, redirected or used in scripts. Run it on its own."); return;
		}
        this.log("[*] reading network adapters...");
        Ifc.fetch((err, raw) => {
            this._userScrolled = false;
            if (err) {
                this.log("[!] ifconfig: " + err, "[~] falling back to ipconfig:");
                runCmdCaptureAsync("ipconfig /all", (r) => { r.split(/\r?\n/).slice(0, 80).forEach(l => this.log(l)); Paint.all(); });
            } else this.showIfconfig(o, [IFC_LO].concat(ifcNames(raw)));
            Paint.all();
        });
    }
    showIfconfig(o, all) {
        let f = o.flags, want = o.rest[0], act = (o.rest[1] || "").toLowerCase(), skip = !!(f.y || f.yes);
        let shown = f.a ? all : all.filter(a => a.up);
        if (want) {
            let w = want.toLowerCase(), a = all.filter(x => x.id === w || String(x.name).toLowerCase() === w)[0];
            if (!a) { this.log(want + ": error fetching interface information: Device not found"); return; }
            if (act === "up" || act === "down") {
                if (a.loop || !cmdSafe(a.name)) { this.log("[!] ifconfig: cannot change " + a.id + "."); return; }
                this.ask(skip, (act === "up" ? "Enable " : "Disable ") + a.id + " (" + a.name + ")?", () => {
                    runCmdCaptureAsync('netsh interface set interface name="' + a.name + '" admin=' + (act === "up" ? "enabled" : "disabled"), (t) => { this.log(t.trim() || "[OK] " + a.id + " is " + act + "."); if (/elevat|administrator/i.test(t)) this.log("[!] Needs administrator rights: start foobar2000 as Administrator. (Oftentimes you will not want this privilege level...)"); Paint.all(); }); return;
                });
                return;
            }
            if (act === "mtu") {
                let n = parseInt(o.rest[2], 10);
                if (a.loop || isNaN(n) || n < 576 || n > 9000 || !cmdSafe(a.name)) { this.log("Usage: ifconfig <iface> mtu <576-9000>"); return; }
                this.ask(skip, "Set the MTU of " + a.id + " to " + n + "?", () => {
                    runCmdCaptureAsync('netsh interface ipv4 set subinterface "' + a.name + '" mtu=' + n + " store=persistent", (t) => { this.log(t.trim() || "[OK] MTU set."); if (/elevat|administrator/i.test(t)) this.log("[!] Needs administrator rights."); Paint.all(); }); return;
                });
                return;
            }
            if (act) { this.log("[!] ifconfig: '" + act + "' is not supported here (up, down, mtu only). Addresses: use netsh."); return; }
            shown = [a];
        }
        if (f.s) { ifcShort(shown).forEach(l => this.log(l)); return; }
        shown.forEach(a => ifcBlock(a, !!f.v).forEach(l => this.log(l)));
    }

    cmdServe(parts) { this.startOrStop("serve", parts); }
    cmdFtpd(parts) { this.startOrStop("ftpd", parts); }

    serverPidFile(kind) { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\" + kind + ".pid"; }
    serverRunningAsync(kind, callback) {
        let pf = this.serverPidFile(kind);
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.serverRunningAsync:21335", e); callback(0); return; }
        if (!fso.FileExists(pf)) { callback(0); return; }
        let pid = 0;
        try { pid = parseInt(art1ReadText(pf), 10); } catch (e) { ErrLog.note("Terminal.serverRunningAsync:21338", e); }
        if (!pid) { callback(0); return; }
        runCmdCaptureAsync('tasklist /FI "PID eq ' + pid + '" /FI "IMAGENAME eq powershell.exe" /NH', (t) => {
            try {
                if (new RegExp("\\b" + pid + "\\b").test(t)) { callback(pid); return; }
                try { fso.DeleteFile(pf, true); } catch (e) { ErrLog.note("Terminal.serverRunningAsync:21343", e); }
            } catch (e) { ErrLog.note("Terminal.serverRunningAsync:21344", e); }
            callback(0);
        });
    }
    portBusyAsync(port, callback) {
        runCmdCaptureAsync("netstat -ano -p tcp", (t) => {
            callback(new RegExp(":" + port + "\\s+\\S+\\s+LISTENING", "i").test(t));
        });
    }
    serverAuth(o, net, bytes) {
        let none = !!(o.flags["no-pass"] || o.flags["nopass"] || o.flags["no-auth"] || o.flags["noauth"]);
        let user = o.opts.user !== undefined ? String(o.opts.user) : "user";
        if (!/^[A-Za-z0-9_.\-]{1,32}$/.test(user)) return { err: "--user must be 1-32 letters, digits, '.', '_' or '-'." };
        if (none) return { none: true, user: user, pass: "", generated: false };
        let given = o.opts.pass !== undefined ? o.opts.pass : o.opts.password;
		if (net && !Root.on && given !== undefined && String(given).length < 8) return { err: "--pass must be at least 8 characters when sharing beyond this computer." };
		return { none: false, user: user, pass: given !== undefined ? String(given) : (net ? randPass(16, bytes) : randPin(bytes)), generated: given === undefined };
    }
    startOrStop(kind, parts) {
        let isFtp = kind === "ftpd", label = isFtp ? "FTP" : "HTTP", sub = (parts[1] || "").toLowerCase();
        if (sub === "stop") { this.killServer(kind); return; }
        if (sub === "status") { this.serverStatus(kind); return; }
        if (sub === "logs" || sub === "log") { this.serverLogs(kind); return; }
        if (sub === "stopall") { this.killAllServers(); return; }
        if (sub === "help" || sub === "-h" || sub === "--help") { this.printHelp(kind); return; }
        let args = parts.slice(1).filter((t, i) => !(i === 0 && t.toLowerCase() === "start"));
        let o = unixArgs(args, ["port", "root", "user", "pass", "password", "bind", "pasv-ports", "pasv-ip", "allow"]);
        if (o.flags.h || o.flags.help) { this.printHelp(kind); return; }
        let sopts = { hidden: !!(o.flags.hidden || o.flags.headless || o.flags.quiet), tls: !!o.flags.tls, tunnel: !!o.flags.tunnel, allow: "" };
        if (o.flags.tls && isFtp) { this.err("[!] ftpd: --tls is not supported (FTP needs encrypted data channels too). Use: serve --tls"); return; }
        if (sopts.tunnel && isFtp) { this.err("[!] ftpd: --tunnel is not supported. Use: serve --tunnel"); return; }

        let bind = "127.0.0.1";
        if (o.flags.lan || o.flags.any || o.opts.bind === "lan" || o.opts.bind === "any" || o.opts.bind === "0.0.0.0") {
            bind = "lan";
        } else if (o.opts.bind !== undefined) {
            let b = String(o.opts.bind).trim();
            if (b === "localhost") bind = "127.0.0.1";
            else if (/^\d+\.\d+\.\d+\.\d+$/.test(b)) bind = b;
            else { this.err("[!] --bind must be 'lan', 'any', '0.0.0.0', 'localhost', or an IPv4 address."); return; }
        }
        let needNet = bind !== "127.0.0.1";
        if (sopts.tunnel && needNet) { this.err("[!] serve: --tunnel needs a loopback bind (127.0.0.1), not --lan / --bind."); return; }
        if (!isFtp) sopts.tls = o.flags["no-tls"] ? false : !!(o.flags.tls || needNet);
        if (o.opts.allow !== undefined) {
            let al = String(o.opts.allow).trim();
            if (!/^[0-9.,]{1,200}$/.test(al)) { this.err("[!] --allow needs IPv4 addresses separated by commas. End one with a dot for a prefix, e.g. 192.168.1."); return; }
            sopts.allow = al;
        }
		
		let pasv = { min: 0, max: 0, ip: "" };
		if (isFtp && o.opts["pasv-ports"]) {
			let m = /^(\d{4,5})-(\d{4,5})$/.exec(o.opts["pasv-ports"]);
			if (!m || +m[1] < 1024 || +m[2] > 65535 || +m[2] < +m[1] || +m[2] - +m[1] > 100) {
				this.err("[!] --pasv-ports=MIN-MAX needs 1024-65535, max 100 ports wide (e.g. 50000-50010)."); return;
			}
			pasv.min = +m[1]; pasv.max = +m[2];
		}
		if (isFtp && o.opts["pasv-ip"]) {
			if (!/^\d+\.\d+\.\d+\.\d+$/.test(o.opts["pasv-ip"])) { this.err("[!] --pasv-ip must be an IPv4 address (your PUBLIC ip)."); return; }
			pasv.ip = o.opts["pasv-ip"];
		}

        let port = parseInt(o.opts.port || (isFtp ? (Root.on ? "21" : "2121") : (Root.on ? "80" : "8080")), 10);
        if (isNaN(port) || port < (Root.on ? 1 : 1024) || port > 65535) { this.log("[!] --port must be 1024-65535."); return; }
        let fso; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.startOrStop:21409", e); this.log("[!] File access is unavailable here."); return; }
        let mDir = stripSlash(F2kEnv.get("MUSIC") || "");
        let defRoot = ShareDir.get() || (mDir && fso.FolderExists(mDir) ? mDir : "") || this.shellCwd();
        let root = this.fsResolve(o.opts.root || o.rest.join(" ") || defRoot);
        if (!fso.FolderExists(root)) { this.log("[!] Folder not found: " + root); return; }

        if (!this.fsAllow(root, needNet ? "n" : "r", kind)) {
            if (needNet) this.err("    LAN sharing needs a NETWORK grant:  yemk-setup-storage grant \"" + root + "\" --net");
            return;
        }
        let proceed = (bytes) => {
            let auth = this.serverAuth(o, needNet, bytes);
            if (auth.err) { this.log("[!] " + auth.err); return; }
            if (needNet && auth.none && !Root.on) {
                this.err("[!] " + label + " on the network requires a password (--no-pass is not allowed with --lan / --bind).");
                this.err("    Use --pass=<something-long> so the other device can log in.");
                return;
            }
            let warn = this.fsProtected(root) ? "  (this is a sensitive folder!)" : "";
            let where = bind === "127.0.0.1" ? "127.0.0.1 (this computer only)" : (bind === "lan" ? "0.0.0.0 (your whole network)" : bind);
            let msg = "Start the " + label + " server on " + where + ":" + port + " sharing " + root + warn + (auth.none ? ", WITHOUT a password" : ", user '" + auth.user + "'") + "?";
            if (needNet && !Root.on) {
                this.log("[!] WARNING: this opens a " + label + " server to every device on your network.",
                        "    If you port-forward it on your router, ANYONE on the internet can try to log in.",
                        sopts.tls ? "    - TLS 1.2 is on (self-signed certificate)." : "    - " + label + " is NOT encrypted; password and files travel in plain text. Good luck.",
                        "    - Use a long password, forward only this port" + (isFtp ? " + the passive range" : "") + ", and stop it when done.",
                        "    - For real remote access, a trusted VPN is much safer than forwarding.");
                this.askTyped(msg, "expose", () => this.launchServer(kind, root, port, auth, bind, pasv, sopts));
            } else {
                this.ask(Root.on || !!(o.flags.y || o.flags.yes), msg, () => this.launchServer(kind, root, port, auth, bind, pasv, sopts));
            }
        };
        this.serverRunningAsync(kind, (pid) => {
            if (pid) { this.log("[!] " + label + " server is already running. Stop it first: " + kind + " stop"); return; }
            this.portBusyAsync(port, (busy) => {
                if (busy) { this.log("[!] Port " + port + " is already in use. Pick another: --port=N"); return; }
                if (o.opts.pass === undefined && o.opts.password === undefined && !o.flags["no-pass"] && !o.flags["nopass"] && !o.flags["no-auth"] && !o.flags["noauth"]) csprngBytesAsync(16, proceed);
                else proceed();
            });
        });
    }
    launchServer(kind, root, port, auth, bind, pasv, sopts) { LibPin.verify(["common.ps1", kind === "ftpd" ? "ftpd.ps1" : "serve.ps1"], (why) => { if (why) { this.err("[!] " + why); Paint.all(); return; } this._launchServer(kind, root, port, auth, bind, pasv, sopts); }); } _launchServer(kind, root, port, auth, bind, pasv, sopts) { // just use wrap, i need to write fast before i sleep
		sopts = sopts || {};
        let label = kind === "ftpd" ? "FTP" : "HTTP"; let tls = !!sopts.tls && kind === "serve";
        AppState.launching = AppState.launching || {};
        if (AppState.launching[kind] && Date.now() - AppState.launching[kind] < 50000) { this.log("[!] A " + label + " server is still starting, wait a moment."); return; }
        AppState.launching[kind] = Date.now();
        let fso, sh;
        pasv = pasv || { min: 0, max: 0, ip: "" };
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Terminal._launchServer:21458", e); this.log("[!] No file / shell access."); AppState.launching[kind] = 0; return; }
        try {
            let prefix = stripSlash(F2kEnv.get("PREFIX"));
            fsoMkdirP(fso, prefix + "\\etc"); fsoMkdirP(fso, prefix + "\\var");
            let pf = this.serverPidFile(kind), sf = prefix + "\\lib\\yemk\\" + (kind === "ftpd" ? "ftpd.ps1" : "serve.ps1");
            try { if (fso.FileExists(pf)) fso.DeleteFile(pf, true); } catch (e) { ErrLog.note("Terminal._launchServer:21463", e); }
            if (!fso.FileExists(sf) || !fso.FileExists(prefix + "\\lib\\yemk\\common.ps1")) throw new Error("module files missing in " + prefix + "\\lib\\yemk");
            let rootArg = /\\$/.test(root) ? root + "." : root;
            let dq = s => '"' + s + '"';
            let bindArg = bind === "lan" ? "lan" : bind;
            let hidden = !!sopts.hidden;
            let outLog = this.serverLogPath(kind);
            let redir = "";
            if (hidden) {
                try { fsoMkdirP(fso, stripSlash(F2kEnv.get("PREFIX")) + "\\var\\log"); if (fso.FileExists(outLog)) fso.DeleteFile(outLog, true); } catch (e) { ErrLog.note("Terminal._launchServer:21472", e); }
                redir = " -RedirectStandardOutput " + psq(outLog) + " -RedirectStandardError " + psq(outLog + ".err");
            }
            let extra = "";
            if (kind === "ftpd" && pasv.min > 0) extra += ",'-PasvMin','" + pasv.min + "','-PasvMax','" + pasv.max + "'";
            if (kind === "ftpd" && pasv.ip) extra += ",'-PasvIp'," + psq(dq(pasv.ip));
            if (sopts.allow) extra += ",'-Allow'," + psq(dq(sopts.allow)); if (tls) { TlsCert.begin(); extra += ",'-TlsDir'," + psq(dq(TlsCert.dir())); }
            if (!tls && bind !== "127.0.0.1") extra += ",'-AllowPlain'";
            if (sopts.tunnel && kind === "serve") extra += ",'-Tunnel'"; 
			let deny = Perm.netDenyFor(root).join("|");
            if (deny) extra += ",'-Deny'," + psq(dq(deny));
            let af = prefix + "\\var\\" + kind + ".auth";
            writeTextFile(af, JSON.stringify({ root: Root.on ? "1" : "0", user: auth.user, pass: auth.none ? "" : auth.pass, noauth: auth.none ? "1" : "0" }), true);
            let wrap = "try { $a = Get-Content -LiteralPath " + psq(af) + " -Raw -Encoding UTF8 | ConvertFrom-Json } finally { Remove-Item -LiteralPath " + psq(af) + " -Force -ErrorAction SilentlyContinue };\n" +
                "$env:F2K_ROOT=$a.root; $env:F2K_USER=$a.user; $env:F2K_PASS=$a.pass; $env:F2K_NOAUTH=$a.noauth; " + this.honeypotEnv() + "\n" +
                "$p = Start-Process -FilePath 'powershell.exe' -PassThru -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','" + (hidden ? "Hidden" : "Normal") + "','-File'," +
                psq(dq(sf)) + ",'-Root'," + psq(dq(rootArg)) + ",'-Port','" + port + "','-Bind'," + psq(dq(bindArg)) + extra + ")" + redir + ";\n" +
                "Set-Content -Path " + psq(pf) + " -Value $p.Id";
            let cmdLine = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand " + psEncode(wrap);
			sh.Run('cmd /c start "" /min ' + cmdLine, 0, true);
			} catch (e) { ErrLog.note("Terminal._launchServer:21492", e); AppState.launching[kind] = 0; this.log("[!] Could not start the server: " + e.message); return; } // lol sorru for format, i don't wanna ident atm
			let self = this, deadline = Date.now() + (tls ? 45000 : 20000)
			let finish = (ok, lanIp) => { AppState.launching[kind] = 0;
            if (!ok) {
                self.log("[!] The " + label + " server did not start after " + (tls ? 45 : 20) + "s (port " + port + " is not listening).");
                if (sopts.hidden) {
                    self.log("    See: " + kind + " logs");
                    let ep = self.serverLogPath(kind) + ".err";
                    try {
                        if (art1Fso().FileExists(ep)) {
                            let et = readTextUtf8(ep) || "";
                            et.split(/\r?\n/).filter(Boolean).slice(0, 6).forEach(l => self.out("    " + l));
                        }
                    } catch (e) { ErrLog.note("Terminal.finish:21505", e); }
                } else {
                    self.log("    Check the PowerShell window for errors.");
                }
                return;
            }
            AppState.servers = AppState.servers || {};
            AppState.servers[kind] = { port: port, root: root, auth: auth.none ? "none" : auth.user, pass: auth.none ? "" : auth.pass, bind: bind, tls: tls, tunnel: !!sopts.tunnel };
            try { window.SetProperty("F2k.Servers", serversNoPass(AppState.servers)); } catch (e) { ErrLog.note("Terminal.finish:21513", e); }
            if (sopts.hidden) {
                self.log("[i] Running hidden (no window). Its output is mirrored here. Show it again: " + kind + " logs");
                self.pumpServerLog(kind);
            }

            let host = bind === "lan" ? (lanIp || "127.0.0.1") : bind;
            let conn = bind === "lan" ? "visible on your local network" : (bind === "127.0.0.1" ? "this computer only" : "on " + bind);
            let url = (kind === "ftpd" ? "ftp" : (tls ? "https" : "http")) + "://" + host + ":" + port + "/";
            self.log("[OK] " + label + " server on " + url + "  sharing " + root + (Root.on && kind === "ftpd" ? "  (READ/WRITE as root, " : "  (read-only, ") + conn + ")"); if (tls) TlsCert.announce(self);

            if (auth.none) self.warn("[!] No password: anything on this computer can read that folder.");
            else {
                self.logPrivate("     user: " + auth.user + "    password: " + auth.pass + (auth.generated ? "   (random, new every start, not saved)" : ""));
                if (auth.generated && bind !== "lan") self.log("     A 4-digit PIN is only a light lock. Use --pass=<longer> for anything important.");
            }

            if (bind === "lan") {
                let ports = port + (kind === "ftpd" && pasv.min > 0 ? "," + pasv.min + "-" + pasv.max : "");
                self.log("[i] From another device (phone, laptops, PCs, etc.) or applications (foobar2000 mobile):  " + url);
                self.log("[i] If you can't reach it, Windows Firewall is probably blocking it.");
                self.log("    Allow inbound:  netsh advfirewall firewall add rule name=\"f2k " + label + " " + port + "\" dir=in action=allow program=\"%SystemRoot%\\System32\\WindowsPowerShell\\v1.0\\powershell.exe\" protocol=tcp localport=" + ports + " profile=private");
                self.log("    (run in an Admin cmd once, once per port set)");
                if (kind === "ftpd" && !pasv.min) {
                    self.warn("[~] No --pasv-ports set: FTP data ports are random, so this works on your LAN but CANNOT be port-forwarded.");
                }
                if (kind === "ftpd" && pasv.min > 0 && !pasv.ip) {
                    self.warn("[~] For internet access add --pasv-ip=<your PUBLIC IP>, or FTP clients will be told your LAN address.");
                }
                self.warn("[!] Port-forwarding exposes this to the internet. Traffic is NOT encrypted. A VPN (WireGuard / Tailscale) is safer.");
            }
            self.log("     Stop it: " + kind + " stop");
            if (kind === "serve") self.log("     HTTP is plain text: the login is not encrypted on the wire.");
            if (kind === "ftpd")  self.log("     FTP is plain text: the login is not encrypted on the wire.");
        };
        let poll = () => {
            self.serverRunningAsync(kind, (pid) => {
                if (!pid) {
                    if (Date.now() > deadline) { finish(false); return; }
                    if (typeof setTimeout === "function") setTimeout(poll, 300); else finish(false);
                    return;
                }
                self.portBusyAsync(port, (busy) => {
                    if (busy) {
                        if (bind === "lan") self.lanIPAsync((ip) => finish(true, ip));
                        else finish(true, null);
                        return;
                    }
                    if (Date.now() > deadline) { finish(false); return; }
                    if (typeof setTimeout === "function") setTimeout(poll, 300); else finish(false);
                });
            });
        };
        if (typeof setTimeout === "function") setTimeout(poll, 500); else poll();
    }
    liveServer(kind, cb) {
        let s = AppState.servers && AppState.servers[kind];
        if (!s) { cb(null); return; }
        this.serverRunningAsync(kind, (pid) => {
            if (!pid) {
                delete AppState.servers[kind];
                try { window.SetProperty("F2k.Servers", serversNoPass(AppState.servers)); } catch (e) { ErrLog.note("Terminal.liveServer:21574", e); }
                cb(null);
            } else cb(s);
        });
    }
    serverStatus(kind) {
        let label = kind === "ftpd" ? "FTP" : "HTTP";
        this.serverRunningAsync(kind, (pid) => {
            if (!pid) { this.log("[*] " + label + " server: not running."); return; }
            let s = (AppState.servers || {})[kind];
            let bits = ["pid " + pid];
            if (s) {
                bits.push("port " + s.port);
                bits.push(s.bind === "lan" ? "on the local network" : (s.bind === "127.0.0.1" ? "this computer only" : "on " + s.bind));
                bits.push(s.auth === "none" ? "no password" : "user " + s.auth);
                bits.push("root " + s.root);
            } else {
                bits.push("started in an earlier session");
            }
            this.log("[*] " + label + " server: running (" + bits.join(", ") + ")");
        });
    }
    killServer(kind) {
        let label = kind === "ftpd" ? "FTP" : "HTTP";
        this.serverRunningAsync(kind, (pid) => {
            if (!pid) { this.log("[*] No " + label + " server running."); return; }
            runCmdCaptureAsync("taskkill /F /T /PID " + pid, () => {
                try { art1Fso().DeleteFile(this.serverPidFile(kind), true); } catch (e) { ErrLog.note("Terminal.killServer:21601", e); }
                if (AppState.servers) delete AppState.servers[kind];
                try { window.SetProperty("F2k.Servers", serversNoPass(AppState.servers || {})); } catch (e) { ErrLog.note("Terminal.killServer:21603", e); }
                try { if (AppState.srvPump && AppState.srvPump[kind]) { clearInterval(AppState.srvPump[kind].timer); delete AppState.srvPump[kind]; } } catch (e) { ErrLog.note("Terminal.killServer:21604", e); }
                this.log("[OK] " + label + " server stopped.");
            });
        });
    }

	    serverLogPath(kind) { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\log\\" + kind + ".out.log"; }
    pumpServerLog(kind) {
        if (typeof setInterval !== "function") return;
        AppState.srvPump = AppState.srvPump || {};
        if (AppState.srvPump[kind]) clearInterval(AppState.srvPump[kind].timer);
        let st = { pos: 0, timer: null };
        st.timer = setInterval(() => {
            try {
                if (!AppState.servers || !AppState.servers[kind]) { clearInterval(st.timer); return; }
                let p = this.serverLogPath(kind), fso = art1Fso();
                if (!fso.FileExists(p)) return;
                let t = readTextUtf8(p);
                if (t === null) return;
                if (t.length < st.pos) st.pos = 0;
                if (t.length === st.pos) return;
                let fresh = t.slice(st.pos);
                st.pos = t.length;
                fresh.split(/\r?\n/).forEach(l => {
                    if (!l) return;
                    pushTermLine("[" + kind + "] " + l);
                    LogFile.append("[" + kind + "] " + l);
                });
                this.trimLogs();
                if (AppState.terminalOpen) Paint.all();
            } catch (e) { ErrLog.note("Terminal.pumpServerLog:21634", e); }
        }, 1000);
        AppState.srvPump[kind] = st;
    }
    serverLogs(kind) {
        let p = this.serverLogPath(kind);
        try { if (!art1Fso().FileExists(p)) { this.log("[*] No hidden-server log yet. Start with: " + kind + " --hidden"); return; } } catch (e) { ErrLog.note("Terminal.serverLogs:21640", e); return; }
        let t = readTextUtf8(p) || "";
        let lines = t.split(/\r?\n/).filter(l => l);
        lines.slice(-30).forEach(l => this.out(l));
    }
    killAllServers() {
        ["serve", "ftpd"].forEach(k => this.killServer(k));
        this.honeypotStop(true);
        this.cmdTunnel(["tunnel", "stop"]);
    }

    honeypotOn() { try { return window.GetProperty("Honeypot.On", "0") === "1"; } catch (e) { ErrLog.note("Terminal.honeypotOn:21651", e); return false; } }
    honeypotBanFile() { return stripSlash(F2kEnv.get("PREFIX")) + "\\var\\honeypot-bans.txt"; }
    honeypotEnv() {
        return "$env:F2K_BANFILE=" + psq(this.honeypotBanFile()) + "; " + (this.honeypotOn() ? "$env:F2K_HONEYPOT='1'; " : "");
    }
    cmdLibPin(parts) { let sub = String(parts[1] || "status").toLowerCase(); let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct; if (sub === "pin") { if (!byHand) { this.err("[!] libpin pin: can only be typed by hand."); return; } LibPin.hashAll((h) => { let have = LIB_YEMK_FILES.filter(n => h[n]), miss = LIB_YEMK_FILES.filter(n => !h[n]); if (!have.length) { this.err("[!] libpin: none of the yemk scripts are in " + LibPin.dir()); Paint.all(); return; } let pins = {}; have.forEach(n => pins[n] = h[n]); LibPin.save(pins); ApiPkg.pin((msg, ok) => { if (ok) this.log(msg); else this.err(msg); }); have.forEach(n => this.log("[OK] " + n.padEnd(13) + h[n])); if (miss.length) this.log("[--] not present, not pinned: " + miss.join(", ")); Paint.all(); }); return; } if (sub === "unpin") { if (!byHand) { this.err("[!] libpin unpin: can only be typed by hand."); return; } window.SetProperty("Yemk.LibPin", ""); window.SetProperty("Yemk.ApiPin", ""); this.log("[OK] libpin cleared. serve / ftpd / yemk-api / honeypot will refuse until you pin again."); return; } let pin = LibPin.get(), fso = art1Fso(), dir = LibPin.dir(); this.log("[*] lib\\yemk dir : " + dir); LIB_YEMK_FILES.forEach(n => { let have = false; try { have = fso.FileExists(dir + "\\" + n); } catch (e) { ErrLog.note("Terminal.cmdLibPin:21656", e); } this.log("    " + n.padEnd(13) + (have ? "yes  " : "NO   ") + (pin[n] ? pin[n] : "not pinned (libpin pin)")); }); } cmdHoneypot(parts) { // i'm really sorry, just use wrap i promise
        let sub = (parts[1] || "status").toLowerCase();
        if (sub === "on" || sub === "off") {
            try { window.SetProperty("Honeypot.On", sub === "on" ? "1" : "0"); } catch (e) { ErrLog.note("Terminal.cmdHoneypot:21659", e); }
            this.log("[OK] Honeypot bans " + sub + " for serve and ftpd. Restart them to apply (serve stop / serve).");
            return;
        }
        if (sub === "start") { this.honeypotStart(parts.slice(2).join(" ")); return; }
        if (sub === "stop") { this.honeypotStop(false); return; }
        if (sub === "bans") {
            try {
                let f = this.honeypotBanFile(), fso = art1Fso();
                if (!fso.FileExists(f)) { this.log("[*] No bans."); return; }
                let now = Date.now(), n = 0;
                (readTextUtf8(f) || "").split(/\r?\n/).forEach(l => {
                    let p = l.split("\t"); if (p.length < 2) return;
                    let exp = (parseInt(p[1], 10) - 621355968000000000) / 10000;
                    if (exp > now) { n++; this.out(p[0] + "  until " + new Date(exp).toLocaleString()); }
                });
                if (!n) this.log("[*] No active bans.");
            } catch (e) { ErrLog.note("Terminal.cmdHoneypot:21676", e); this.log("[!] Could not read the ban list."); }
            return;
        }
        if (sub === "clear") {
            try { let f = this.honeypotBanFile(), fso = art1Fso(); if (fso.FileExists(f)) fso.DeleteFile(f, true); } catch (e) { ErrLog.note("Terminal.cmdHoneypot:21680", e); }
            this.log("[OK] Ban list cleared."); return;
        }
        this.serverRunningAsync("honeypot", (pid) => {
            this.log("[*] Honeypot ports: " + (pid ? "running (pid " + pid + ")" : "not running") + "; serve/ftpd decoys: " + (this.honeypotOn() ? "on" : "off") + ". Subcommands: on|off|start|stop|bans|clear");
        });
    }
    honeypotStart(ports) { LibPin.verify(["common.ps1", "honeypot.ps1"], (why) => { if (why) { this.err("[!] " + why); Paint.all(); return; } this._honeypotStart(ports); }); } _honeypotStart(ports) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Terminal._honeypotStart:21689", e); this.log("[!] No file / shell access."); return; }
        if (ports && !/^[0-9,]+$/.test(ports)) { this.log("[!] Ports must be like 2222,2323,5900"); return; }
        this.serverRunningAsync("honeypot", (pid) => {
            if (pid) { this.log("[*] Honeypot already running."); return; }
            try {
                let prefix = stripSlash(F2kEnv.get("PREFIX")), pf = this.serverPidFile("honeypot"), sf = prefix + "\\lib\\yemk\\honeypot.ps1";
                fsoMkdirP(fso, prefix + "\\var");
                if (!fso.FileExists(sf) || !fso.FileExists(prefix + "\\lib\\yemk\\common.ps1")) throw new Error("module files missing in " + prefix + "\\lib\\yemk");
                let dq = s => '"' + s + '"';
                let wrap = this.honeypotEnv() + "\n" +
                    "$p = Start-Process -FilePath 'powershell.exe' -PassThru -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File'," +
                    psq(dq(sf)) + (ports ? ",'-Ports'," + psq(dq(ports)) : "") + ",'-Bind','lan');\n" +
                    "Set-Content -Path " + psq(pf) + " -Value $p.Id";
                sh.Run('cmd /c start "" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand ' + psEncode(wrap), 0, false);
                this.log("[OK] Honeypot started. Any outside host that touches a decoy port is banned for 24h.");
            } catch (e) { ErrLog.note("Terminal._honeypotStart:21704", e); this.log("[!] Could not start the honeypot: " + e.message); }
        });
    }
    honeypotStop(quiet) {
        this.serverRunningAsync("honeypot", (pid) => {
            if (!pid) { if (!quiet) this.log("[*] Honeypot not running."); return; }
            runCmdCaptureAsync("taskkill /F /T /PID " + pid, () => {
                try { art1Fso().DeleteFile(this.serverPidFile("honeypot"), true); } catch (e) { ErrLog.note("Terminal.honeypotStop:21711", e); }
                this.log("[OK] Honeypot stopped.");
            });
        });
    }

    cmdSmb(parts) {
        let o = unixArgs(parts.slice(1), ["user"]), sub = (o.rest[0] || "").toLowerCase(), a = o.rest.slice(1), skip = !!(o.flags.y || o.flags.yes);
        let adminHint = t => { if (/access is denied|system error 5|error 5/i.test(t)) this.log("[!] Needs administrator rights: start foobar2000 as Administrator."); };
        if (!sub || sub === "list") {
			this.log("[!] SMB is for your LAN only. NEVER port-forward 445: it is a top target for ransomware and exploits. Use a VPN for remote access.");
            if (!Shell.direct) { this.err("[!] smb list: run it on its own, not in a pipe or script."); return; }
            runCmdCaptureAsync("net share", (t) => {
                if (!t) { this.log("[!] Could not run 'net share'."); return; }
                t.split(/\r?\n/).forEach(l => { if (l.trim()) this.log(l); });
            });
            return;
        }
        if (sub === "share" || sub === "add") {
            let name = a[0], path = a.slice(1).join(" ");
            if (!name || !path) { this.log("Usage: smb share <name> <folder> [--user=NAME] [-y]   (default grant: Everyone, READ)"); return; }
            if (!/^[A-Za-z0-9_\-]{1,80}$/.test(name)) { this.log("[!] Share names may only use letters, digits, '_' and '-' (a trailing $ would make an admin share)."); return; }
			if (o.opts.user !== undefined && o.flags.everyone) { this.err("[!] smb: use --user=NAME OR --everyone, not both."); return; }
            if (o.opts.user === undefined && !o.flags.everyone) { this.log("[!] smb: name an account with --user=NAME, or add --everyone to allow every account."); return; }
            let abs = this.fsResolve(path), who = o.opts.user !== undefined ? String(o.opts.user) : "Everyone";
            if (!this.fsAllow(abs, "n", "smb")) return;
            let deny = Perm.netDenyFor(abs);
            if (deny.length) {
                this.err("[!] smb: Windows SMB can't hide a subfolder of a share.", "    " + deny.join(", ") + " is inside " + abs + ".");
                this.err("    Use 'serve' or 'ftpd' instead: they hide $HOME and show 404 / no such file to outsiders.", "    Or share a folder inside Music that is not the Music folder itself.");
                return;
            }
            try { if (!art1Fso().FolderExists(abs)) { this.log("[!] Folder not found: " + abs); return; } } catch (e) { ErrLog.note("Terminal.cmdSmb:21743", e); }
            if (!cmdSafe(abs) || !cmdSafe(who) || !/^[\w .\-\\@]{1,64}$/.test(who)) { this.log("[!] Refusing: unsafe characters in the folder or user name."); return; }
            let why = this.fsProtected(abs);
			this.log("[!] SMB is for your LAN only. NEVER port-forward 445. Use a VPN for remote access.");
            this.ask(skip, "Share " + abs + (why ? " (a sensitive folder!)" : "") + " on the NETWORK as \\\\" + (winEnv("COMPUTERNAME") || "this-pc") + "\\" + name + ", read-only for " + who + "?", () => {
                runCmdCaptureAsync('net share ' + name + '="' + abs + '" /grant:"' + who + '",READ', (t) => {
                    this.log(t.trim() || "[OK] Share created.");
                    adminHint(t);
                });
            });
            return;
        }
        if (sub === "unshare" || sub === "remove" || sub === "rm") {
            let name = a[0];
            if (!name) { this.log("Usage: smb unshare <name> [-y]"); return; }
            if (!/^[A-Za-z0-9_\-]{1,80}$/.test(name)) { this.log("[!] Refusing: that is not a share name this tool created (admin shares like C$ are never touched)."); return; }
            this.ask(skip, 'Stop sharing "' + name + '"? (the folder itself is not touched)', () => {
                runCmdCaptureAsync("net share " + name + " /delete", (t) => {
                    this.log(t.trim() || "[OK] Share removed.");
                    adminHint(t);
                });
            });
            return;
        }
        this.log("Usage: smb <list|share <name> <folder> [--user=NAME]|unshare <name>> [-y]");
    }

    cmdConsole(parts) {
        let o = unixArgs(parts.slice(1)), sub = (o.rest[0] || "").toLowerCase(), skip = !!(o.flags.y || o.flags.yes);
        LogFile.flush();
        if (sub === "clear") {
            this.ask(skip, "Delete the saved log file (" + formatBytes(LogFile.size()) + ")?", () => { LogFile.clear(); this.log("[OK] Log file cleared."); });
            return;
        }
        if (sub === "path") { this.log(LogFile.path()); return; }
        if (sub === "status") { this.cmdLogbuf(["logbuf"]); return; }
        if (sub === "save") {
            let fso; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.cmdConsole:21780", e); this.log("[!] File access is unavailable here."); return; }
            let arg = o.rest.slice(1).join(" ").trim();
            let stamp = new Date().toISOString().replace(/[-:]/g, "").replace("T", "-").slice(0, 15);
            let target = arg ? this.fsResolve(arg) : LogFile.dir() + "\\terminal-" + stamp + ".log";
            try { if (fso.FolderExists(target)) target = stripSlash(target) + "\\terminal-" + stamp + ".log"; } catch (e) { ErrLog.note("Terminal.cmdConsole:21784", e); }
            if (!this.fsAllow(target, "w", "console save")) return;
            let text = logLines(AppState.terminalLogs).join("\r\n") + "\r\n";
            (fso.FileExists(target) ? (f) => this.ask(skip, "Overwrite " + target + "?", f) : (f) => f())(() => {
                try {
                    fsoMkdirP(fso, fso.GetParentFolderName(target));
                    writeTextFile(target, text, true);
                    this.log("[OK] Saved " + AppState.terminalLogs.length + " lines -> " + target);
                } catch (e) { ErrLog.note("Terminal.cmdConsole:21792", e); this.log("[!] Save failed: " + e.message); }
            });
            return;
        }
        if (sub && sub !== "open" && sub !== "tail") { this.log("Usage: console [open|clear|save [file]|path|status]   (buffer + file limits: logbuf)"); return; }
        let p = LogFile.path();
        try { if (!art1Fso().FileExists(p)) { this.log("[*] No log file yet" + (LogCfg.fileOn ? "." : " (file logging is off: logbuf file on)")); return; } }
        catch (e) { ErrLog.note("Terminal.cmdConsole:21799", e); this.log("[!] " + e.message); return; }
        try {
            let sh = getShell();
            let script = "Get-Content -LiteralPath " + psq(p) + " -Wait -Tail 60";
            sh.Run("powershell.exe -NoProfile -WindowStyle Normal -EncodedCommand " + psEncode(script), 1, false);
            this.log("[OK] Live log viewer opened (tail -f). Close that window when done.");
        } catch (e) { ErrLog.note("Terminal.cmdConsole:21805", e); this.log("[!] Could not open viewer: " + e.message); }
    }
    cmdConlog(parts) {
        let a = String(parts[1] || "").toLowerCase();
        if (a === "on" || a === "off") {
            ConHook.on = a === "on"; ConHook.save(); applyConHook();
            if (ConHook.on && !ConHook.works()) {
                ConHook.on = false; ConHook.save();
                this.err("[!] conlog: this panel does not allow changing console.log. Nothing was hooked.");
                return;
            }
        } else if (a) { this.err("Usage: conlog [on|off]"); return; }
        this.log("[*] console to terminal: " + (ConHook.on ? "on" : "off"),
                 "    Only messages from THIS script (console.log) show here. foobar2000's own console and other components cannot be read by a script.");
    }
    cmdLogbuf(parts) {
        let sub = (parts[1] || "").toLowerCase(), a2 = parts[2];
        let fmtL = n => n > 0 ? fmtInt(n) + " lines" : "unlimited";
        let fmtF = n => n > 0 ? formatBytes(n) + " (then rotates to console.log.1)" : "unlimited (never rotates)";
        let show = () => {
            this.log("[*] Terminal log settings:",
                "    buffer   " + fmtL(LogCfg.maxLines) + "   (" + AppState.terminalLogs.length + " in memory now)",
                "    file     " + (LogCfg.fileOn ? "on" : "off") + ", limit " + fmtF(LogCfg.fileMax) + ", now " + formatBytes(LogFile.size()),
                "    path     " + LogFile.path());
        };
        if (!sub || sub === "status" || sub === "show") {
            show();
            this.log("Usage: logbuf <N|unlimited>  |  logbuf file <on|off|SIZE|unlimited>  |  logbuf reset", "       SIZE like 512K, 10M, 2G. Saving the buffer: console save [file]");
            return;
        }
        if (sub === "reset") { LogCfg.reset(); this.log("[OK] Log settings back to defaults."); show(); return; }
        if (sub === "file") {
            let v = String(a2 || "").toLowerCase();
            if (v === "on" || v === "off") { LogCfg.fileOn = v === "on"; LogCfg.save(); this.log("[OK] File logging " + v + "."); return; }
            let n = parseLimit(a2);
            if (n === null || (n > 0 && n < 16 * 1024)) { this.log("Usage: logbuf file <on|off|SIZE|unlimited>   (SIZE at least 16K, e.g. 512K, 10M)"); return; }
            LogCfg.fileMax = n; LogCfg.save();
            this.log("[OK] Log file limit: " + (n > 0 ? formatBytes(n) : "unlimited") + ".");
            return;
        }
        let word = /^(unlimited|inf|infinite|none|nolimit|no-limit)$/.test(sub);
        if (!word && !/^\d+$/.test(sub)) { this.log("Usage: logbuf <N|unlimited>   |   logbuf file <on|off|SIZE|unlimited>   |   logbuf reset"); return; }
        let n = word ? 0 : parseInt(sub, 10), note = "";
        if (n > 0 && n < 50) { n = 50; note = " (minimum is 50)"; }
        LogCfg.maxLines = n; LogCfg.save();
        this.log("[OK] Terminal buffer: " + fmtL(n) + note + ".");
        if (n === 0) this.log("[~] Unlimited buffer grows with every line until you run 'clear' or reload.");
    }

    handleRadioCommand(parts) {
        let sub = (parts[1] || "").toLowerCase(), a = parts.slice(2);
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        if (!sub || sub === "list") {
            let cc = RadioNet.country(), found = RadioNet.countries.filter(c => c.cc === cc)[0];
            this.log("[*] Country: " + (found ? found.name + " (" + cc + ")" : (cc || "none set")) +
                     "   stations: " + RadioNet.stations.length + "   saved: " + Radio.all().length);
            this.log("    rbfetch pinned: " + (RadioNet.pin() ? "yes" : "no (radio pin)"));
            let all = RadioNet.all();
            if (!all.length) { this.log("No stations yet. Set a country: radio country PG"); return; }
            all.slice(0, 40).forEach((s, i) => this.out("  " + String(i + 1).padStart(3) + "  " + s.name + (s.codec ? "  [" + s.codec + "]" : "")));
            if (all.length > 40) this.log("  ... " + (all.length - 40) + " more (see the radio panel)");
            return;
        }
        if (sub === "country") {
            let q = a.join(" ").trim();
            if (!q) { this.log("Usage: radio country <name or 2-letter code>   e.g. radio country PG"); return; }
            let hit = RadioNet.findCountry(q);
            if (!hit) { this.err("[!] radio: no country matches '" + q + "'. Try the 2-letter code."); return; }
            this.log("[*] Loading " + hit.name + " ...");
            RadioNet.pickCountry(hit.cc, err => {
                this.log(err ? "[!] radio: " + err : "[OK] " + RadioNet.stations.length + " stations in " + hit.name + ".");
                Paint.all();
            });
            return;
        }
        if (sub === "fetch" || sub === "update") {
            RadioNet.refresh(true, m => this.log(m), err => {
                if (err) this.err("[!] radio: " + err); else this.log("[OK] Updated.");
                Paint.all();
            });
            return;
        }
        if (sub === "pin") {
            if (!byHand) { this.err("[!] radio pin: can only be typed by hand."); return; }
            RadioNet.doPin((err, h) => {
                if (err) this.err("[!] radio pin: " + err); else this.log("[OK] Pinned rbfetch.exe  sha256 " + h);
                Paint.all();
            });
            return;
        }
        if (sub === "play") {
            let q = a.join(" ").trim();
            if (!q) { this.log("Usage: radio play <number | name>   (numbers from: radio list)"); return; }
            let all = RadioNet.all(), ql = q.toLowerCase(), st = null;
            if (/^\d+$/.test(q)) st = all[parseInt(q, 10) - 1] || null;
            else st = all.filter(s => s.name.toLowerCase() === ql)[0] || all.filter(s => s.name.toLowerCase().indexOf(ql) >= 0)[0] || null;
            if (!st) { this.err("[!] radio: no station '" + q + "'. See: radio list"); return; }
            let msg = RadioNet.play(st);
            if (msg) this.err("[!] radio: " + msg); else this.log('[OK] Playing "' + st.name + '".');
            return;
        }
        if (sub === "add") {
            let name = a[0], url = a[1];
            if (!name || !url) { this.log("Usage: radio add <name> <url>"); return; }
            if (!/^(https?|mms|rtsp):\/\//i.test(url)) { this.err("[!] URL must start with http(s)://, mms:// or rtsp://"); return; }
            Radio.add(name, url);
            this.log('[OK] Added "' + name + '".');
            return;
        }
        if (sub === "remove" || sub === "rm") {
            let name = a.join(" "); if (!name) { this.log("Usage: radio remove <name>"); return; }
            if (Radio.remove(name)) this.log('[OK] Removed "' + name + '".');
            else this.err('[!] No saved station named "' + name + '".');
            return;
        }
        this.log("Usage: radio <list | country <name|code> | fetch | play <n|name> | pin | add <name> <url> | remove <name>>");
    }

    cmdRG(parts) {
        let o = unixArgs(parts.slice(1), ["scope"]), f = o.flags;
        if (f.h || f.help) {
            this.log("Usage: rg [OPTIONS]      foobar2000 ReplayGain scanner",
                "  --track          scan per-file track gain (default)",
                "  --album          scan selection as album(s)",
                "  --clean          remove ReplayGain tags from selection",
                "  --scope=<f2k|playlist>   source of the selection (default: playlist)");
            return;
        }
        let kind = f.clean ? "clean" : (f.album ? "album" : "track");
        let scope = String(o.opts.scope || "playlist").toLowerCase();
        if (scope === "library") scope = "f2k";
        let items = scopeItems(scope);
        if (!items || !items.Count) { this.log("[!] No tracks in scope (" + scope + ")."); return; }
        let pc = plman.ActivePlaylist;
        if (scope === "playlist" && pc >= 0) {
            try { plman.ClearPlaylistSelection(pc); let ix = []; for (let n = 0; n < items.Count; n++) ix.push(n); plman.SetPlaylistSelection(pc, ix, true); } catch (e) { ErrLog.note("Terminal.cmdRG:21909", e); }
        }
        let paths = RG_MENU_PATHS[kind] || [];
        let ctxPaths = paths.map(p => p.replace(/^Playback\//i, ""));
        if (kind === "album") ctxPaths.unshift("ReplayGain/Scan selection as albums (by tags)", "ReplayGain/Scan selection as a single album");
        let run = () => {
            let used = "";
            for (let i = 0; i < ctxPaths.length; i++) {
                try { if (fb.RunContextCommandWithMetadb(ctxPaths[i], items)) { used = ctxPaths[i]; break; } } catch (e) { ErrLog.note("Terminal.run:21917", e); }
            }
            if (!used && scope === "playlist") {
                for (let i = 0; i < paths.length; i++) if (runMenuPath(paths[i])) { used = paths[i]; break; }
            }
            if (!used) { this.log("[!] No ReplayGain menu item found. Is the ReplayGain scanner component installed?", "    Try one of: " + ctxPaths.join(" | ")); return; }
            this.log("[OK] " + used + "   (" + items.Count + " track(s))");
        };
        if (kind === "clean") this.ask(!!(f.y || f.yes), "Remove ReplayGain tags from " + items.Count + " track(s)? This edits the files.", run); else run();
    }

    cmdAudio(parts) {
        let sub = (parts[1] || "").toLowerCase(), val = parts[2];
        if (sub === "help" || sub === "-h" || sub === "--help") {
            this.log("audio                  format of the current track",
                "audio prefs            open foobar2000 Preferences",
                "audio depth <16|16-dither|24|32>   copy the value + open Preferences",
                "audio buffer <0-10000>     copy the value (ms) + open Preferences");
            return;
        }
        if (sub === "prefs" || sub === "settings") {
            if (openPreferences()) this.log("[OK] Opened Preferences: Playback > Output.");
            else this.log("[!] Could not open Preferences.");
            return;
        }
        if (sub === "depth" || sub === "bits" || sub === "buffer") {
            let isDepth = sub !== "buffer", sv = String(val || "").trim(), n = parseInt(sv, 10);
            let dither = isDepth && /^16-dither$/i.test(sv);
            let ok = isDepth ? /^(16(?:-dither)?|24|32)$/i.test(sv) : (/^\d+$/.test(sv) && n >= 0 && n <= 10000);
            if (!ok) {
                this.err(isDepth ? "Usage: audio depth <16|16-dither|24|32>   (dither only for 16-bit)" : "Usage: audio buffer <0-10000>   (milliseconds)"); return;
            }
            let label = isDepth ? (dither ? n + "-bit dithered" : n + "-bit") : (n + " ms buffer");
            try {
                let t = JSON.parse(window.GetProperty("Audio.Target", "{}"));
                if (isDepth) { t.depth = n; t.dither = dither; } else { t.buffer = n; }
                window.SetProperty("Audio.Target", JSON.stringify(t));
            } catch (e) { ErrLog.note("Terminal.cmdAudio:21954", e); }
            let copied = clipboardSet(String(n));
            let opened = openPreferences();
            this.log("[*] Spider Monkey Panel cannot write foobar2000's output settings, so you set this one by hand:",
                "    " + (opened ? "Preferences is open." : "Open File > Preferences.") + "  Go to Playback > Output",
                isDepth ? "    and set the output bit depth to " + label + (copied ? "  (value copied to the clipboard)." : ".")
                        : "    and set Buffer length to " + label + (copied ? "  (value copied to the clipboard)." : "."),
                "    Noted target: " + label + " (shown by 'audio').");
            return;
        }
        if (!fb.IsPlaying) { this.log("Nothing is playing."); return; }
        let h = fb.GetNowPlaying(); if (!h) { this.log("Nothing is playing."); return; }
        let tf = (n) => { try { return fb.TitleFormat(n).EvalWithMetadb(h); } catch (e) { ErrLog.note("Terminal.tf:21966", e); return ""; } };
        let rows = [
            ["codec", tf("%codec%")], ["profile", tf("%codec_profile%")], ["encoding", tf("$info(encoding)")],
            ["bitrate", tf("%bitrate%")], ["sample rate", tf("%samplerate%")], ["channels", tf("%channels%")],
            ["bit depth", tf("%__bitspersample%") || tf("%bitspersample%") || "(not reported)"],
            ["duration", tf("%length%")], ["file size", tf("%filesize%")]
        ];
        this.log({ text: "Audio format of the current track", color: COL_TERM_GOLD });
        rows.forEach(r => { if (r[1]) this.log("  " + r[0].padEnd(14) + r[1]); });
        try {
            let t = JSON.parse(window.GetProperty("Audio.Target", "{}"));
            if (t.depth || t.buffer) this.log("", "  noted output target: " + (t.depth ? (t.depth + "-bit" + (t.dither ? " dithered" : "")) : "?") + " / " + (t.buffer ? t.buffer + " ms buffer" : "?"));
        } catch (e) { ErrLog.note("Terminal.cmdAudio:21978", e); }
        this.log("", "[*] Output bit depth and buffer length are foobar2000 settings, not track metadata.",
                 "    Change them with: audio depth <N> | audio buffer <ms>");
    }

    handleArt3Command(parts) {
        let args = parts.slice(1), mode = null, op = null, pos = [], errs = [], clear = false, help = false;
        for (let i = 0; i < args.length; i++) {
            let t = args[i], k = t.toLowerCase();
            if (k === "-m" || k === "--mode") { let v = String(args[++i] || "").toLowerCase(); if (ART3_MODES.indexOf(v) < 0) errs.push("--mode must be one of: " + ART3_MODES.join(", ")); else mode = v; }
            else if (k === "-o" || k === "--opacity") { let n = parseFloat(args[++i]); if (isNaN(n) || n < 0 || n > 1) errs.push("--opacity needs 0.0 - 1.0"); else op = n; }
            else if (k === "-c" || k === "--clear" || k === "clear") clear = true;
            else if (k === "-h" || k === "--help") help = true;
            else if (t.charAt(0) === "-" && t.length > 1 && !/[\\\/.:]/.test(t)) errs.push("Unknown option: " + t);
            else pos.push(t);
        }
        if (help || (!pos.length && !clear && mode === null && op === null && !errs.length)) {
            this.log("f2k-art3 [OPTIONS] <FILE_PATH>      image shown wherever there is no album art",
                "  -m, --mode <fill|fit|stretch|center>   (default fill)",
                "  -o, --opacity <0.0-1.0>                (default 1.0)",
                "  -c, --clear                            back to the music note",
                "  Options without a file edit the current image.",
                "Current: " + (AppState.defaultArtPath || "built-in music note") + "  [" + Art3.mode + ", opacity " + Art3.opacity.toFixed(2) + "]");
            return;
        }
        if (errs.length) { errs.forEach(e => this.log("[!] f2k-art3: " + e)); return; }
		if (clear) {
			const od = AppState.defaultArt;
			AppState.defaultArt = null;
			AppState.defaultArtPath = "";
			window.SetProperty("Art3.Path", "");
			if (od) {
				try { od.Dispose(); } catch (e) { ErrLog.note("Terminal.handleArt3Command:22010", e); }
			}
			this.log("[OK] Placeholder reset to the music note.");
			Paint.all();
			return;
		}
        if (mode !== null) Art3.mode = mode;
        if (op !== null) Art3.opacity = op;
        Art3.save();
        let file = pos.join(" ").trim();
        if (file) {
            file = this.fsResolve(file);
            if (!this.fsAllow(file, "r", "f2k-art3")) return;
            let err = setDefaultArt(file);
            if (err) { this.log("[!] " + err); return; }
            this.log('[OK] Default "no album art" image set: ' + file);
        } else if (!AppState.defaultArt) this.log("[~] Saved, but no image is set yet. Give a file path.");
        else this.log("[OK] Placeholder: " + Art3.mode + ", opacity " + Art3.opacity.toFixed(2));
        Paint.all();
    }
    
    plExport(args, flags) {
        let name = args[0]; if (!name) { this.log('Usage: playlist export <name> [file|folder] [--format=fpl|m3u8|m3u] [--force]'); return; }
        let idx = this.findPlaylistByName(name); if (idx < 0) { this.log('No playlist named "' + name + '".'); return; }
        let real = plman.GetPlaylistName(idx), fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.plExport:22035", e); this.log("[!] File access is unavailable here."); return; }
        let fmt = String(flags.format !== undefined && flags.format !== true ? flags.format : (plIsExt(art1Ext(args[1] || "")) ? art1Ext(args[1]) : "fpl")).toLowerCase();
        if (!plIsExt(fmt)) { this.log("[!] Unknown format \"" + fmt + "\". Use fpl, m3u8 or m3u."); return; }
        let note = "";
        if (fmt === "fpl" && !plCanWriteFpl()) { fmt = "m3u8"; note = "[~] This Spider Monkey Panel build cannot write .fpl, wrote .m3u8 instead (foobar2000 opens it natively)."; }
        let target = plExportTarget(args[1], real, fmt, fso);
        if (!this.fsAllow(target, "w", "playlist export")) return;
        try {
            if (fso.FileExists(target) && !flags.force) { this.log("[!] File exists: " + target, "    Add --force to overwrite it."); return; }
            fsoMkdirP(fso, fso.GetParentFolderName(target));
            let ok = false;
            if (fmt === "fpl") {
                try { plman.SavePlaylist(idx, target); ok = fso.FileExists(target); } catch (e) { ErrLog.note("Terminal.plExport:22047", e); ok = false; }
                if (!ok) {
                    fmt = "m3u8"; target = target.replace(/\.fpl$/i, ".m3u8"); note = "[~] .fpl writing failed on this build, wrote .m3u8 instead.";
                    if (fso.FileExists(target) && !flags.force) { this.log("[!] File exists: " + target, "    Add --force to overwrite it."); return; }
                }
            }
            if (fmt !== "fpl") {
                writeTextFile(target, plBuildM3u(idx), fmt === "m3u8");
                ok = fso.FileExists(target);
            }
            if (!ok) { this.log("[!] Export failed: " + target); return; }
            PlaylistFiles.set(real, target);
            this.log('[OK] Exported "' + real + '" (' + plman.PlaylistItemCount(idx) + " tracks) -> " + target);
            if (note) this.log(note);
        } catch (e) { ErrLog.note("Terminal.plExport:22061", e); this.log("[!] Export failed: " + e.message); }
    }
    plImport(args, flags) {
        let spec = args[0]; if (!spec) { this.log('Usage: playlist import <file> [name] [--append | --replace]', "    bare names are searched in $PATH"); return; }
        let fso; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.plImport:22065", e); this.log("[!] File access is unavailable here."); return; }
        let found = plFindFile(spec, fso);
        if (!found.path) { this.log('[!] Playlist file not found: ' + spec, "    looked in:"); found.tried.slice(0, 6).forEach(t => this.log("      " + t)); return; }
        if (!this.fsAllow(found.path, "r", "playlist import")) return;
		let name = args.slice(1).join(" ").trim() || fso.GetBaseName(found.path);
        let locs; try { locs = plLocations(found.path, fso); } catch (e) { ErrLog.note("Terminal.plImport:22070", e); locs = null; }
        if (!locs) { this.log("[!] Could not read " + found.path); return; }
        if (locs.blocked) this.warn("[!] Skipped " + locs.blocked + " UNC/unsafe path(s) in playlist.");
        if (!locs.length) { this.log("[!] Nothing to import: the file has no safe entries."); return; }
        let idx = this.findPlaylistByName(name);
        if (idx >= 0) {
            let real = plman.GetPlaylistName(idx);
            if (!flags.append && !flags.replace) { this.log('[!] "' + real + '" already exists. Add --append to add to it or --replace to overwrite it.'); return; }
            if (isLockedPlaylist(idx)) { this.log('Error: "' + real + '" is locked and cannot be modified.'); return; }
            if (flags.replace) { if (!PlaylistBackup.gate("before-replace", idx, (m) => this.log(m))) return; plman.ClearPlaylist(idx); }
            name = real;
        } else idx = plman.CreatePlaylist(plman.PlaylistCount, name);
        try { plman.AddLocations(idx, locs, false); } catch (e) { ErrLog.note("Terminal.plImport:22082", e); this.log("[!] Import failed: " + e.message); return; }
        PlaylistFiles.set(name, found.path);
        this.log('[OK] Importing ' + (art1Ext(found.path) === "fpl" ? "" : locs.length + " entries ") + 'from ' + found.path + ' into "' + name + '" (foobar2000 loads them in the background).');
    }
    plReload(args) {
        let nm = args.join(" ").trim(); let idx = nm ? this.findPlaylistByName(nm) : plman.ActivePlaylist;
        if (idx < 0) { this.log(nm ? 'No playlist named "' + nm + '".' : "No active playlist."); return; }
        let real = plman.GetPlaylistName(idx);
        if (isLockedPlaylist(idx)) { this.log('Error: "' + real + '" is locked, reload would replace its tracks.'); return; }
        let file = PlaylistFiles.get(real);
        if (!file) { this.log('"' + real + '" is not linked to a file yet. Use playlist export or import first.'); return; }
        let fso; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.plReload:22093", e); this.log("[!] File access is unavailable here."); return; }
        if (!this.fsAllow(file, "r", "playlist reload")) return;
        if (!fso.FileExists(file)) { this.log("[!] Linked file is missing: " + file); return; }
        let locs; try { locs = plLocations(file, fso); } catch (e) { ErrLog.note("Terminal.plReload:22096", e); locs = null; }
        if (locs && locs.blocked) this.warn("[!] Skipped " + locs.blocked + " UNC / unsafe path(s) in playlist.");
        if (!locs || !locs.length) { this.log("[!] Could not read any safe entries from " + file + " - playlist left untouched."); return; }
        if (!PlaylistBackup.gate("before-reload", idx, (m) => this.log(m))) return;
        plman.ClearPlaylist(idx);
        try { plman.AddLocations(idx, locs, false); } catch (e) { ErrLog.note("Terminal.plReload:22101", e); this.log("[!] Reload failed: " + e.message); return; }
        this.log('[OK] Reloading "' + real + '" from ' + file);
    }
    plBackups(args) {
        let fso; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.plBackups:22105", e); this.log("[!] File access is unavailable here."); return; }
        let typed = args.join(" ").trim(), want = plSafeFileName(typed).toLowerCase(), filter = typed !== "";
        let all = PlaylistRestore.snapshots(fso);
        if (!all.length) { this.log("No playlist backups yet. They are saved before a playlist is deleted, replaced or reloaded, and once a day.", "    Folder: " + PlaylistBackup.root()); return; }
        let rows = 0;
        all.forEach((s, i) => {
            let has = s.files.filter(f => !filter || f.safe.toLowerCase() === want);
            if (!has.length) return;
            rows++;
            let names = has.map(f => f.safe).join(", ");
            if (names.length > 90) names = names.slice(0, 87) + "...";
            this.log(("#" + (i + 1)).padEnd(5) + PlaylistRestore.stampLabel(s.stamp).padEnd(21) + s.reason.padEnd(16) + (has.length + (has.length === 1 ? " playlist" : " playlists")).padEnd(14) + names);
        });
        if (!rows) { this.log('No backup has a playlist named "' + typed + '".'); return; }
        this.log("Restore one with: playlist restore <name> [--from=<#>] [--as=<new name>] [--replace]");
    }
    plRestore(args, flags) {
        let name = args.join(" ").trim();
        if (!name) { this.err("Usage: playlist restore <name> [--from=<#>] [--as=<new name>] [--replace]   (list backups: playlist backups)"); return; }
        let fso; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.plRestore:22124", e); this.err("[!] File access is unavailable here."); return; }
        let all = PlaylistRestore.snapshots(fso), want = plSafeFileName(name).toLowerCase(), hit = null;
        if (flags.from !== undefined && flags.from !== true) {
            let n = parseInt(flags.from, 10);
            if (isNaN(n) || n < 1 || n > all.length) { this.err("[!] --from: no backup #" + flags.from + ". List them: playlist backups"); return; }
            let f = all[n - 1].files.find(x => x.safe.toLowerCase() === want);
            if (!f) { this.err('[!] Backup #' + n + ' has no playlist named "' + name + '".'); return; }
            hit = { snap: all[n - 1], file: f, n: n };
        } else {
            for (let i = 0; i < all.length && !hit; i++) {
                let f = all[i].files.find(x => x.safe.toLowerCase() === want);
                if (f) hit = { snap: all[i], file: f, n: i + 1 };
            }
            if (!hit) { this.err('[!] No backup has a playlist named "' + name + '".', "    List them: playlist backups"); return; }
        }
        let target = (flags.as !== undefined && flags.as !== true ? String(flags.as) : name).trim();
        if (!target) { this.err("[!] --as needs a name."); return; }
        if (isProtectedName(target)) { this.err('[!] "' + target + '" is a reserved name. Use --as=<other name>.'); return; }
        let existing = this.findPlaylistByName(target);
        if (existing >= 0) {
            if (!flags.replace) { this.err('[!] A playlist named "' + plman.GetPlaylistName(existing) + '" already exists. Use --as=<new name> to restore beside it, or --replace to overwrite it.'); return; }
            if (isLockedPlaylist(existing)) { this.err('Error: "' + plman.GetPlaylistName(existing) + '" is locked and cannot be modified.'); return; }
            if (!PlaylistBackup.gate("before-restore", existing, (m) => this.log(m))) return;
        }
        let locs; try { locs = plLocations(hit.file.path, fso); } catch (e) { ErrLog.note("Terminal.plRestore:22148", e); locs = null; }
        if (!locs || !locs.length) { this.err("[!] Could not read the backup file: " + hit.file.path); return; }
        let idx = existing >= 0 ? existing : plman.CreatePlaylist(plman.PlaylistCount, target);
        if (existing >= 0) plman.ClearPlaylist(idx);
        try { plman.AddLocations(idx, locs, false); } catch (e) { ErrLog.note("Terminal.plRestore:22152", e); this.err("[!] Restore failed: " + e.message); return; }
        this.log('[OK] Restored "' + target + '" from backup #' + hit.n + " (" + PlaylistRestore.stampLabel(hit.snap.stamp) + ", " + hit.snap.reason + ").",
                 "     foobar2000 loads the tracks in the background.");
        Paint.all();
    }
    handlePlaylistCommand(parts) {
        let o = unixArgs(parts.slice(1), ["format"]);
        let sub = (o.rest[0] || "").toLowerCase(), a = o.rest.slice(1);
        let flags = Object.assign({}, o.flags, o.opts);
        let skip = !!(o.flags.y || o.flags.yes);
        let find = (name) => {
            let i = this.findPlaylistByName(name);
            if (i < 0) this.err('No playlist named "' + name + '".');
            return i;
        };
        let locked = (i) => {
            if (!isLockedPlaylist(i)) return false;
            this.err('Error: "' + plman.GetPlaylistName(i) + '" is locked and cannot be modified.');
            return true;
        };

        if (!sub || sub === "help" || sub === "-h" || sub === "--help") { this.printHelp("playlist"); return; }

        if (sub === "list" || sub === "ls") {
            let active = plman.ActivePlaylist;
            for (let i = 0; i < plman.PlaylistCount; i++) {
                if (!isHiddenPlaylist(i)) this.out((i === active ? "* " : "  ") + (visiblePlaylists().indexOf(i) + 1) + ". " + plman.GetPlaylistName(i) +
                         "  (" + plman.PlaylistItemCount(i) + ")" + (isLockedPlaylist(i) ? "  [locked]" : ""));
            }
            return;
        }

        if (sub === "create" || sub === "new") {
            let name = a.join(" ").trim();
            if (!name) { this.err("Usage: playlist create <name>"); return; }
            if (this.plNameTaken(name, -1)) { this.err('[!] A playlist named "' + name + '" already exists.'); return; }
            plman.CreatePlaylist(plman.PlaylistCount, name);
            this.log('[OK] Created "' + name + '".');
            Paint.all();
            return;
        }

        if (sub === "rename") {
            let idx, newName;
            if (a.length >= 2 && this.findPlaylistByName(a[0]) >= 0) { idx = find(a[0]); newName = a.slice(1).join(" ").trim(); }
            else if (a.length === 1) { idx = plman.ActivePlaylist; newName = a[0].trim(); }
            else { this.err("Usage: playlist rename [old] <new>"); return; }
            if (idx < 0) { if (a.length < 2) this.err("No active playlist."); return; }
            if (!newName) { this.err("Usage: playlist rename [old] <new>"); return; }
            if (locked(idx)) return;
            let old = plman.GetPlaylistName(idx);
            if (old === newName) { this.log("[*] Name unchanged."); return; }
            if (this.plNameTaken(newName, idx)) { this.err('[!] A playlist named "' + newName + '" already exists.'); return; }
			if (isProtectedPlaylist(idx) && !isProtectedName(newName)) forgetProtectedPlaylist();
            plman.RenamePlaylist(idx, newName);
            PlaylistFiles.rename(old, newName);
            this.log('[OK] Renamed "' + old + '" -> "' + newName + '".');
            Paint.all();
            return;
        }

        if (sub === "delete" || sub === "remove" || sub === "rm") {
            let name = a.join(" ").trim();
            if (!name) { this.err("Usage: playlist delete <name> [-y]"); return; }
            let idx = find(name);
            if (idx < 0 || locked(idx)) return;
            if (visiblePlaylists().length <= 1) { this.err("[!] Cannot delete the last remaining playlist."); return; }
            let real = plman.GetPlaylistName(idx), n = plman.PlaylistItemCount(idx);
            this.ask(skip, 'Delete playlist "' + real + '" (' + n + " tracks)?", () => {
                let i = this.findPlaylistByName(real);
                if (i < 0) return;
				if (!PlaylistBackup.gate("before-delete", i, (m) => this.log(m))) return;
				if (isProtectedPlaylist(i)) forgetProtectedPlaylist();
                plman.RemovePlaylist(i);
                PlaylistFiles.remove(real);
                this.log('[OK] Deleted "' + real + '".' + (PlaylistBackup.enabled() ? ' Bring it back: playlist restore "' + real + '"' : " (backups are off, so it cannot be restored)"));
                Paint.all();
            });
            return;
        }

        if (sub === "add") {
            let q = a[0], plName = a[1];
            if (!q || !plName) { this.err("Usage: playlist add <query> <playlist> [position] [--all]"); return; }
            let idx = find(plName);
            if (idx < 0 || locked(idx)) return;
            let found;
            try { found = queryItemsSmart(fb.GetLibraryItems(), q); }
            catch (e) { ErrLog.note("Terminal.handlePlaylistCommand:22240", e); this.err("[!] Bad query: " + e.message); return; }
            if (!found || found.Count === 0) { this.err('No match in the library for "' + q + '".'); return; }
            let list = fb.CreateHandleList();
            if (flags.all) list.AddRange(found); else list.Add(found[0]);
            let count = plman.PlaylistItemCount(idx), at = count;
            if (a[2] !== undefined) {
                let p = parseInt(a[2], 10);
                if (isNaN(p) || p < 1) { this.err("[!] Position must be a number from 1."); return; }
                at = Math.min(p - 1, count);
            }
            plman.InsertPlaylistItems(idx, at, list);
            this.log("[OK] Added " + list.Count + " track" + (list.Count === 1 ? "" : "s") + ' to "' + plman.GetPlaylistName(idx) +
                     '" at position ' + (at + 1) + ".");
            if (!flags.all && found.Count > 1) this.log("     " + (found.Count - 1) + " more matched; use --all to add every match.");
            Paint.all();
            return;
        }

        if (sub === "pos" || sub === "position") {
            let q = a[0], plName = a[1];
            if (!q || !plName) { this.err("Usage: playlist pos <query> <playlist>"); return; }
            let idx = find(plName);
            if (idx < 0) return;
            let items = plman.GetPlaylistItems(idx), found;
            try { found = queryItemsSmart(items, q); }
            catch (e) { ErrLog.note("Terminal.handlePlaylistCommand:22265", e); this.err("[!] Bad query: " + e.message); return; }
            if (!found || found.Count === 0) { this.err('No match for "' + q + '" in "' + plman.GetPlaylistName(idx) + '".'); return; }
            let shown = Math.min(found.Count, 20);
            for (let i = 0; i < shown; i++) this.out(String(items.Find(found[i]) + 1).padStart(5) + "  " + TF.line.EvalWithMetadb(found[i]));
            if (found.Count > shown) this.log("... " + (found.Count - shown) + " more matches not shown");
            return;
        }

        if (sub === "lock" || sub === "unlock") {
            let name = a.join(" ").trim();
            if (!name) { this.err("Usage: playlist " + sub + " <name>"); return; }
            let idx = find(name);
            if (idx < 0) return;
            let real = plman.GetPlaylistName(idx);
            if (isProtectedPlaylist(idx)) { this.log('"' + real + '" is permanently locked and cannot be changed.'); return; }
            PlaylistLocks.setByName(real, sub === "lock");
            this.log('[OK] ' + (sub === "lock" ? "Locked" : "Unlocked") + ' "' + real + '".');
            Paint.all();
            return;
        }

                if (sub === "backup") {
            let v = String(a[0] || "").toLowerCase();
            if (!v || v === "status") { this.log("Playlist backups: " + (PlaylistBackup.enabled() ? "on" : "off") + " (saved in " + PlaylistBackup.root() + ")"); return; }
            if (v !== "on" && v !== "off") { this.log("Usage: playlist backup [status|on|off]"); return; }
            let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
            if (!byHand) { this.err("[!] playlist backup " + v + ": can only be typed by hand (not from scripts, pipes or $(...))."); return; }
            PlaylistBackup.setEnabled(v === "on");
            this.log("[OK] Playlist backups " + v + ".");
            return;
        }
        
        if (sub === "backups") { this.plBackups(a); return; }
        if (sub === "restore") { this.plRestore(a, flags); return; }
        if (sub === "export") { this.plExport(a, flags); return; }
        if (sub === "import") { this.plImport(a, flags); return; }
        if (sub === "reload") { this.plReload(a); return; }

        this.err("Usage: playlist <list|create|rename|delete|add|pos|lock|unlock|export|import|reload|backups|restore|backup> ...   (help playlist)");
    }
    handleEnvCommand(core, parts) {
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        if (core === "unset") {
            let fnMode = parts[1] === "-f", names = parts.slice(1).filter(x => x !== "-f" && x !== "-v" && x !== "-n");
            if (!names.length) { this.err("Usage: unset [-f|-v] NAME..."); return; }
            names.forEach(n => {
                let am = /^([A-Za-z_]\w*)\[([^\]]+)\]$/.exec(n);
                if (am && !fnMode) {
                    let nm = Shell.deref(am[1]);
                    if (Shell.ro[nm]) { this.err("[!] unset: " + nm + ": cannot unset: readonly variable"); Shell.rc = 1; return; }
                    if (hasOwn(Shell.assoc, nm)) {
                        let key = Shell.expand(am[2], false).replace(/^["']|["']$/g, "");
                        delete Shell.assoc[nm][key];
                    } else if (hasOwn(Shell.arrays, nm)) {
                        let k = parseInt(Shell.arith(am[2]), 10);
                        if (k < 0) k += Shell.arrMaxLen(Shell.arrays[nm]);
                        if (k >= 0) delete Shell.arrays[nm][k];
                    }
                    return;
                }
                if (fnMode) {
                    if (Shell.ro["fn:" + n]) { this.err("[!] unset: " + n + ": cannot unset: readonly function"); Shell.rc = 1; return; }
                    delete Shell.funcs[n]; delete Shell.funcMeta[n]; return;
                }
                if (parts.indexOf("-n") >= 0) { delete Shell.refs[n]; return; }
                n = Shell.deref(n);
                if (Shell.ro[n]) { this.err("[!] unset: " + n + ": cannot unset: readonly variable"); Shell.rc = 1; return; }
				if (Shell.shopt.localvar_unset && Shell.locals && hasOwn(Shell.locals, n)) {
                    (Shell.localUnset = Shell.localUnset || {})[n] = true;
                }
                delete Shell.vars[n]; delete Shell.arrays[n]; delete Shell.assoc[n];
                if (byHand && hasOwn(F2kEnv.user, n)) { F2kEnv.unset(n); this.log("[OK] " + n + " reset to its default."); }
            });
            return;
        }
        if (core === "export") {
            let o = unixArgs(parts.slice(1));
            if (o.flags.p || (!o.rest.length && !o.flags.n)) {
                let allE = {};
                F2kEnv.names().forEach(k => { allE[k] = F2kEnv.get(k); });
                Object.keys(Shell.exports).forEach(k => { if (hasOwn(Shell.vars, k)) allE[k] = Shell.vars[k]; });
                Object.keys(allE).sort().forEach(k => this.out("declare -x " + k + '="' + String(allE[k]).replace(/"/g, '\\"') + '"'));
                return;
            }
            if (o.flags.n) {
                o.rest.forEach(t => {
                    let nm = t.split("=")[0];
                    delete Shell.exports[nm];
                    if (byHand && Shell.inSub === 0 && hasOwn(F2kEnv.user, nm)) F2kEnv.unset(nm);
                });
                return;
            }
            const PERSIST = ["HOME", "MUSIC", "PREFIX", "TMPDIR", "PATH"];
            for (let idx = 0; idx < o.rest.length; idx++) {
                let tok = o.rest[idx], m = /^([A-Za-z_][A-Za-z0-9_]*)=(.*)$/.exec(tok);
                if (m) {
                    let name = m[1], value = m[2];
                    if (Shell.ro[name]) { this.err("[!] export: " + name + ": readonly variable"); continue; }
                    if (byHand && Shell.inSub === 0 && (PERSIST.indexOf(name) >= 0 || o.rest.length === 1)) {
                        if (!F2kEnv.set(name, value)) { this.err('[!] export: ' + name + ' may not contain " % or control characters.'); continue; }
                        delete Shell.vars[name];
                        Shell.exports[name] = true;
                        if (PERSIST.indexOf(name) >= 0) this.log(name + "=" + F2kEnv.get(name));
                    } else {
                        Shell.vars[name] = value;
                        Shell.exports[name] = true;
                    }
                } else if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(tok)) {
                    Shell.exports[tok] = true;
                    if (hasOwn(Shell.vars, tok) && byHand && Shell.inSub === 0) {
                        if (F2kEnv.set(tok, Shell.vars[tok])) delete Shell.vars[tok];
                    } else if (!hasOwn(Shell.vars, tok) && F2kEnv.get(tok) === null) {
                        Shell.vars[tok] = "";
                    }
                } else {
                    this.err("export: `" + tok + "': not a valid identifier");
                }
            }
            return;
        }
        let a = (parts[1] || "").toLowerCase();
        if (a === "--reset") { if (!byHand) { this.err("[!] env --reset: can only be typed by hand."); return; } F2kEnv.reset(); this.log("[OK] Environment reset to defaults."); }
        else if (a === "--init") {
            try {
                let fso = art1Fso(), dirs = F2kEnv.pathDirs().concat([toWinPath("$TMPDIR"), toWinPath("$PREFIX/bin"), toWinPath("$PREFIX/etc")]);
                dirs.forEach(d => { fsoMkdirP(fso, d); this.log("  " + d); });
                this.log("[OK] Folders ready.");
            } catch (e) { ErrLog.note("Terminal.handleEnvCommand:22392", e); this.log("[!] Could not create folders: " + e.message); }
        } else if (a && a.charAt(0) !== "-") this.log(F2kEnv.get(parts[1]) === null ? "(not set)" : F2kEnv.get(parts[1]));
        else F2kEnv.names().forEach(n => this.log(n + "=" + F2kEnv.get(n)));
    }
    handleCacheCommand(parts) {
        let arg = parts.slice(1).join("").toLowerCase();

        if (!arg) {
            this.log("Album art cache: " + formatBytes(AppState.artCacheBytes) + " / " + formatBytes(AppState.artCacheMax) +
                     " (" + AppState.artCache.size + " covers, " + artResLabel() + ").");
            return;
        }
        if (arg === "clear") {
            ArtDisk.clear();
            dropNowArt();
            artCacheFlush();
            AppState.artCacheBytes = 0;
            AppState.artPending.clear();
            artQueueReset();
            AppState.art = null;
            AppState.artPath = "";
            mainApp.right.updateMetadata();
            this.log("Album art cache cleared.");
            Paint.all();
            return;
        }
        let m = /^(\d+(?:\.\d+)?)(m|mb|g|gb)$/.exec(arg);
        if (!m) { this.log("Usage: cache [<N>M|<N>G] | cache clear"); return; }
        let bytes = parseFloat(m[1]) * (m[2].charAt(0) === "g" ? 1024 * MB : MB);
        bytes = clampCacheBytes(bytes);
        AppState.artCacheMax = Math.round(bytes);
        window.SetProperty("Cache.MaxBytes", AppState.artCacheMax);
        let dropped = artCacheTrim();
        this.log("Album art cache limit set to " + formatBytes(AppState.artCacheMax) + "." + (dropped > 0 ? " (evicted " + dropped + ")" : ""));
    }
    handleAlbumResCommand(parts) {
        let arg = (parts[1] || "").toLowerCase();
        let aliases = { a: "auto", s: "small", sm: "small", m: "medium", med: "medium", l: "large", lg: "large",
                        o: "original", orig: "original", full: "original" };
        if (hasOwn(aliases, arg)) arg = aliases[arg];

        if (!arg) {
            this.log("[*] Album art resolution (covers shown while scrolling albums)");
            ART_RES_ORDER.forEach(name => {
                let px = ART_RES[name];
                let cur = name === AppState.artRes;
                this.log((cur ? " -> " : "    ") + name + " ".repeat(10 - name.length) +
                         (px > 0 ? px + " px" : "full size") +
                         (cur ? "   [current]" : ""));
            });
            this.log("Usage: albumres <auto|small|medium|large|original>");
            return;
        }
        if (!hasOwn(ART_RES, arg)) {
            this.log("[!] albumres: unknown size '" + arg + "'");
            this.log("Usage: albumres <auto|small|medium|large|original>");
            return;
        }
        if (arg === AppState.artRes) { this.log("[*] Already using " + artResLabel() + "."); return; }

        this.log("[*] Switching album art to " + arg + " ...");
        artCacheFlush();
        AppState.artRes = arg;
        window.SetProperty("Art.Res", arg);
        AppState.artCache.clear();
        AppState.artCacheBytes = 0;
        artQueueReset();
        this.log("[OK] Resolution is now " + artResLabel() + ". Visible covers rebuild as you scroll.");
        if (arg === "original") {
            this.warn("[!] Full-size bitmaps stay in RAM, so far fewer covers fit in the cache");
            this.warn("[!] and scrolling reads the disk more. Raise the budget with: cache 512M");
        }
        Paint.all();
    }
    printArtHelp(slot) {
        let n = "f2k-art" + slot;
        let lines = [
            n + " [OPTIONS] <FILE_PATH>      show an image / GIF " + (slot === 1 ? "in the bottom-left panel" : "behind the terminal"),
            "  (put the path in quotes if it has spaces)",
            "",
            "OPTIONS:",
            "  -o,   --opacity <0.0-1.0>   IMAGE opacity (default 1.0)",
            "  -m,   --mode <fit|fill|stretch|center|tile>",
            "                              scaling (default fit)",
            "  -fps, --gif-fps <FPS>       force a GIF speed, 1-60 (0 = the GIF's own timing)",
            "  -b,   --blend <normal|multiply|screen|overlay>",
            "                              (multiply/screen/overlay are approximations)",
            "  -i,   --img [on|off]        show / hide the image (no value = toggle)",
            "  -z,   --zoom <0.25-8>       set the zoom (needs a mode other than stretch)",
            "  -d,   --dragimg             drag + zoom the image (off in stretch mode; with no file it toggles)",
            "                              zoom = Ctrl + mouse wheel or the % / - / + buttons",
            "  -v,   --verbose             print details",
            "  -h,   --help                this text",
            "  -c,   --clear               remove the image"
        ];
        if (slot === 1) {
            lines.push("  -s,   --strip [on|off]      show / hide the INFO LRC ART (alias: -t, --toggb)");
        } else {
            lines.push("  -bg,  --bg-opacity <0.0-1.0> RAW terminal opacity, separate from --opacity.");
            lines.push("                              below ~0.98 the player shows through the terminal.");
            lines.push("  In the terminal, drag the image with Ctrl held (a plain drag selects text).");
            lines.push("  Zoom the image with Ctrl + Shift + wheel (Ctrl + wheel zooms the terminal pane under the mouse).");
        }
        lines.push("", "Formats: png, jpg, jpeg, bmp, gif.  Options without a file edit the current image.");
        this.log.apply(this, lines);
    }
    handleArt1Command(parts) { this.handleArtCommand(parts, 1); }
    handleArt2Command(parts) { this.handleArtCommand(parts, 2); }
    handleArtCommand(parts, slot) {
        let name = "f2k-art" + slot;
        let S = slot === 1 ? Art1 : Art2;
        let prop = slot === 1 ? "art1" : "art2";
        let say = (m) => (/^(\[!\]|Usage:)/.test(String(m)) ? this.err(m) : this.log(m));
        let args = [];
        parts.slice(1).forEach(t => {
            if (/^-[A-Za-z]{2,}$/.test(t) && t !== "-fps" && t !== "-bg" && !/[omzb]./.test(t.slice(1))) t.slice(1).split("").forEach(ch => args.push("-" + ch));
            else args.push(t);
        });
        let o = { opacity: null, mode: null, fps: null, blend: null, zoom: null, img: null, strip: null, bgOpacity: null,
                  verbose: false, help: false, clear: false, drag: false };
        let pos = [], errs = [];
        let i = 0;
        let optOnOff = (inline) => {
            let nx = inline !== null ? inline : (i + 1 < args.length ? args[i + 1] : "");
            let v = String(nx).toLowerCase();
            if (v === "on" || v === "off") { if (inline === null) i++; return v; }
            if (inline !== null) errs.push("expected on or off after '='");
            return "toggle";
        };
        while (i < args.length) {
            let tok = args[i], inline = null;
            let m = /^(--?[A-Za-z][A-Za-z-]*)=(.*)$/.exec(tok);
            if (m) { tok = m[1]; inline = m[2]; }
            let key = tok.toLowerCase();
            let takeVal = () => (inline !== null ? inline : (i + 1 < args.length ? args[++i] : null));
            if (key === "-o" || key === "--opacity") {
                let v = takeVal(), n = parseFloat(v);
                if (v === null || isNaN(n) || n < 0 || n > 1) errs.push("--opacity needs a number from 0.0 to 1.0"); else o.opacity = n;
            } else if (key === "-m" || key === "--mode") {
                let v = String(takeVal() || "").toLowerCase();
                if (ART1_MODES.indexOf(v) < 0) errs.push("--mode must be one of: " + ART1_MODES.join(", ")); else o.mode = v;
            } else if (key === "-fps" || key === "--gif-fps") {
                let v = takeVal(), n = parseInt(v, 10);
                if (v === null || isNaN(n) || n < 0 || n > 60) errs.push("--gif-fps needs a whole number from 1 to 60 (or 0 for native)"); else o.fps = n;
            } else if (key === "-b" || key === "--blend") {
                let v = String(takeVal() || "").toLowerCase();
                if (ART1_BLENDS.indexOf(v) < 0) errs.push("--blend must be one of: " + ART1_BLENDS.join(", ")); else o.blend = v;
            } else if (key === "-z" || key === "--zoom") {
                let v = takeVal(), n = parseFloat(v);
                if (v === null || isNaN(n) || n < ART_ZOOM_MIN || n > ART_ZOOM_MAX) errs.push("--zoom needs a number from " + ART_ZOOM_MIN + " to " + ART_ZOOM_MAX); else o.zoom = n;
            } else if (key === "-i" || key === "--img") {
                o.img = optOnOff(inline);
            } else if (key === "-s" || key === "--strip" || key === "-t" || key === "--toggb") {
                if (slot !== 1) errs.push(tok + " only exists on f2k-art1 (the bottom-left panel)");
                else o.strip = optOnOff(inline);
            } else if (key === "-bg" || key === "--bg-opacity") {
                let v = takeVal(), n = parseFloat(v);
                if (slot !== 2) errs.push(tok + " only exists on f2k-art2 (the terminal)");
                else if (v === null || isNaN(n) || n < 0 || n > 1) errs.push("--bg-opacity needs a number from 0.0 to 1.0");
                else o.bgOpacity = n;
            } else if (key === "-v" || key === "--verbose") o.verbose = true;
            else if (key === "-h" || key === "--help") o.help = true;
            else if (key === "-c" || key === "--clear") o.clear = true;
            else if (key === "-d" || key === "--dragimg") o.drag = true;
            else if (tok.charAt(0) === "-" && tok.length > 1 && !/[\\\/.:]/.test(tok)) errs.push("Unknown option: " + tok);
            else pos.push(args[i]);
            i++;
        }
        let info = o.verbose ? say : null;

        if (o.help) { this.printArtHelp(slot); return; }
        if (errs.length) { errs.forEach(e => say("[!] " + name + ": " + e)); say("Try: " + name + " --help"); return; }
        if (o.clear) { say(S.clear() ? "[OK] Image cleared." : "[*] No image was loaded."); return; }

        let touched = false;
        if (o.bgOpacity !== null) {
            AppState.termOpacity = o.bgOpacity;
            window.SetProperty("Term.Opacity", o.bgOpacity);
            say("[OK] Terminal background opacity: " + o.bgOpacity.toFixed(2) + (o.bgOpacity < 0.98 ? " (the player shows through)" : ""));
            touched = true;
        }
        if (o.strip !== null) {
            let L = mainApp.left;
            L.setStrip(o.strip === "toggle" ? !L.stripVisible : o.strip === "on");
            say("[OK] Button strip " + (L.stripVisible ? "shown." : "hidden. Run 'f2k-art1 -s' again to bring it back."));
            touched = true;
        }

        let file = pos.join(" ").trim();
        if (file) {
            let ext = art1Ext(file);
            if (ART1_EXTS.indexOf(ext) < 0) { say("[!] Only images and GIFs are supported (png, jpg, jpeg, bmp, gif)."); return; }
            file = this.fsResolve(file);
            if (!this.fsAllow(file, "r", name)) return;
            let exists = false;
            try { exists = art1Fso().FileExists(file); } catch (e) { ErrLog.note("Terminal.handleArtCommand:22587", e); }
            if (!exists) { say("[!] File not found: " + file); return; }
            if (!S.open(file, o, say, info)) return;
            say("[OK] Loaded " + file.replace(/^.*[\\\/]/, "") + (slot === 1 ? " (ART button shows / hides it)." : " (-i shows / hides it)."));
            if (o.verbose) art1Describe(AppState[prop]).forEach(l => say("    " + l));
            Paint.all();
            return;
        }

        let anyOpt = o.opacity !== null || o.mode !== null || o.fps !== null || o.blend !== null || o.zoom !== null ||
                     o.img !== null || o.drag || o.verbose;
        if (!anyOpt) {
            if (touched) { Paint.all(); return; }
            say("Usage: " + name + " [OPTIONS] <FILE_PATH>   (" + name + " --help for details)");
            return;
        }
        let a = AppState[prop];
        if (!a) { say("[!] No image is loaded. Usage: " + name + " [OPTIONS] <FILE_PATH>"); Paint.all(); return; }
        if (o.opacity !== null) a.opacity = o.opacity;
        if (o.mode !== null) { a.mode = o.mode; a.fx = 0.5; a.fy = 0.5; a.zoom = 1; }
        if (o.zoom !== null) a.zoom = o.zoom;
        if (o.fps !== null) a.fps = o.fps;
        if (o.blend !== null) a.blend = o.blend;
        if (o.drag) a.drag = !a.drag;
        if (o.img !== null) a.on = o.img === "toggle" ? !a.on : o.img === "on";
        S.save();
        S.sync();
        if (o.opacity !== null || o.mode !== null || o.fps !== null || o.blend !== null || o.zoom !== null || o.drag || o.img !== null) say("[OK] Image settings updated.");
        if (a.mode === "stretch" && (o.zoom !== null || o.drag)) say("[~] Zoom and dragging are disabled in stretch mode.");
        if (o.verbose) art1Describe(a).forEach(l => say("    " + l));
        S.repaint();
        Paint.all();
    }
    cmdPlay(parts) {
        let q = parts.slice(1).join(" ").trim();
        if (!q) {
            if (fb.IsPlaying && fb.IsPaused) { fb.PlayOrPause(); this.log("[OK] Resumed."); }
            else if (fb.IsPlaying) this.log("Already playing.");
            else { fb.Play(); this.log("[OK] Play (active playlist)."); }
            return;
        }
        let found;
        try { found = queryItemsSmart(fb.GetLibraryItems(), q); } catch (e) { ErrLog.note("Terminal.cmdPlay:22629", e); this.log("[!] Bad query: " + e.message); return; }
        if (!found || found.Count === 0) { this.log('No match in the library for "' + q + '".'); return; }
        try { found.OrderByFormat(fb.TitleFormat("%album artist%|%date%|%album%|%discnumber%|%tracknumber%"), 1); } catch (e) { ErrLog.note("Terminal.cmdPlay:22631", e); }
        let name = "Terminal Play", idx = findPlaylistIndex(name);
        if (idx < 0) idx = plman.CreatePlaylist(plman.PlaylistCount, name);
        else if (isLockedPlaylist(idx)) { this.err('[!] "' + name + '" is locked. Unlock it first.'); return; }
        plman.ClearPlaylist(idx);
        plman.InsertPlaylistItems(idx, 0, found);
        plman.ExecutePlaylistDefaultAction(idx, 0);
        this.log("[OK] Playing " + TF.line.EvalWithMetadb(found[0]) + (found.Count > 1 ? "  (+" + (found.Count - 1) + " queued in \"" + name + "\")" : ""));
    }
    cmdPause() {
        if (!fb.IsPlaying) this.log("Nothing is playing.");
        else if (fb.IsPaused) this.log("Already paused.");
        else { fb.PlayOrPause(); this.log("[OK] Paused."); }
    }
    cmdVolume2(parts) {
        let a = String(parts[1] === undefined ? "" : parts[1]).toLowerCase();
        let n = parseInt(parts[2], 10);
        let cur = volToPct(fb.Volume);
        let show = () => {
            let v = volToPct(fb.Volume);
            this.log("[OK] Volume " + v + "%" + (v === 0 ? " (muted)" : ""));
        };
        let set = p => {
            p = Math.max(0, Math.min(100, Math.round(p)));
            fb.Volume = pctToVol(p);
            show();
        };
        if (a === "") { this.log("Volume: " + cur + "%" + (cur === 0 ? " (muted)" : "")); return; }
        if (a === "up" || a === "down") {
            let step = isNaN(n) ? 5 : n;
            set(cur + (a === "up" ? step : -step));
            return;
        }
        if (a === "mute") {
            if (cur > 0) { AppState.muteVol = cur; try { window.SetProperty("Mute.Vol", cur); } catch (e) { ErrLog.note("Terminal.cmdVolume2:22665", e); } }
            set(0);
            return;
        }
        if (a === "unmute") {
            set(AppState.muteVol > 0 ? AppState.muteVol : (Number(window.GetProperty("Mute.Vol", 0)) || 30));
            AppState.muteVol = undefined;
            return;
        }
        if (/^[+-]\d+$/.test(a)) { set(cur + parseInt(a, 10)); return; }
        if (/^\d+(\.\d+)?$/.test(a)) { let p = parseFloat(a); if (p > 100) { this.err("Usage: volume <0-100>"); return; } set(p); return; }
        this.err("Usage: volume [0-100 | up [N] | down [N] | +N | -N | mute | unmute]");
    }
    cmdSeek(parts) {
        let a = parts[1] || "";
        let sign = a.charAt(0) === "+" ? 1 : (a.charAt(0) === "-" ? -1 : 0);
        let secs = parseSeconds(sign ? a.slice(1) : a);
        if (secs === null) { this.log("Usage: seek <+s|-s|s>   (also +1:30, -2m)"); return; }
        if (!fb.IsPlaying) { this.log("Nothing is playing."); return; }
        let len = fb.PlaybackLength || 0, target = sign ? (fb.PlaybackTime || 0) + sign * secs : secs;
        if (len <= 0) { this.log("[!] This stream is not seekable."); return; }
        if (target >= len) { fb.Next(); this.log("[OK] Past the end of the track: skipped to the next one."); return; }
        fb.PlaybackTime = Math.max(0, target);
        this.log("[OK] " + formatTime(Math.max(0, target)) + " / " + formatTime(len));
    }
    cmdNowPlaying(parts) {
        if (!fb.IsPlaying) { this.log("Nothing is playing."); return; }
        let h = fb.GetNowPlaying();
        if (!h) { this.log("Nothing is playing."); return; }
        let o = unixArgs(parts.slice(1));
        if (o.flags.l || o.flags.long) this.out(TF.line.EvalWithMetadb(h) + "  [" + formatTime(fb.PlaybackTime) + " / " + formatTime(fb.PlaybackLength) + "]" + (fb.IsPaused ? " (paused)" : ""));
        else this.out(TF.title.EvalWithMetadb(h));
    }
    cmdDb(parts) {
        let o = unixArgs(parts.slice(1), ["n"]);
        if (o.flags.h || o.flags.help) {
            this.log("db [OPTIONS] [QUERY]      foobar2000 library only",
                "  -c        count matching tracks",
                "  -l        list matching tracks (default when a QUERY is given)",
                "  -a        list unique album artists",
                "  -A        list unique albums",
                "  -t        totals: tracks, play time, size",
                "  -n N      limit listed lines (default 20, 0 = no limit)",
                "  QUERY     foobar2000 query syntax, e.g.  db -c \"artist HAS miko\"");
            return;
        }
        let lib = fb.GetLibraryItems();
        if (!lib || lib.Count === 0) { this.log("The library is empty."); return; }
        let q = o.rest.join(" ").trim(), items = lib;
        if (q) { try { items = queryItemsSmart(lib, q); } catch (e) { ErrLog.note("Terminal.cmdDb:22714", e); this.log("[!] Bad query: " + e.message); return; } }
        let limit = o.opts.n !== undefined ? parseInt(o.opts.n, 10) : (Shell.direct ? 20 : 0);
        if (isNaN(limit) || limit < 0) limit = 20;
        let n = items.Count;
        if (o.flags.c) { this.out(String(n)); return; }
        if (o.flags.a || o.flags.A) {
            let seen = {}, list = [];
            for (let i = 0; i < n; i++) {
                let v = o.flags.a ? (TF.albumArtist.EvalWithMetadb(items[i]) || TF.artist.EvalWithMetadb(items[i])) : TF.album.EvalWithMetadb(items[i]);
                if (v && !seen[v]) { seen[v] = true; list.push(v); }
            }
            list.sort((x, y) => x.toLowerCase() < y.toLowerCase() ? -1 : 1);
            (limit ? list.slice(0, limit) : list).forEach(v => this.out(v));
            if (limit && list.length > limit) this.log("... " + (list.length - limit) + " more (use -n 0 for all)");
            return;
        }
        if (o.flags.t || (!q && !o.flags.l)) {
            let secs = 0, bytes = 0;
            for (let i = 0; i < n; i++) { secs += items[i].Length || 0; try { bytes += items[i].FileSize || 0; } catch (e) { ErrLog.note("Terminal.cmdDb:22732", e); } }
            this.log("tracks  " + fmtInt(n), "time    " + Math.floor(secs / 86400) + "d " + Math.floor((secs % 86400) / 3600) + "h " + Math.floor((secs % 3600) / 60) + "m", "size    " + formatBytes(bytes));
            return;
        }
        let shown = limit ? Math.min(n, limit) : n;
        for (let i = 0; i < shown; i++) this.out(TF.line.EvalWithMetadb(items[i]));
        if (shown < n) this.log("... " + (n - shown) + " more (use -n 0 for all)");
        if (n === 0) this.log("No matches.");
    }
    cmdSpectrum(parts) {
        let a = parts.slice(1).join(" ").trim(), sub = String(parts[1] || "").toLowerCase(), F = SpectrumFeeder;
        if (sub === "start") { F.start(m => { if (m) this.err("[!] spectrum: " + m); else this.log("[OK] Spectrum feeder starting."); F.state = m; }); return; }
        if (sub === "stop") { this.log(F.stop() ? "[OK] Stop requested (the feeder exits within a second)." : "[!] spectrum: could not write the stop file."); return; }
        if (sub === "pin") { F.doPin((m, h) => { if (m) this.err("[!] spectrum: " + m); else this.log("[OK] Pinned f2kspectrum.exe  sha256 " + h); }); return; }
		if (sub === "devices") {
			let ex = false; try { ex = art1Fso().FileExists(F.exe()); } catch (e) { ErrLog.note("Terminal.cmdSpectrum:22747", e); }
			if (!ex) { this.err("[!] spectrum: f2kspectrum.exe not found at " + F.exe()); return; }
			if (!F.pin()) { this.err("[!] spectrum: pin the exe first: spectrum pin"); return; }
			if (!pathVarSafe(F.exe()) || !cmdSafe(F.exe())) { this.err("[!] spectrum: unsafe exe path."); return; }
			if (!(Shell.direct && Shell.depth === 0)) { this.err("[!] spectrum devices: run it on its own, not in a pipe or script."); return; }
			F.hash(h => {
				if (h !== F.pin()) { this.err("[!] spectrum: exe changed since you pinned it. If YOU rebuilt it: spectrum pin"); Paint.all(); return; }
				runCmdCaptureAsync('"' + F.exe() + '" --list', t => {
					let l = String(t || "").split(/\r?\n/).filter(Boolean);
					if (!l.length) this.log("[*] No active playback devices found.");
					else { l.forEach(x => this.out(x.replace(/\t/g, "   "))); this.log("Pick one: spectrum device <number|part of name|default>"); }
					this._userScrolled = false; Paint.all();
				}, 15000);
			});
			return;
		}
		if (sub === "device") {
			let v = parts.slice(2).join(" ").trim(), m = F.readCfg();
			if (!v) {
				let cur = "";
				try { let p = F.out() + ".dev"; if (art1Fso().FileExists(p)) cur = String(art1ReadText(p)).trim(); } catch (e) { ErrLog.note("Terminal.cmdSpectrum:22767", e); }
				this.log("[*] device setting: " + (m.device || "default") + "   capturing now: " + (cur || "(not running)"), "Usage: spectrum device <number|part of name|default>   (list them: spectrum devices)");
				return;
			}
			if (!/^[^\x00-\x1f"]{1,100}$/.test(v)) { this.err("[!] spectrum: device must be 1-100 characters, no quotes."); return; }
			try { m.device = v; F.writeCfg(m); } catch (e) { ErrLog.note("Terminal.cmdSpectrum:22772", e); this.err("[!] " + e.message); return; }
			this.log("[OK] device = " + v + "   (a running feeder switches within a couple of seconds)");
			return;
		}
        if (sub === "auto") {
            let v = String(parts[2] || "").toLowerCase();
            if (v !== "on" && v !== "off") { this.log("Usage: spectrum auto <on|off>   (start the feeder when the spectrum is shown; needs: spectrum pin)"); return; }
            window.SetProperty("Spectrum.Auto", v === "on"); F.startTried = false; this.log("[OK] Spectrum auto-start " + v + "."); return;
        }
        if (sub === "cfg") {
            if (!parts[2]) {
                let m = F.readCfg();
                this.log("[*] " + F.cfgPath() + "  (the running feeder picks changes up within half a second)");
                Object.keys(SPECTRUM_CFG_KEYS).forEach(k => this.log("    " + k.padEnd(8) + String(hasOwn(m, k) ? m[k] : SPECTRUM_CFG_KEYS[k][2]).padEnd(8) + "[" + SPECTRUM_CFG_KEYS[k][0] + " .. " + SPECTRUM_CFG_KEYS[k][1] + "]" + (hasOwn(m, k) ? "" : "  (default)")));
                return;
            }
            let e = F.setCfg(parts[2], parts[3]);
            if (e) this.err("[!] spectrum cfg: " + e); else this.log("[OK] " + String(parts[2]).toLowerCase() + " = " + parts[3]);
            return;
        }
        if (sub === "status") {
            let ex = false; try { ex = art1Fso().FileExists(F.exe()); } catch (e) { ErrLog.note("Terminal.cmdSpectrum:22793", e); }
            let ag = F.age(), vals = mainApp.spectrumPanel._bridgeVals;
            this.log("[*] f2kspectrum.exe  " + (ex ? "found" : "MISSING") + "  " + F.exe(),
                "    pinned     " + (F.pin() ? "yes (" + F.pin().slice(0, 12) + "...)" : "no  (type: spectrum pin)"),
                "    running    " + (ag < 3000 ? "yes, last frame " + ag + " ms ago" : "no"),
                "    auto-start " + (F.auto() ? "on" : "off") + "     bands in file " + (vals ? vals.length : "-"));
            return;
        }
        if (a.toLowerCase() === "reset") { window.SetProperty("Spectrum.Path", ""); this.log("[OK] Spectrum menu path reset."); return; }
        if (a) {
            if (!runMenuPath(a)) { this.log("[!] Menu item not found: " + a); return; }
            window.SetProperty("Spectrum.Path", a); this.log("[OK] Spectrum now opens: " + a); return;
        }
        let saved = window.GetProperty("Spectrum.Path", "");
        let list = (saved ? [saved] : []).concat(SPECTRUM_PATHS);
        for (let i = 0; i < list.length; i++) if (runMenuPath(list[i])) { this.log("[OK] Opened: " + list[i]); return; }
        this.log("[!] No spectrum menu item found.", '    Set it once with: spectrum "Menu/Path"   (e.g. the path in the foobar2000 menu bar)');
    } // will try adding an integrated spectrum mode, seems easy enough, but that's when i should start modularising for final beta
	cmdUname(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, all = f.a || f.all;
        let si = getSystemInfo(), ver = "";
        try { ver = String(TF.fbVersion.Eval() || "").replace(/^foobar2000\s*/i, "").replace(/^v/i, ""); } catch (e) { ErrLog.note("Terminal.cmdUname:22814", e); }
        let arch = si.arch || ((/\((x64|x86|ARM64|32-bit|64-bit)\)/.exec(si.client || "") || [])[1]) || "unknown";
        let out = [];
        if (all || f.s || !(f.n || f.r || f.v || f.m || f.o || f.p || f.i || f.g)) out.push("foobar2000");
        if (all || f.n) out.push(winEnv("COMPUTERNAME") || "localhost");
        if (all || f.r) out.push(ver || "unknown");
        if (all || f.v) out.push("Project-Guuji " + GUUJI_VERSION);
        if (all || f.m) out.push(arch);
        if (f.p) out.push(si.cpu || (typeof probeGpus === "function" ? probeGpus().cpu : "unknown"));
        if (f.i || f.g) out.push(si.gpu || (typeof probeGpus === "function" ? probeGpus().summary : "unknown"));
        if (all || f.o) out.push(si.os);
        this.log(out.join(" "));
    }
    cmdGrep(parts) {
        let o = unixArgs(parts.slice(1), ["m", "scope", "S", "A", "B", "C", "e", "f"]), f = o.flags;
        let scope = String(o.opts.scope || o.opts.S || "").toLowerCase();
        if (scope === "library" || scope === "foobar2000") scope = "f2k";
        if (scope === "pl") scope = "playlist";
        let ePats = (o.multi && o.multi.e && o.multi.e.length) ? o.multi.e.slice() : null;
        if (o.opts.f !== undefined) {
            let fromFile = Shell.fileLines(o.opts.f);
            if (!fromFile) { this.err("grep: " + o.opts.f + ": No such file"); Shell.rc = 2; return; }
            ePats = (ePats || []).concat(fromFile);
        }
        let recurse = !!(f.r || f.R);
        if ((!ePats && !o.rest.length) || (scope && scope !== "f2k" && scope !== "playlist") || (!scope && !recurse && !ePats && o.rest.length < 2 && Shell.stdin === null) || (!scope && !recurse && ePats && !o.rest.length && Shell.stdin === null)) {
            this.log("Usage: grep [-ivcnwxoqlLrhHFE] [-e PAT] [-f FILE] [-m N] [-A N] [-B N] [-C N] PATTERN [FILE...]",
                "  --scope=f2k        search the whole foobar2000 library",
                "  --scope=playlist   search the active playlist",
                "  -i ignore case   -v invert   -c count only   -n line numbers",
                "  -w whole word    -x whole line   -o only the match   -l / -L file names",
                "  -F fixed string  -E extended regex (default is basic)   -r folders");
            return;
        }
        let pats = ePats || [o.rest[0]];
        let filesArg = ePats ? o.rest : o.rest.slice(1);
        let srcs = pats.map(p => f.F ? p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") : (f.E ? Shell.posixRx(p) : grepBre(Shell.posixRx(p))));
        let src = srcs.length > 1 ? "(?:" + srcs.join("|") + ")" : srcs[0], re, reAll;
        if (f.w) src = "\\b(?:" + src + ")\\b";
        if (f.x) src = "^(?:" + src + ")$";
        if (!pats.length) src = "(?!)";
        try { re = new RegExp(src, f.i ? "i" : ""); reAll = new RegExp(src, f.i ? "gi" : "g"); }
        catch (e) { ErrLog.note("Terminal.cmdGrep:22856", e); this.err("grep: invalid pattern: " + e.message); Shell.rc = 2; return; }
        let groups = [], miss = false, many = false, fso = art1Fso();
        const addFile = (spec, label) => {
            let fl = Shell.fileLines(spec);
            if (!fl) { this.err("grep: " + label + ": No such file"); miss = true; return; }
            groups.push({ name: label, lines: fl });
        };
        const walk = (dir, label, depth) => {
            if (depth > 16 || groups.length > 5000) return;
            if (!Perm.check(dir, "r").ok) return;
            try {
                let folder = fso.GetFolder(dir);
                for (let e = new Enumerator(folder.Files); !e.atEnd(); e.moveNext()) {
                    let it = e.item();
                    if (it.Size <= 4 * 1024 * 1024) addFile(it.Path, label + it.Name);
                }
                for (let e2 = new Enumerator(folder.SubFolders); !e2.atEnd(); e2.moveNext()) {
                    let sub = e2.item();
                    if (!(sub.Attributes & 1024)) walk(sub.Path, label + sub.Name + "/", depth + 1);
                }
            } catch (e) { ErrLog.note("Terminal.walk:22876", e); }
        };
        if (scope) groups.push({ name: scope, lines: scopeLines(scope) });
        else if (filesArg.length || recurse) {
            let files = filesArg.length ? this.globList(filesArg) : ["."];
            many = files.length > 1;
            files.forEach(spec => {
                let p = this.fsResolve(spec), isDir = false;
                try { isDir = fso.FolderExists(p); } catch (e) { ErrLog.note("Terminal.cmdGrep:22884", e); }
                if (!isDir) { addFile(spec, spec); return; }
                if (!recurse) { this.err("grep: " + spec + ": Is a directory"); miss = true; return; }
                if (!this.fsAllow(p, "r", "grep")) { miss = true; return; }
                many = true;
                walk(p, filesArg.length ? spec.replace(/[\\\/]+$/, "") + "/" : "", 0);
            });
        } else groups.push({ name: "(standard input)", lines: Shell.consumeStdin() });
        if (scope && !groups[0].lines) { this.log("grep: no input."); return; }
        let max = o.opts.m !== undefined ? parseInt(o.opts.m, 10) : Infinity;
        let before = parseInt(o.opts.B !== undefined ? o.opts.B : (o.opts.C || "0"), 10) || 0;
        let after = parseInt(o.opts.A !== undefined ? o.opts.A : (o.opts.C || "0"), 10) || 0;
        let cap = Shell.direct ? 200 : Infinity, hits = 0, shown = 0, printedGroup = false, listed = 0;
        let names = !f.h && (many || !!f.H);
        for (let g of groups) {
            let items = g.lines, matched = {}, count = 0;
            for (let i = 0; i < items.length && count < max; i++) {
                if (re.test(items[i]) === !!f.v) continue;
                matched[i] = true;
                count++;
            }
            hits += count;
            if (f.q) continue;
            if (f.l || f.L) { if (f.l ? count : !count) { this.out(g.name); listed++; } continue; }
            if (f.c) { this.out((names ? g.name + ":" : "") + count); continue; }
            let keep = {};
            Object.keys(matched).forEach(k => {
                let idx = +k;
                for (let j = Math.max(0, idx - before); j <= Math.min(items.length - 1, idx + after); j++) keep[j] = true;
            });
            let prevIdx = -2;
            for (let i = 0; i < items.length; i++) {
                if (!keep[i]) continue;
                if (shown >= cap) break;
                if ((before > 0 || after > 0) && !f.o && printedGroup && i > prevIdx + 1) this.out("--");
                let sep = matched[i] ? ":" : "-";
                let pfx = (names ? g.name + sep : "") + (f.n ? (i + 1) + sep : "");
                if (f.o) {
                    if (matched[i] && !f.v) (items[i].match(reAll) || []).forEach(x => { if (x !== "") this.out(pfx + x); });
                } else this.out(pfx + items[i]);
                shown++; prevIdx = i; printedGroup = true;
            }
        }
        Shell.rc = miss ? 2 : ((f.L ? listed : hits) ? 0 : 1);
        if (!f.q && !f.c && !f.l && !f.L && shown >= cap && hits > shown) this.log("... " + (hits - shown) + " more matches not shown");
    }
    cmdDf(parts) {
        let o = unixArgs(parts.slice(1)), human = !!(o.flags.h || o.flags.H);
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.cmdDf:22933", e); this.log("df: file system access is not available."); return; }
        let drives = [];
        try {
            if (o.rest.length) {
                o.rest.forEach(p => { let dn = fso.GetDriveName(this.fsResolve(p)); if (dn && fso.DriveExists(dn)) drives.push(fso.GetDrive(dn)); });
            } else {
                for (let e = new Enumerator(fso.Drives); !e.atEnd(); e.moveNext()) drives.push(e.item());
            }
        } catch (e) { ErrLog.note("Terminal.cmdDf:22941", e); this.log("df: " + e.message); return; }
        let rows = [["Filesystem", human ? "Size" : "1K-blocks", "Used", "Avail", "Use%", "Mounted on"]];
        drives.forEach(d => {
            try {
                if (!d.IsReady) return;
                let tot = d.TotalSize, free = d.AvailableSpace, used = tot - free;
                rows.push([(d.FileSystem || "?") + (d.ShareName ? " " + d.ShareName : ""), humanSize(tot, human), humanSize(used, human), humanSize(free, human),
                    (tot > 0 ? Math.round(used * 100 / tot) : 0) + "%", d.DriveLetter + ":\\"]);
            } catch (e) { ErrLog.note("Terminal.cmdDf:22949", e); }
        });
        if (rows.length === 1) { this.log("df: no ready drives."); return; }
        let w = [0, 1, 2, 3, 4].map(c => rows.reduce((m, r) => Math.max(m, r[c].length), 0));
        rows.forEach(r => this.log(r[0].padEnd ? r[0].padEnd(w[0]) + " " + [1, 2, 3, 4].map(c => r[c].padStart(w[c])).join(" ") + " " + r[5] : r.join("  ")));
    }
    cmdWc(parts) {
        let o = this.shortArgs(parts.slice(1).map(x => x.indexOf("--scope=") === 0 ? "-S" + x.slice(8) : x), "wc", "lwcmL", "S", { lines: "l", words: "w", bytes: "c", chars: "m", "max-line-length": "L" });
        if (!o) return;
        let f = o.f, cols = ["l", "w", "m", "c", "L"].filter(c => f[c]);
        if (!cols.length) cols = ["l", "w", "c"];
        let inputs = [], piped = false;
        if (o.rest.length) {
            let fso = null; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.cmdWc:22962", e); }
            o.rest.forEach(p => {
                if (p === "-" && Shell.stdin !== null) { let s = Shell.consumeStdin(); piped = true; inputs.push({ name: p, text: s.length ? s.join("\n") + (s.noNl ? "" : "\n") : "" }); return; }
                let wp = this.fsResolve(p), t = null;
                if (!this.fsAllow(wp, "r", "wc")) return;
                try { if (fso && fso.FileExists(wp)) t = readTextUtf8(wp); } catch (e) { ErrLog.note("Terminal.cmdWc:22967", e); }
                if (t === null) this.err("wc: " + p + ": No such file or directory"); else inputs.push({ name: p, text: t });
            });
            if (!inputs.length) return;
        } else if (Shell.stdin !== null && !o.o.S) {
            let st = Shell.consumeStdin();
            piped = true;
            inputs.push({ name: "", text: st.length ? st.join("\n") + (st.noNl ? "" : "\n") : "" });
        } else {
            let scope = String(o.o.S || "playlist").toLowerCase();
            if (scope === "library") scope = "f2k";
            let items = scopeItems(scope);
            if (!items) { this.log("wc: no active playlist (or use --scope=f2k)."); return; }
            let lines = []; for (let i = 0; i < items.Count; i++) lines.push(TF.line.EvalWithMetadb(items[i]));
            piped = true;
            inputs.push({ name: "", text: lines.length ? lines.join("\n") + "\n" : "" });
        }
        let rows = inputs.map(inp => {
            let t = inp.text;
            return { name: inp.name, l: (t.match(/\n/g) || []).length, w: (t.match(/\S+/g) || []).length, c: utf8Len(t), m: Array.from(t).length, L: t.split(/\r?\n/).reduce((a, x) => Math.max(a, x.length), 0) };
        });
        let tot = { name: "total", l: 0, w: 0, c: 0, m: 0, L: 0 };
        rows.forEach(r => { tot.l += r.l; tot.w += r.w; tot.c += r.c; tot.m += r.m; tot.L = Math.max(tot.L, r.L); });
        let width = 1;
        if (cols.length > 1 || rows.length > 1) width = Math.max(String(tot.c).length, piped ? 7 : 1);
        if (rows.length > 1) rows.push(tot);
        rows.forEach(r => this.out(cols.map(c => String(r[c]).padStart(width)).join(" ") + (r.name ? " " + r.name : "")));
    }
    cmdF2kComp(parts) {
        let a = (parts[1] || "--list").toLowerCase();
        if (a === "--help" || a === "-h" || a === "help") {
            this.log({ text: "Usage: f2k-comp [OPTIONS]", color: COL_TERM_PINK }, "",
                { text: "Options:", color: COL_TERM_GOLD },
                "  -l, --list      list installed foobar2000 components (default)",
                "  -h, --help      show this text", "",
                "install / remove will come once $PREFIX and cd are set up.");
        } else if (a === "--list" || a === "-l" || a === "list") {
            let comps;
            try { comps = scanComponents(); } catch (e) { ErrLog.note("Terminal.cmdF2kComp:23005", e); this.log("[!] Could not scan the component folders: " + e.message); return; }
            if (!comps.length) { this.log("[!] No components found (component folders not readable?)."); return; }
            let w = comps.reduce((m, c) => Math.max(m, c.name.length + 1 + c.src.length), 0);
            this.log({ text: "Listing installed components...", color: COL_TERM_GOLD });
            comps.forEach(c => this.log((c.name + "/" + c.src).padEnd(w) + "  " + c.ver));
            this.log("", "Total: " + comps.length + " component" + (comps.length === 1 ? "" : "s") + ".");
        } else {
            this.log("[!] f2k-comp: unknown option '" + parts[1] + "'", "Try: f2k-comp --help");
        }
    }
    cmdSleep(parts) {
        if (Shell.depth > 0 || Shell.stdin !== null || !Shell.direct) { this.err("[!] sleepy: playback sleep timer can only be set by hand (not in scripts or pipes)."); return; }
        let a = (parts[1] || "").toLowerCase();
        let left = AppState.sleepEnd ? Math.max(0, Math.round((AppState.sleepEnd - Date.now()) / 1000)) : 0;
        if (!a) { this.log(left ? "Sleepy timer: playback stops in " + formatTime(left) : "No sleepy timer set.   Usage: sleepy <30 | 10m | 1h30m | 1:30:00> | sleepy cancel"); return; }
        if (a === "cancel" || a === "off" || a === "stop" || a === "-c") {
            if (AppState.sleepTimer) clearTimeout(AppState.sleepTimer);
            AppState.sleepTimer = null; AppState.sleepEnd = 0;
            try { window.SetProperty("Sleep.End", 0); } catch (e) { ErrLog.note("Terminal.cmdSleep:23023", e); } this.log("[OK] Sleepy timer cancelled."); return;
        }
        let secs = /^\d+(\.\d+)?$/.test(a) ? parseFloat(a) * 60 : parseSeconds(a);
        if (secs === null || secs <= 0) { this.log("Usage: sleepy <30 (=minutes) | 90s | 10m | 1h30m | 1:30:00> | sleep cancel"); return; }
        if (typeof setTimeout !== "function") { this.log("[!] Timers are not available in this panel."); return; }
        if (AppState.sleepTimer) clearTimeout(AppState.sleepTimer);
        AppState.sleepEnd = Date.now() + secs * 1000; try { window.SetProperty("Sleep.End", AppState.sleepEnd); } catch (e) { ErrLog.note("Terminal.cmdSleep:23029", e); }
        let armSleep = () => {
            let rem = AppState.sleepEnd - Date.now();
            if (rem <= 0) {
                AppState.sleepTimer = null; AppState.sleepEnd = 0;
                try { fb.Stop(); } catch (e) { ErrLog.note("Terminal.armSleep:23034", e); }
                try { window.SetProperty("Sleep.End", 0); } catch (e) { ErrLog.note("Terminal.armSleep:23035", e); } pushTermLine("[sleepy] timer finished: playback stopped.");
                if (mainApp && mainApp.terminal) mainApp.terminal.trimLogs();
                Paint.all();
                return;
            }
            AppState.sleepTimer = setTimeout(armSleep, Math.min(2000000000, Math.round(rem)));
        };
        armSleep();
        this.log("[OK] Playback will stop in " + formatTime(Math.round(secs)) + ".");
    }
    cmdReload() {
        if (SessionKeep.on) SessionKeep.save(AppState.terminalLogs); PaneKeep.save(); this.log("[OK] Reloading the script..."); // ngl this should be the first thing to happen after launch so changes should be automatic in debugging but idgaf; i care not about such trivialities
        Paint.all();
        if (typeof setTimeout === "function") setTimeout(() => window.Reload(), 50); else window.Reload();
    }
    cmdHotkey(parts) {
        let sub = String(parts[1] || "list").toLowerCase(), H = Hotkeys;
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        if (sub === "f2k" || sub === "foobar" || sub === "prefs") {
            if (openPreferences()) this.log("[OK] Preferences opened. Click  Keyboard Shortcuts  in the left tree",
                "     (SMP cannot select a Preferences page for you).");
            else this.err("[!] hotkey: could not open Preferences.");
            return;
        }
        if (sub === "list" || sub === "ls") {
            this.log("[*] Skin hotkeys (" + H.list.length + ")  - only active while this panel has focus:");
            H.list.forEach((h, i) => this.log("  " + String(i + 1).padStart(2) + "  " + h.k.padEnd(16) + h.t.padEnd(5) + h.a));
            if (!H.list.length) this.log("    (none)  e.g.  hotkey add ctrl+alt+p fn playpause");
            return;
        }
        if (sub === "add") {
            if (!byHand) { this.err("[!] hotkey add: can only be typed by hand."); return; }
            let e = H.add(parts[2], parts[3], parts.slice(4).join(" "));
            if (e) this.err("[!] hotkey: " + e, '    hotkey add <combo> fn <name> | menu "Menu/Path" | cmd <terminal command>'); else this.log("[OK] Hotkey added.");
            return;
        }
        if (sub === "rm" || sub === "remove") {
            if (!byHand) { this.err("[!] hotkey rm: can only be typed by hand."); return; }
            let h = H.remove(parseInt(parts[2], 10) - 1);
            if (h) this.log("[OK] Removed " + h.k); else this.err("Usage: hotkey rm <number>");
            return;
        }
        if (sub === "reset") { if (!byHand) { this.err("[!] hotkey reset: can only be typed by hand."); return; } H.reset(); this.log("[OK] Skin hotkeys cleared."); return; }
        if (sub === "run") { let h = H.list[parseInt(parts[2], 10) - 1]; if (h) H.run(h); else this.err("Usage: hotkey run <number>"); return; }
        this.log("Usage: hotkey [list | f2k | add <combo> fn|menu|cmd <arg> | rm <n> | run <n> | reset]");
    }
    cmdShortcut(parts) {
        let P = mainApp.shortcutPanel, sub = String(parts[1] || "list").toLowerCase();
        let num = v => { let i = parseInt(v, 10) - 1; return (i >= 0 && i < P.items.length) ? i : -1; };
        if (sub === "list" || sub === "ls") {
            this.log("[*] Shortcuts panel buttons (" + P.items.length + "):");
            P.items.forEach((it, i) => this.log("    " + String(i + 1).padStart(2) + "  " + it.l.padEnd(14) + (it.k === "fn" ? "fn    " : "menu  ") + it.a));
            if (!P.items.length) this.log("    (empty)");
            return;
        }
        if (sub === "fns") { this.log("[*] Built-in functions:"); Object.keys(SHORTCUT_FNS).forEach(k => this.log("    " + k.padEnd(11) + SHORTCUT_FNS[k].info)); return; }
        if (sub === "add") {
            let label = String(parts[2] || "").trim(), kind = String(parts[3] || "").toLowerCase(), arg = parts.slice(4).join(" ").trim();
            let it = { l: label.slice(0, 24), k: kind, a: kind === "fn" ? arg.toLowerCase() : arg };
            if (!label || !shortcutValid(it)) {
                this.err('Usage: shortcut add "Label" fn <name>   (names: shortcut fns)', '       shortcut add "Label" menu "Menu/Path"   (needs a menu AND an item)');
                return;
            }
            P.items.push(it); P.save(); P.repaint();
            this.log("[OK] Added #" + P.items.length + ": " + it.l + " -> " + it.k + " " + it.a);
            return;
        }
        if (sub === "rm" || sub === "remove" || sub === "del") {
            let i = num(parts[2]);
            if (i < 0) { this.err("Usage: shortcut rm <number>   (see: shortcut list)"); return; }
            let it = P.items.splice(i, 1)[0]; P.save(); P.repaint(); this.log("[OK] Removed: " + it.l); return;
        }
        if (sub === "run") {
            let i = num(parts[2]);
            if (i < 0) { this.err("Usage: shortcut run <number>"); return; }
            if (P.run(i)) this.log("[OK] " + P.status); else this.err("[!] " + P.status);
            return;
        }
        if (sub === "reset") { P.reset(); this.log("[OK] Shortcuts back to the defaults."); return; }
        this.log("Usage: shortcut [list | fns | add \"Label\" fn <name> | add \"Label\" menu \"Menu/Path\" | rm <n> | run <n> | reset]");
    }
    handleDspCommand(parts) {
        let sub = (parts[1] || "").toLowerCase();
        let aliases = { eq: "eq", equalizer: "eq", reverb: "reverb", rev: "reverb", dspm: "dspm", manager: "dspm" };
        let map = DspMap.get(), D = mainApp.dspSection;
        if (sub === "list" || sub === "ls") {
            this.log("[*] DSP section buttons:");
            D.items.forEach((it, i) => this.log("    " + String(i + 1).padStart(2) + "  " + it.l.padEnd(16) + (it.off ? "hidden  " : "shown   ") + (it.k === "menu" ? it.a : "(" + it.k + ")")));
            return;
        }
        if (sub === "show" || sub === "hide") {
            let i = D.find(parts.slice(2).join(" "));
            if (i < 0) { this.err("Usage: dsp " + sub + " <number|name>   (see: dsp list)"); return; }
            D.items[i].off = (sub === "hide"); D.save(); D.repaint(); this.log("[OK] " + D.items[i].l + " -> " + (sub === "hide" ? "hidden" : "shown")); return;
        }
        if (sub === "path") {
            let i = D.find(parts[2]), p = parts.slice(3).join(" ").trim();
            if (i < 0 || D.items[i].k !== "menu" || p.indexOf("/") <= 0) { this.err('Usage: dsp path <number|name> "Menu/Path"   (menu effects only)'); return; }
            D.items[i].a = p; D.save(); D.repaint(); this.log("[OK] " + D.items[i].l + " now runs: " + p); return;
        }
        if (sub === "add") {
            let it = { l: String(parts[2] || "").slice(0, 24), k: "menu", a: parts.slice(3).join(" ").trim(), off: false };
            if (!dspItemValid(it)) { this.err('Usage: dsp add "Label" "Menu/Path"'); return; }
            D.items.push(it); D.save(); D.repaint(); this.log("[OK] Added #" + D.items.length + ": " + it.l); return;
        }
        if (sub === "rm" || sub === "remove") {
            let i = D.find(parts.slice(2).join(" "));
            if (i < 0) { this.err("Usage: dsp rm <number|name>"); return; }
            let it = D.items.splice(i, 1)[0]; D.save(); D.repaint(); this.log("[OK] Removed: " + it.l); return;
        }
        let run = k => {
            if (k === "dspm") {
                let r = openDspManager();
                this.log((/^Could not/.test(r) ? "[!] " : "[OK] ") + r);
                return;
            }
            let ran = runDspMode(k);
            if (ran) this.log("[OK] foobar2000 accepted: " + ran, "    (it cannot tell us if the effect changed. Listen to check.)");
            else this.err("[!] dsp: menu item not found for " + k + '. Set it: dsp ' + k + ' "Menu/Path"');
        };
        if (!sub) {
            this.log("[*] Menu commands run by the DSP section buttons:");
            ["eq", "reverb", "dspm"].forEach(k => this.log("    " + k + " \"" + map[k] + "\""));
            this.log('Use: dsp <eq|reverb|dspm> "Menu/Path"   set the menu item to run',
                     "     dsp <eq|reverb|dspm>              run it now",
                     "     dsp test <eq|reverb|dspm>         same, test it",
                     "     dsp settings                      open the DSP settings",
                     "     dsp reset                         back to the defaults");
            return;
        }
        if (sub === "reset") { DspMap.reset(); D.reset(); this.log("[OK] DSP menu paths and section buttons reset to the defaults."); return; }
        if (sub === "settings") {
            let p = openDspSettings();
            if (p) this.log("[OK] Opened: " + p); else this.err("[!] No DSP settings menu item found");
            return;
        }
        if (sub === "test") {
            let k = aliases[(parts[2] || "").toLowerCase()];
            if (!k) { this.log("Usage: dsp test <eq|reverb|dspm>"); return; }
            run(k);
            return;
        }
        let k = aliases[sub];
        if (!k) { this.log("Usage: dsp [eq|reverb|dspm \"Menu/Path\" | test <name> | settings | reset]"); return; }
        let path = parts.slice(2).join(" ").trim();
        if (!path) { run(k); return; }
        if (path.indexOf("/") < 0) { this.err('[!] dsp: path needs a menu AND an item, like "View/DSP/Reverb". "' + path + '" alone is refused.'); return; }
        DspMap.set(k, path);
        this.log("[OK] " + k + " now runs: " + path);
    }
	handleScrollCommand(parts) {
        let C = ScrollCfg.get();
        let name = (parts[1] || ""), val = parts[2];
        let eq = /^([A-Za-z]+)=(.*)$/.exec(name);
        if (eq) { name = eq[1]; val = eq[2]; }
        let sub = name.toLowerCase();
        let range = k => "[" + SCROLL_LIMITS[k][0] + " - " + SCROLL_LIMITS[k][1] + "]";
        let row = k => "    " + k + " ".repeat(Math.max(1, 10 - k.length)) + String(C[k]).padEnd(11) + "- " + SCROLL_INFO[k] + (k === "mode" ? "" : "  " + range(k));
 
        if (!sub) {
            this.log("[*] Scroll feel (applies to every list):");
            this.log(row("mode"));
            Object.keys(SCROLL_LIMITS).forEach(k => this.log(row(k)));
            this.log("Usage: scroll mode <phone|precision|free|classic>  |  scroll <name> <value>  |  scroll reset [name]");
            return;
        }
        if (sub === "reset") {
            let k = (parts[2] || "").toLowerCase();
            if (k && k !== "mode" && !hasOwn(SCROLL_LIMITS, k)) { this.log("[!] scroll: unknown setting '" + k + "'", "Try: scroll"); return; }
            ScrollCfg.reset(k || undefined);
            this.log(k ? "[OK] " + k + " = " + ScrollCfg.get()[k] + " (default)." : "[OK] Scroll settings back to the defaults.");
            return;
        }
        if (sub === "mode") {
            let raw = String(val === undefined ? "" : val).toLowerCase();
            if (!raw) { this.log("mode = " + C.mode, SCROLL_INFO.mode, "Usage: scroll mode <phone|precision|free|classic>"); return; }
            if (!hasOwn(SCROLL_MODE_ALIASES, raw)) { this.log("[!] scroll: unknown mode '" + raw + "'", "Usage: scroll mode <phone|precision|free|classic>"); return; }
            ScrollCfg.set("mode", SCROLL_MODE_ALIASES[raw]);
            this.log("[OK] mode = " + SCROLL_MODE_ALIASES[raw] + "  (" + SCROLL_INFO.mode + ")");
            return;
        }
        if (!hasOwn(SCROLL_LIMITS, sub)) { this.log("[!] scroll: unknown setting '" + name + "'", "Try: scroll"); return; }
        let raw = String(val === undefined ? "" : val).replace(",", ".").trim();
        if (raw === "") { this.log(row(sub), "Usage: scroll " + sub + " <value>"); return; }
        if (sub === "rel" || sub === "relspeed") { let w = raw.toLowerCase(); if (w === "on") raw = "1"; else if (w === "off" || (sub === "relspeed" && w === "auto")) raw = "0"; }
        let n = Number(raw);
        if (isNaN(n)) { this.log("[!] scroll: '" + raw + "' is not a number.", "Usage: scroll " + sub + " <value>   " + range(sub)); return; }
        let lim = SCROLL_LIMITS[sub], c = Math.max(lim[0], Math.min(lim[1], n));
        ScrollCfg.set(sub, c);
        this.log("[OK] " + sub + " = " + c + (c !== n ? "  (clamped to " + range(sub) + ")" : ""));
    }
	
    handleTxtAnimCommand(parts) {
        let a = String(parts[1] || "").toLowerCase();
        let show = () => this.log("Text animation: " + (TxtAnim.on ? "on, speed " + TxtAnim.speed + "x" : "off (long text ends with ...)"));
        if (!a) {
            show();
            this.log("Usage: txtanim <speed 0.1-5 | on | off | reset>",
                     "  1 = normal, 2 = twice as fast, 0.5 = half. off = still text ending in ...");
            return;
        }
        if (a === "off" || a === "none") TxtAnim.on = false;
        else if (a === "on") TxtAnim.on = true;
        else if (a === "reset") { TxtAnim.on = true; TxtAnim.speed = 1; }
        else {
            let n = parseFloat(a.replace(/x$/, ""));
            if (isNaN(n) || n < 0.1 || n > 5) { this.log("Usage: txtanim <speed 0.1-5 | on | off | reset>"); return; }
            TxtAnim.on = true; TxtAnim.speed = n;
        }
        TxtAnim.save();
        Marquee.flush();
        mainApp.center.hoverKey = null;
        mainApp.center.marqueeRects = [];
        show();
        Paint.all();
    }
	
    handleTextQualityCommand(parts) {
        let a = String(parts[1] || "").toLowerCase();
        let info = { sharp: "ClearType grid-fit, crispest on LCD screens", crisp: "greyscale grid-fit, crisp with no colour fringes",
                     smooth: "greyscale anti-alias, softer", system: "whatever Windows picks" };
        if (!a) {
            this.log("Text quality: " + TextQ.mode + "  (" + info[TextQ.mode] + ")");
            Object.keys(info).forEach(k => this.log("    " + k.padEnd(8) + info[k]));
            this.log("Usage: textq <sharp|crisp|smooth|system>");
            return;
        }
        if (!hasOwn(TEXT_QUALITY, a)) { this.log("Usage: textq <sharp|crisp|smooth|system>"); return; }
        TextQ.mode = a; TextQ.save(); TextQ.changed(); Marquee.flush();
        this.log("[OK] Text quality: " + a + "  (" + info[a] + ")");
        Paint.all();
    }
    handleClearCommand(parts) {
        let a = String(parts[1] || "").toLowerCase(), v = String(parts[2] || "").toLowerCase();
        if (a !== "neofetch") { this.log("Usage: clear   |   clear neofetch [on|off]"); return; }
        if (v === "on" || v === "off") { ClearCfg.setNeo(v === "on"); Paint.all(); }
        else if (v) { this.log("Usage: clear neofetch [on|off]"); return; }
        this.log("clear also removes neofetch: " + (ClearCfg.neo ? "on (default)" : "off"));
    }
    handleNeoLiveCommand(parts) {
        let a = String(parts[1] || "").toLowerCase();
        if (a === "on" || a === "off") { NeoLive.on = a === "on"; NeoLive.save(); syncNeoLiveTimer(); Paint.all(); }
        else if (a) { this.log("Usage: neolive [on|off]"); return; }
        this.log("neofetch live update: " + (NeoLive.on ? "on (the newest neofetch refreshes every second)" : "off (neofetch is a snapshot)"));
    }
	
    handleFpsCommand(parts) {
        let a = String(parts[1] || "").toLowerCase().replace(/fps$/, "");
        if (!a) {
            this.log("UI refresh: " + UiFps.fps + " fps",
                     "Usage: fps <" + UI_FPS_MODES.join("|") + ">",
                     "Applies to scrolling and text marquee. f2k-art GIFs are not affected.");
            return;
        }
        let n = parseInt(a, 10);
        if (isNaN(n) || UI_FPS_MODES.indexOf(n) < 0) { this.log("Usage: fps <" + UI_FPS_MODES.join("|") + ">"); return; }
        UiFps.set(n);
        this.log("[OK] UI refresh set to " + n + " fps (" + UiFps.ms() + " ms per frame).");
        if (n > 60) this.log("[~] Windows timers are often limited to ~15 ms, so values above 60 may feel the same. Type 'reload' to restart timers.");
    }
	
    handleTextSizeCommand(parts) {
        let a = (parts[1] || "").toLowerCase(), v = parts[2];
        let pct = g => Math.round(TextScale.getUser(g) * 100) + "%";
        let resolve = n => hasOwn(TEXT_GROUPS, n) ? n : (hasOwn(TEXT_ALIASES, n) ? TEXT_ALIASES[n] : (n === "all" ? "all" : null));

        if (a === "auto") {
            let v = String(parts[2] || "").toLowerCase();
            if (v === "on" || v === "off") TextScale.setAuto(v === "on");
            else if (v) { this.log("Usage: textsize auto <on|off>"); return; }
            this.log("Auto text scaling: " + (TextScale.autoOn ? "on" : "off") + "  (x" + TextScale.autoFactor().toFixed(2) +
                     " at " + AppState.w + "x" + AppState.h + ", DPI " + Math.round(systemDpiScale() * 100) + "%)");
            return;
        }

        if (!a) {
            this.log("[*] Text groups (100% = default):");
            Object.keys(TEXT_GROUPS).forEach(g => this.log("    " + g + " ".repeat(Math.max(1, 11 - g.length)) + pct(g).padEnd(7) + "- " + TEXT_GROUPS[g]));
            this.log("Usage: textsize <group|all> <120% | 1.2x | +2 | -1>   |   textsize reset [group]",
                     "       +N / -N = N steps of 10%. Range 50% - 250%. Aliases: albums, list, term, icon, ...");
            return;
        }
        if (a === "reset") {
            let g = resolve((parts[2] || "").toLowerCase());
            if (parts[2] && !g) { this.log("[!] textsize: unknown group '" + parts[2] + "'. Try: textsize"); return; }
            TextScale.reset(g === "all" ? null : g || null);
            this.log("[OK] " + (g && g !== "all" ? g : "All text groups") + " back to 100%.");
            return;
        }
        let g = resolve(a);
        if (!g) { this.log("[!] textsize: unknown group '" + parts[1] + "'. Try: textsize"); return; }
        if (v === undefined) { this.log(g + " = " + (g === "all" ? "(per group)" : pct(g)), "Usage: textsize " + g + " <120% | 1.2x | +2 | -1 | reset>"); return; }
        v = String(v).toLowerCase();
        if (v === "reset") { TextScale.reset(g === "all" ? null : g); this.log("[OK] " + g + " back to 100%."); return; }
        let cur = g === "all" ? 1 : TextScale.getUser(g), n, m;
        if ((m = /^([+-])(\d+(?:\.\d+)?)$/.exec(v))) n = cur + (m[1] === "+" ? 1 : -1) * parseFloat(m[2]) * 0.1;
        else if ((m = /^(\d+(?:\.\d+)?)%$/.exec(v))) n = parseFloat(m[1]) / 100;
        else if ((m = /^(\d+(?:\.\d+)?)x?$/.exec(v))) { n = parseFloat(m[1]); if (n >= 5 && !/x$/.test(v)) n /= 100; }
        else { this.log("[!] textsize: can't read '" + parts[2] + "'.", "Usage: textsize <group|all> <120% | 1.2x | +2 | -1>"); return; }
        if (g === "all") TextScale.setAll(n); else TextScale.set(g, n);
        let shown = Math.round(Math.max(0.5, Math.min(2.5, n)) * 100);
        this.log("[OK] " + g + " = " + shown + "%" + (shown !== Math.round(n * 100) ? "  (clamped)" : ""));
    }

    handleColorsCommand(parts) {
        let o = unixArgs(parts.slice(1), ["theme"]), sub = (o.rest[0] || "").toLowerCase();
        let cur = AppState.themeMode === "Light" ? "Light" : "Dark";
        let themes = () => {
            let t = String(o.opts.theme || "").toLowerCase();
            if (t === "both" || t === "all") return ["Light", "Dark"];
            if (t === "light") return ["Light"];
            if (t === "dark") return ["Dark"];
            return [cur];
        };
        let key = n => { n = String(n || ""); let l = n.toLowerCase(); if (hasOwn(COLOUR_KEYS, n)) return n;
            if (hasOwn(COLOUR_ALIASES, l)) return COLOUR_ALIASES[l];
            let f = Object.keys(COLOUR_KEYS).filter(k => k.toLowerCase() === l)[0]; return f || null; };
        if (!sub || sub === "list") {
            this.log("[*] Colours of the " + cur + " theme  (* = customised)");
            Object.keys(COLOUR_KEYS).forEach(k => {
                let hex = ThemeCustom.o[cur][k] || toHex([(THEMES_BASE[cur][k] >> 16) & 255, (THEMES_BASE[cur][k] >> 8) & 255, THEMES_BASE[cur][k] & 255]);
                this.log("  " + (ThemeCustom.o[cur][k] ? "*" : " ") + k.padEnd(12) + hex + "   " + COLOUR_KEYS[k]);
            });
            this.log("Usage: colors set <name> <#rrggbb | r,g,b> [--theme=light|dark|both]   |   colors reset [name|all] [--theme=...]   |   colors set accent auto");
            return;
        }
        if (sub === "set") {
            let k = key(o.rest[1]), c = parseColour(o.rest.slice(2).join(" "));
            if (k === "accent" && String(o.rest[2] || "").toLowerCase() === "auto") {
                AutoAccent.on = true; AutoAccent.save();
                if (AutoAccent.update()) this.log("[OK] accent now follows the cover art (colors reset accent turns it off).");
                else this.log("[*] accent auto is on. It takes its colour from the next cover that has one.");
                return;
            }
            if (k === "accent" && c && AutoAccent.on) { AutoAccent.on = false; AutoAccent.save(); }
            if (!k) { this.log("[!] colours: unknown element '" + (o.rest[1] || "") + "'. Try: colors"); return; }
            if (!c) { this.log("[!] colours: can't read the colour. Use #rrggbb, #rgb or r,g,b."); return; }
            themes().forEach(m => ThemeCustom.set(m, k, c));
            this.log("[OK] " + k + " = " + toHex(c) + " (" + themes().join(" + ") + ")");
            return;
        }
        if (sub === "reset") {
            let n = (o.rest[1] || "all").toLowerCase(), k = n === "all" ? null : key(n);
            if (n !== "all" && !k) { this.log("[!] colours: unknown element '" + o.rest[1] + "'."); return; }
            if (!k || k === "accent") { AutoAccent.on = false; AutoAccent.save(); }
            themes().forEach(m => ThemeCustom.reset(m, k));
            this.log("[OK] " + (k || "All colours") + " reset (" + themes().join(" + ") + ").");
            return;
        }
        this.log("Usage: colors [list | set <name> <colour> | reset [name|all]]  [--theme=light|dark|both]");
    }

    logNeofetch() {
        if (!TermSessions.asciiOk(TermSessions.active)) { this.log("[*] ASCII art shows only in the largest pane. Focus that pane and run neofetch again."); return; }
        neofetchEntries().forEach(e => this.out(e));
    }
	    // le profile
    printProfileHelp() {
        this.log(
            "profile [OPTIONS]",
            "  --help                                  this text",
            "  --ascii                                 show the current neofetch ASCII",
            "  --ascii set <sakura|modern|modern_small|both|custom>   choose the neofetch ASCII",
            "      custom [FILE.txt]                   browse with cd / ls like a shell, or give the path directly",
            "      modern and small art are stretched wider (MODERN_STRETCH and MODERN_SMALL_STRETCH at the top of the ASCII block in UI/036) and drawn above the info",
            "  --ascii reset                           back to sakura (default)",
            "  --ascii anim <none|wave|pulse|shimmer|rainbow> [speed]   animate the neofetch colours",
            "  list                                    saved profiles: ascii mode, art1, art2 and theme",
            '  --save <art1|art2|ascii|colors|bgart|spectrum|all> ["Name"]   save into a profile (same name = updating slot)',
            "                                          no name = Profile 1, Profile 2, ...",
            '  load "Name"                             apply a profile (ascii, art1, art2, spectrum, and its theme)',
            '  delete "Name"                           remove a profile',
            "  export [file.json] [--force]            save ALL settings + profiles (default $HOME/.config/f2k-shrine.json)",
            "  import <file.json> [--replace]          load them back (values are validated; merges profiles unless --replace)",
            "Custom ASCII: .txt file, recommended up to " + CUSTOM_REC_COLS + " cols x " + CUSTOM_REC_ROWS + " lines."
        );
    }
    handleProfileCommand(parts) {
        let a = (parts[1] || "").toLowerCase();
        if (!a || a === "--help" || a === "-h" || a === "help") this.printProfileHelp();
        else if (a === "--ascii" || a === "-a") this.handleProfileAscii(parts);
        else if (a === "list" || a === "--list" || a === "-l") this.profileList();
        else if (a === "--save" || a === "-s") this.profileSave(parts);
        else if (a === "load" || a === "--load") this.profileLoad(parts);
        else if (a === "delete" || a === "--delete" || a === "rm") this.profileDelete(parts);
        else if (a === "export") this.profileExport(parts);
        else if (a === "import") this.profileImport(parts);
        else this.log("[!] profile: unknown option '" + parts[1] + "'", "Try: profile --help");
    }
    handleProfileAscii(parts) {
        let sub = (parts[2] || "").toLowerCase();
        if (!sub) {
            this.log("[*] ASCII style: " + AsciiCfg.style + (AsciiCfg.style === "custom" ? " (" + AsciiCfg.customPath + ")" : ""));
            this.log("Usage: profile --ascii set <sakura|modern|modern_small|both|custom>   |   profile --ascii reset   |   profile --ascii export [file] [--force]");
        } else if (sub === "reset") {
            AsciiCfg.reset();
            this.log("[OK] ASCII reset to sakura. Preview it with: neofetch");
        } else if (sub === "anim") {
            let m = (parts[3] || "").toLowerCase();
            if (!m) { this.log("[*] ASCII animation: " + AsciiCfg.anim + " (speed " + AsciiCfg.speed + ")", "Usage: profile --ascii anim <" + ASCII_ANIMS.join("|") + "> [speed 0.1-5]"); return; }
            if (ASCII_ANIMS.indexOf(m) < 0) { this.log("[!] Unknown animation '" + m + "'. Use: " + ASCII_ANIMS.join(", ")); return; }
            AsciiCfg.setAnim(m, parts[4]);
            syncAsciiTimer();
            this.log("[OK] ASCII animation: " + AsciiCfg.anim + (AsciiCfg.anim !== "none" ? " (speed " + AsciiCfg.speed + ")" : ""));
        } else if (sub === "layout") {
            let v = (parts[3] || "").toLowerCase();
            if (v !== "side" && v !== "stacked") { this.log("[*] ASCII layout: " + AsciiCfg.layout, "Usage: profile --ascii layout <side|stacked>   (side = art beside the info, default)"); return; }
            AsciiCfg.layout = v; AsciiCfg.save();
            this.log("[OK] ASCII layout: " + v + ". Run: clear   (or neofetch) to see it.");
        } else if (sub === "export") {
            let o = unixArgs(parts.slice(3));
            this.exportAsciiArt(o.rest.join(" ").trim(), !!o.flags.force);
        } else if (sub === "set") {
            let style = (parts[3] || "").toLowerCase();
            if (ASCII_STYLES.indexOf(style) < 0) { this.log("Usage: profile --ascii set <sakura|modern|modern_small|both|custom>"); return; }
            if (style === "custom") {
                let path = parts.slice(4).join(" ").trim();
                if (path) this.checkCustomPath(path); else this.startCustomBrowse();
                return;
            }
            AsciiCfg.set(style);
            this.log("[OK] ASCII set to " + style + ". Preview it with: neofetch");
            if (style !== "sakura" && style !== "custom") this.log("[~] " + (style === "modern_small" ? "small" : "modern") + " art is stretched " + (style === "modern_small" ? MODERN_SMALL_STRETCH : MODERN_STRETCH) + "x. If the info gets cut off at the right edge, lower the stretch at the top of the ASCII block.");
        } else {
            this.log("Usage: profile --ascii set <sakura|modern|modern_small|both|custom>   |   profile --ascii reset   |   profile --ascii export [file] [--force]");
        }
    }
    startCustomBrowse() { if (Shell.depth > 0) { this.err("[!] scripts cannot start this prompt"); return; }
        let start = "";
        try {
            let fso = art1Fso();
            if (AsciiCfg.customPath) start = fso.GetParentFolderName(AsciiCfg.customPath);
            if (!start || !fso.FolderExists(start)) start = stripSlash(F2kEnv.get("HOME"));
            if (!start || !fso.FolderExists(start)) start = "C:\\";
        } catch (e) { ErrLog.note("Terminal.startCustomBrowse:23459", e); start = "C:\\"; }
        this.pending = { kind: "browse", cwd: start };
        this.log("[*] Custom ASCII: pick a .txt file.",
                 "    cd <folder>     enter a folder (.. goes up, 'cd D:\\' jumps drive)",
                 "    ls              list folders and .txt files here",
                 "    pwd             show the current folder",
                 "    <file>.txt      choose a file (name here, or a full path)",
                 "    cancel          abort",
                 "[cwd] " + start);
    }
    checkCustomPath(path) {
        path = this.fsResolve(String(path).replace(/^"|"$/g, ""));
        if (!this.fsAllow(path, "r", "profile ascii")) return;
        let ok = false;
        try { ok = art1Fso().FileExists(path); } catch (e) { ErrLog.note("Terminal.checkCustomPath:23473", e); }
        if (!ok) { this.log("[!] File not found: " + path); return; }
        if (art1Ext(path) !== "txt") { this.log("[!] Only .txt files are supported."); return; }
        this.askCustomConfirm(path);
    }
    askCustomConfirm(path) { if (Shell.depth > 0) { this.err("[!] scripts cannot start this prompt"); return; }
        if (!this.fsAllow(path, "r", "profile ascii")) return;
        let lines = readAsciiFile(path);
        if (!lines) { this.log("[!] That file is empty, unreadable or bigger than 256 KB."); return; }
        let w = asciiWidth(lines), h = lines.length;
        let big = w > CUSTOM_REC_COLS || h > CUSTOM_REC_ROWS;
        this.log("[*] File: " + path,
                 "    size: " + w + " cols x " + h + " lines",
                 "[~] The ASCII may break depending on how big it is (clipped, wrapped or squashed rows).",
                 "    Recommended: up to " + CUSTOM_REC_COLS + " cols x " + CUSTOM_REC_ROWS + " lines.",
                 "    Sits beside the info whenever it fits the terminal width; wider art is drawn above it.",
                 big ? "[!] Yours is OVER the recommended size." : "[OK] Yours is within the recommended size.",
                 "Continue? [y/N]");
        this.pending = { kind: "confirm", path: path };
    }
    listDir(fso, cwd) {
        try {
            let folder = fso.GetFolder(cwd), dirs = [], files = [];
            for (let en = new Enumerator(folder.SubFolders); !en.atEnd(); en.moveNext()) dirs.push(en.item().Name);
            for (let en2 = new Enumerator(folder.Files); !en2.atEnd(); en2.moveNext()) {
                let f = en2.item();
                if (art1Ext(f.Name) === "txt") files.push(f.Name + "  (" + Math.max(1, Math.ceil(f.Size / 1024)) + " KB)");
            }
            let cmp = (a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : 1;
            dirs.sort(cmp); files.sort(cmp);
            this.log("[cwd] " + cwd);
            dirs.slice(0, 40).forEach(d => this.log("  [dir] " + d));
            files.slice(0, 40).forEach(f => this.log("        " + f));
            if (dirs.length > 40 || files.length > 40) this.log("  ... (list cut at 40 per kind)");
            if (!dirs.length && !files.length) this.log("  (no folders or .txt files here)");
        } catch (e) { ErrLog.note("Terminal.listDir:23508", e); this.log("[!] Cannot read this folder: " + e.message); }
    }
    handlePending(cmd, parts) {
        let p = this.pending, core = (parts[0] || "").toLowerCase();
        if (p.kind === "choice") {
            let ans = String(cmd).trim().toLowerCase();
            if (ans === "") ans = p.def ? "y" : "n";
            if (ans !== "y" && ans !== "yes" && ans !== "n" && ans !== "no") {
                this.log("Answer y or n (Esc cancels).   " + (p.def ? "[Y/n]" : "[y/N]"));
                return;
            }
            this.pending = null;
            try { p.onAnswer(ans === "y" || ans === "yes"); } catch (e) { ErrLog.note("Terminal.handlePending:23520", e); this.err("[!] " + e.message); }
            return;
        }
        if (p.kind === "typed") {
            this.pending = null;
            if (String(cmd).trim().toLowerCase() === p.word) { try { p.onYes(); } catch (e) { ErrLog.note("Terminal.handlePending:23525", e); this.err("[!] " + e.message); } }
            else this.log("[*] Cancelled. Nothing was changed.");
            return;
        }
        if (p.kind === "yn") {
            let ans = String(cmd).trim().toLowerCase();
            if (ans === "y" || ans === "yes" || ans === "") {
                this.pending = null;
                try { p.onYes(); } catch (e) { ErrLog.note("Terminal.handlePending:23533", e); this.log("[!] " + e.message); }
            } else if (ans === "n" || ans === "no" || ans === "cancel") {
                this.pending = null;
                this.log("[*] Cancelled.");
            } else this.log("Please answer y or n (Esc cancels the question).   Continue? [y/N]");
            return;
        }
        if (p.kind === "confirm") {
            let ans = cmd.toLowerCase();
            if (ans === "y" || ans === "yes") {
                AsciiCfg.set("custom", p.path);
                this.pending = null;
                this.log("[OK] Custom ASCII set: " + p.path, "    Preview it with: neofetch");
            } else if (ans === "n" || ans === "no" || ans === "cancel") {
                this.pending = null;
                this.log("[*] Cancelled. ASCII unchanged.");
            } else this.log("Answer y or N.   Continue? [y/N]");
            return;
        }
        if (core === "cancel" || core === "exit" || core === "quit" || core === "q") { this.pending = null; this.log("[*] Cancelled. ASCII unchanged."); return; }
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.handlePending:23554", e); this.pending = null; this.log("[!] File access is unavailable here."); return; }
        let isAbs = (s) => /^[A-Za-z]:/.test(s) || /^\\\\/.test(s);
        if (core === "pwd") this.log("[cwd] " + p.cwd);
        else if (core === "ls" || core === "dir") { if (this.fsAllow(p.cwd, "r", "browse")) this.listDir(fso, p.cwd); }
        else if (core === "cd") {
            let t = parts.slice(1).join(" ").trim();
            if (!t) { this.log("[cwd] " + p.cwd); return; }
            if (/^[A-Za-z]:$/.test(t)) t += "\\";
            let target = "";
            try { target = fso.GetAbsolutePathName(isAbs(t) ? t : p.cwd + "\\" + t); } catch (e) { ErrLog.note("Terminal.handlePending:23563", e); }
            if (target && fso.FolderExists(target)) { if (!this.fsAllow(target, "r", "browse")) return; p.cwd = target; this.log("[cwd] " + target); }
            else this.log("[!] No such folder: " + (target || t));
        } else {
            let f = cmd.replace(/^"|"$/g, "");
            let path = "";
            try { path = fso.GetAbsolutePathName(isAbs(f) ? f : p.cwd + "\\" + f); } catch (e) { ErrLog.note("Terminal.handlePending:23569", e); }
            if (art1Ext(path) !== "txt") { this.log("[!] Pick a .txt file (or: ls, cd <folder>, cancel)."); return; }
            if (!fso.FileExists(path)) { this.log("[!] File not found: " + path); return; }
            this.askCustomConfirm(path);
        }
    }
    profileSave(parts) {
        let t = (parts[2] || "").toLowerCase().replace(/^f2k-/, "");
        if (["art1", "art2", "ascii", "colors", "bgart", "bg", "spectrum", "all"].indexOf(t) < 0) { this.log('Usage: profile --save <art1|art2|ascii|colors|bgart|spectrum|all> ["Profile Name"]'); return; }
        if (t === "bg") t = "bgart";
        let name = parts.slice(3).join(" ").trim();
        let existing = name ? Profiles.find(name) : null;
        if (!name) name = Profiles.nextDefaultName();
        if (!existing && Profiles.list.length >= 30) { this.log("[!] 30 profiles is the limit. Delete one first: profile delete \"name\""); return; }
        let slots = t === "all" ? ["ascii", "art1", "art2", "colors", "bgArt", "spectrum"] : [t === "bgart" ? "bgArt" : t];
        let saved = [], skipped = [], data = {};
        slots.forEach(s => {
            let v = s === "ascii" ? snapAscii() : (s === "colors" ? snapColours() : (s === "bgArt" ? BgArt.snapshot() : (s === "spectrum" ? mainApp.spectrumPanel.snapshot() : snapArt(s === "art1" ? 1 : 2))));
            if (v) { data[s] = v; saved.push(s); } else skipped.push(s);
        });
        if (!saved.length) { this.log("[!] Nothing to save: f2k-" + skipped.join(", f2k-") + " has no image loaded."); return; }
        let p = existing || { name: name, ascii: null, art1: null, art2: null, theme: "Dark" };
        saved.forEach(s => { p[s] = data[s]; });
        p.theme = AppState.themeMode;
        if (!existing) Profiles.list.push(p);
        Profiles.save();
        this.log("[OK] " + (existing ? "Updated" : "Created") + ' profile "' + p.name + '": ' + saved.join(", ") + " (theme " + p.theme + ").");
        if (skipped.length) this.log("[~] Skipped " + skipped.join(", ") + " (no image loaded).");
    } // this was so hard to do.................................................................................. i just verified it completely works!!!!!! more to come (won't update this instantly after new skin features) (will try to study other f2k skins that might have some profile save files!)
    profileList() {
        let base = (s) => String(s).replace(/^.*[\\\/]/, "");
        let ascii = (a) => a ? a.style + (a.style === "custom" && a.customPath ? " (" + base(a.customPath) + ")" : "") : "-";
        let art = (s, slot2) => s ? base(s.path) + " | " + s.mode + " | opacity " + Number(s.opacity).toFixed(2) +
                                    (s.on === false ? " | hidden" : "") + (slot2 && typeof s.bgOpacity === "number" ? " | bg " + s.bgOpacity.toFixed(2) : "") : "-";
        this.log("[*] Current: ascii " + AsciiCfg.style + " | theme " + AppState.themeMode);
        if (!Profiles.list.length) { this.log('No profiles yet. Save one: profile --save <art1|art2|ascii|all> "Name"'); return; }
        this.log("[*] Saved profiles (" + Profiles.list.length + "):");
        Profiles.list.forEach((p, i) => {
            this.log((i + 1) + ". " + p.name + "   [" + (p.theme === "Light" ? "Light" : "Dark") + "]",
                     "     ascii : " + ascii(p.ascii),
                     "     art1  : " + art(p.art1, false),
                     "     art2  : " + art(p.art2, true),
                     "     colors: " + coloursSummary(p.colors));
        });
    }
    profileLoad(parts) {
        let name = parts.slice(2).join(" ").trim();
        if (!name) { this.log('Usage: profile load "Profile Name"'); return; }
        let p = Profiles.find(name);
        if (!p) { this.log('[!] No profile named "' + name + '". See: profile list'); return; }
        let did = [];
        if (p.colors) { ThemeCustom.restore(p.colors); did.push("colors"); }
        else if (hasOwn(p, "colors")) ThemeCustom.restore({});
        if (p.ascii && ASCII_STYLES.indexOf(p.ascii.style) >= 0) {
            AsciiCfg.set(p.ascii.style, permReadOk(p.ascii.customPath) ? p.ascii.customPath : "");
            AsciiCfg.setAnim(p.ascii.anim, p.ascii.speed);
            syncAsciiTimer();
            did.push("ascii");
        }
        if (p.art1) {
            if (permReadOk(p.art1.path) && Art1.restoreFrom(p.art1)) did.push("art1"); else this.log("[!] f2k-art1 image is missing: " + p.art1.path);
            if (typeof p.art1.strip === "boolean") mainApp.left.setStrip(p.art1.strip);
        } else if (hasOwn(p, "art1")) Art1.clear();
        if (p.art2) {
            if (permReadOk(p.art2.path) && Art2.restoreFrom(p.art2)) did.push("art2"); else this.log("[!] f2k-art2 image is missing: " + p.art2.path);
            if (typeof p.art2.bgOpacity === "number") {
                AppState.termOpacity = ART1_clampNum(p.art2.bgOpacity, 0, 1, 0.94);
                window.SetProperty("Term.Opacity", AppState.termOpacity);
            }
        } else if (hasOwn(p, "art2")) Art2.clear();
        if (p.bgArt && BgArt.restoreFrom(p.bgArt)) did.push("bgArt");
        else if (hasOwn(p, "bgArt")) BgArt.reset();
        try { if (p.spectrum && mainApp.spectrumPanel.restoreFrom(p.spectrum)) did.push("spectrum"); } catch (e) { ErrLog.note("Terminal.profileLoad:23641", e); }
        if (p.theme === "Light" || p.theme === "Dark") {
            AppState.themeMode = p.theme;
            window.SetProperty("Theme.Mode", p.theme);
            AppState.colors = THEMES[p.theme];
        }
        this.log('[OK] Loaded "' + p.name + '": ' + (did.length ? did.join(", ") + ", " : "") + "theme " + AppState.themeMode + ".");
        invalidateTermBackdrop();
        Paint.all();
    }
    profileDelete(parts) {
        let name = parts.slice(2).join(" ").trim();
        if (!name) { this.log('Usage: profile delete "Profile Name"'); return; }
        let p = Profiles.find(name);
        if (!p) { this.log('[!] No profile named "' + name + '".'); return; }
        Profiles.list.splice(Profiles.list.indexOf(p), 1);
        Profiles.save();
        this.log('[OK] Deleted profile "' + p.name + '".');
    }

    exportAsciiArt(spec, force) { 
        let lines = AsciiUI.artLines(), fso;
        if (!lines || !lines.length) { this.log("[!] Nothing to export: the custom art file is missing or empty.", "    Pick one first with Import art, or: profile --ascii set custom <file>"); return; }
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.exportAsciiArt:23650", e); this.log("[!] File access is unavailable here."); return; }
        let d = new Date(), pad = n => (n < 10 ? "0" : "") + n;
        let name = AsciiCfg.style + "-" + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + "-" + pad(d.getHours()) + pad(d.getMinutes()) + pad(d.getSeconds()) + ".txt";
        let p = spec ? this.fsResolve(String(spec).replace(/^"|"$/g, "")) : toWinPath("$HOME/.config/f2k-art/" + name);
        try { if (fso.FolderExists(p)) p += "\\" + name; } catch (e) { ErrLog.note("Terminal.exportAsciiArt:23651", e); }
        if (!/\.txt$/i.test(p)) p += ".txt";
        if (!this.fsAllow(p, "w", "ascii export")) return;
        try {
            if (fso.FileExists(p) && !force) { this.log("[!] File exists: " + p, "    Add --force to overwrite it."); return; }
            fsoMkdirP(fso, fso.GetParentFolderName(p));
            writeTextFile(p, lines.join("\r\n") + "\r\n", true);
            this.log("[OK] ASCII art exported -> " + p, "    Load it back with: profile --ascii set custom \"" + p + "\"   (or Import art in the drawer)");
        } catch (e) { ErrLog.note("Terminal.exportAsciiArt:23653", e); this.log("[!] Export failed: " + e.message); }
    }
    profileExport(parts) {
        let o = unixArgs(parts.slice(2)), spec = o.rest.join(" ").trim(), fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.profileExport:23663", e); this.log("[!] File access is unavailable here."); return; }
        let p = spec ? this.fsResolve(spec) : toWinPath("$HOME/.config/f2k-shrine.json");
        try { if (fso.FolderExists(p)) p += "\\f2k-shrine.json"; } catch (e) { ErrLog.note("Terminal.profileExport:23665", e); }
        if (!this.fsAllow(p, "w", "profile export")) return;
        if (!/\.json$/i.test(p)) p += ".json";
        try {
            if (fso.FileExists(p) && !o.flags.force) { this.log("[!] File exists: " + p, "    Add --force to overwrite it."); return; }
            fsoMkdirP(fso, fso.GetParentFolderName(p));
            writeTextFile(p, JSON.stringify(collectSettings(), null, 2), true);
            this.log("[OK] Settings exported -> " + p, "    Includes theme, colours, text sizes, ascii, art1/2/3, scroll, dsp, radio, and all profiles.");
        } catch (e) { ErrLog.note("Terminal.profileExport:23673", e); this.log("[!] Export failed: " + e.message); }
    }
    profileImport(parts) {
        let o = unixArgs(parts.slice(2)), spec = o.rest.join(" ").trim(), fso;
        if (!spec) { this.log("Usage: profile import <file.json> [--replace]", "    --replace swaps your saved profiles for the file's; the default merges by name."); return; }
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.profileImport:23678", e); this.log("[!] File access is unavailable here."); return; }
        let p = this.fsResolve(spec);
        if (!/\.json$/i.test(p) && !fso.FileExists(p)) p += ".json";
        if (!this.fsAllow(p, "r", "profile import")) return;
        try {
            if (!fso.FileExists(p)) { this.log("[!] File not found: " + p); return; }
            if (fso.GetFile(p).Size > 1048576) { this.log("[!] That file is over 1 MB, refusing to read it."); return; }
            let obj; try { obj = JSON.parse(readTextUtf8(p)); } catch (e) { ErrLog.note("Terminal.profileImport:23685", e); this.log("[!] Not valid JSON: " + e.message); return; }
            if (!obj || obj.format !== SETTINGS_FORMAT) { this.log("[!] That is not a " + SETTINGS_FORMAT + " file."); return; }
            let did = applySettings(obj, !!o.flags.replace);
            this.log("[OK] Imported from " + p, "    Applied: " + (did.length ? did.join(", ") : "nothing"));
        } catch (e) { ErrLog.note("Terminal.profileImport:23689", e); this.log("[!] Import failed: " + e.message); }
    }
	
	    cmdArtScrape(parts) {
        let o = unixArgs(parts.slice(1), ["limit", "scope"]), f = o.flags;
        if (f.h || f.help) { this.printHelp("artscrape"); return; }
        if (ArtScrape.busy) { this.err("[!] artscrape: already running, wait for it to finish."); return; }
        if (typeof utils.GetAlbumArtV2 !== "function") { this.err("[!] artscrape: this Spider Monkey Panel build has no utils.GetAlbumArtV2."); return; }
        let items = null;
        if (f.now) {
            let h = fb.IsPlaying ? fb.GetNowPlaying() : null;
            if (!h) { this.log("Nothing is playing."); return; }
            items = fb.CreateHandleList(); items.Add(h);
        } else {
            let scope = String(o.opts.scope || "playlist").toLowerCase();
            if (scope === "library") scope = "f2k";
            items = scopeItems(scope);
            if (!items || !items.Count) { this.err("[!] artscrape: no tracks in scope (" + scope + ")."); return; }
        }
        let limit = parseInt(o.opts.limit || "40", 10);
        if (isNaN(limit) || limit < 1) limit = 40;
        limit = Math.min(500, limit);
        this.log("[*] Checking which albums have no cover...");
        let todo = ArtScrape.scan(items, limit, !!f.retry);
        if (!todo.length) { this.log("[OK] Nothing to fetch: every album in scope has art, or was already tried (add --retry)."); return; }
        this.log("    " + todo.length + " album(s) without a cover, for example:");
        todo.slice(0, 5).forEach(t => this.log("      " + (t.artist || "?") + " - " + t.album));
        { let miss = psHelperMissing("art-scrape.ps1"); if (miss) { this.err("[!] " + miss); return; } } this.ask(!!(f.y || f.yes), "Search the internet (iTunes) for  " + todo.length + " cover(s) and save them in " + ArtScrape.dir() + "?", () => {
            ArtScrape.busy = true;
            this.log("[*] Downloading in the background, you can keep using the player...");
            ArtScrape.run(todo, (err, res) => {
                ArtScrape.busy = false;
                if (err) this.log("[!] artscrape: " + err);
                else {
                    let m = /(\d+)\s+(\d+)/.exec(res || "");
                    this.log("[OK] Saved " + (m ? m[1] : "?") + " cover(s), " + (m ? m[2] : "?") + " not found.");
                }
                ArtScrape.refresh();
                this._userScrolled = false;
                Paint.all();
            });
        });
    }
	
    cmdQTest(parts) {
        let t = parts.slice(1).join(" "), q = buildSearchQuery(t);
        this.log("query: " + q);
        try { let r = fb.GetQueryItems(fb.GetLibraryItems(), q); this.log("matches: " + r.Count); }
        catch (e) { ErrLog.note("Terminal.cmdQTest:23737", e); this.log("[!] foobar2000 says: " + e.message); }
    }
    cmdLibTime() {
        let pc = plman.ActivePlaylist;
        if (pc < 0) { this.err("No active playlist."); return; }
        let t0 = Date.now();
        let lib = fb.GetLibraryItems();
        let t1 = Date.now();
        mainApp.center.updateList();
        let t2 = Date.now();
        this.log("[libtime] library tracks : " + (lib ? fmtInt(lib.Count) : "?"),
                 "[libtime] GetLibraryItems : " + (t1 - t0) + " ms",
                 "[libtime] list rebuild    : " + (t2 - t1) + " ms   (playlist: " + plman.GetPlaylistName(pc) + ", " + plman.PlaylistItemCount(pc) + " tracks, tab " + AppState.viewMode + ")");
    }
	
    cmdArtPreload(parts) {
        let o = unixArgs(parts.slice(1), ["scope", "limit"]);
        let sub = String(o.rest[0] || "status").toLowerCase();
        if (sub === "stop" || sub === "off") { Preload.stop(); this.log("[OK] artpreload stopped."); return; }
        if (sub === "status") { this.log(Preload.statusText()); return; }
        if (sub === "auto") {
            let v = String(o.rest[1] || "").toLowerCase();
            if (v !== "on" && v !== "off") { this.log("artpreload at startup: " + (Preload.autoOn ? "on" : "off"), "Usage: artpreload auto <on|off>"); return; }
            Preload.setAuto(v === "on");
            this.log("[OK] artpreload at startup: " + v + ".");
            return;
        }
        if (sub === "now" || sub === "on" || sub === "start") {
            let scope = String(o.opts.scope || "playlist").toLowerCase();
            if (scope === "library") scope = "f2k";
            if (scope !== "playlist" && scope !== "f2k") { this.err("Usage: artpreload [now|stop|status] [--scope=playlist|f2k] [--limit=N]"); return; }
            let items = scopeItems(scope);
            if (!items || !items.Count) { this.err("[!] artpreload: no tracks in scope (" + scope + ")."); return; }
            let limit = parseInt(o.opts.limit || "0", 10) || 0;
            if (!Preload.start(items, scope, limit)) { this.err("[!] artpreload: timers are not available."); return; }
            this.log("[OK] artpreload started on " + scope + " (" + items.Count + " tracks). It waits while you scroll or the terminal is open.",
                     "     Check: artpreload status    Stop: artpreload stop");
            return;
        }
        this.err("Usage: artpreload [now|stop|status] [--scope=playlist|f2k] [--limit=N]");
    }
    cmdAlbumView(parts) {
        let a = String(parts[1] || "").toLowerCase();
        if (a === "open" || a === "list") AlbumView.set(false);
        else if (a === "expand" || a === "panel") AlbumView.set(true);
        else if (a === "toggle") AlbumView.set(!AlbumView.expand);
        else if (a) { this.err("Usage: albumview [open|expand|toggle]"); return; }
        mainApp.center.exp = null;
        this.log("[OK] Album click: " + (AlbumView.expand ? "popup panel (old)" : "open song list (default)"),
                 "     Usage: albumview open | expand | toggle");
        Paint.all();
    }
    cmdQueue(parts) {
        let sub = String(parts[1] || "list").toLowerCase(), arg = parts[2];
        let name = h => { let a = "", t = ""; try { a = TF.artist.EvalWithMetadb(h); t = TF.title.EvalWithMetadb(h); } catch (e) { ErrLog.note("Terminal.name:23791", e); } return (a ? a + " - " : "") + (t || String(h.Path || "?")); };
        if (sub === "list" || sub === "ls" || sub === "status") {
            QueueMgr.settle();
            let q = QueueMgr.items();
            if (!q.length) { this.log("[*] Up Next is empty. Select tracks and type: queue add   (or: queue next)"); return; }
            this.log("[*] Up Next (" + q.length + "):");
            q.forEach((h, i) => this.log("  " + String(i + 1).padStart(3) + "  " + name(h)));
            return;
        }
        if (sub === "add" || sub === "next") {
            let rows = [];
            try { rows = mainApp.center.selectedRows(); } catch (e) { ErrLog.note("Terminal.cmdQueue:23802", e); }
            if (!rows.length) { this.err("[!] queue: select some tracks in the track list first."); return; }
            let hl = fb.CreateHandleList();
            rows.forEach(r => hl.Add(r.handle));
            let n = QueueMgr.add(hl, sub === "next");
            this.log("[OK] " + (sub === "next" ? "Playing next: " : "Queued ") + n + " track(s). Up Next length: " + QueueMgr.n);
            return;
        }
        if (sub === "remove" || sub === "rm") {
            let n = parseInt(arg, 10), len = QueueMgr.items().length;
            if (!(n >= 1 && n <= len)) { this.err("Usage: queue remove <1.." + len + ">"); return; }
            let gone = QueueMgr.removeAt(n - 1);
            this.log("[OK] Removed #" + n + ": " + (gone ? name(gone) : "?"));
            return;
        }
        if (sub === "clear" || sub === "flush") { QueueMgr.clear(); this.log("[OK] Up Next cleared."); return; }
        if (sub === "open" || sub === "show" || sub === "view") { openQueue(); this.log("[OK] Up Next toggled. Close the terminal to see it."); return; }
        this.err("Usage: queue [list | add | next | remove <N> | clear | open]");
    }
    cmdColumns(parts) {
        let sub = String(parts[1] || "list").toLowerCase(), arg = String(parts[2] || "").toLowerCase();
        let id = { duration: "len", length: "len", time: "len", artists: "artist", albums: "album" }[sub] || sub;
        let C = mainApp.center, usage = "Usage: columns [list] | columns <artist|album|year|genre|duration> [on|off] | columns reset";
        let state = () => Object.keys(ListCols.on).map(k => (ListCols.on[k] ? "[x] " : "[ ] ") + COL_BY_ID[k].label.toLowerCase()).join("   ");
        let apply = () => { C.updateList(); Paint.all(); };
        if (sub === "list" || sub === "status") { this.log("[*] Track list columns:  title (always)   " + state(), usage); return; }
        if (sub === "reset") { ListCols.reset(); if (C.sortCol && ListCols.on[C.sortCol] === false) C.resetSort(); apply(); this.log("[OK] Columns reset.  " + state()); return; }
        if (!hasOwn(ListCols.on, id)) { this.err(usage); return; }
        let v = (arg === "on" || arg === "show") ? true : ((arg === "off" || arg === "hide") ? false : !ListCols.on[id]);
        ListCols.set(id, v);
        if (!v && C.sortCol === id) C.resetSort();
        apply();
        this.log("[OK] " + COL_BY_ID[id].label + " column " + (v ? "shown" : "hidden") + ".  Right-click the list header for a menu.");
    }
    cmdLrc(parts) {
        let sub = String(parts[1] || "status").toLowerCase(), arg = parts[2], L = Lyrics;
        if (sub === "help" || sub === "-h" || sub === "--help") { this.printHelp("lrc"); return; }
        if (sub === "show" || sub === "open") {
            mainApp.left.bottomMode = "lyrics"; window.SetProperty("Bottom.Mode", "lyrics");
            L.sync(); mainApp.left.repaintBottom();
            this.log("[OK] Lyrics panel is on. Press Back to see it.");
            return;
        }
        if (sub === "stop" || sub === "cancel") { if (L.fetching) { L._abort = true; this.log("[*] Cancelling lyrics batch..."); } else this.log("[*] No lyrics batch is running."); return; }
        if (sub === "reload") { L.load(); this.log("[OK] Lyrics reloaded: " + (L.source || "none found")); return; } if (sub === "delete" || sub === "del" || sub === "rm") { if (!fb.IsPlaying) { this.err("[!] lrc: nothing is playing."); return; } let np = fb.GetNowPlaying(), fso = art1Fso(), found = []; L.candidates(np).forEach(p => { try { if (fso.FileExists(p)) found.push(p); } catch (e) { ErrLog.note("Terminal.cmdLrc:23846", e); } }); if (!found.length) { this.log("[*] No .lrc file found for this track (lyrics inside the file's tags can't be deleted here)."); return; } this.ask(parts.indexOf("-y") >= 0, "Delete " + found.length + " lyrics file(s) for this track?", () => { found.forEach(p => { if (!this.fsAllow(p, "w", "lrc")) return; try { fso.DeleteFile(p, true); this.log("[OK] Deleted " + p); } catch (e) { ErrLog.note("Terminal.cmdLrc:23846", e); this.err("[!] " + e.message); } }); L.load(); Paint.all(); }); return; }																																																					// NAUI BICHAMHAN MOSEUBEUL AMUDO BOJI ANASSEUMYEOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOOON
        if (sub === "offset") {
            if (arg === undefined) { this.log("manual offset: " + L.adj + " ms", "Usage: lrc offset <+N|-N|0>   +N = lyrics appear N ms EARLIER, -N = LATER, 0 = reset"); return; }
            if (String(arg).toLowerCase() === "save") {
                if (!L.path) { this.err("[!] lrc: these lyrics come from the embedded tag, there is no .lrc file to save into."); return; }
                if (!this.fsAllow(L.path, "w", "lrc")) return;
                let r = L.saveOffset();
                if (!r.ok) { this.err("[!] lrc: " + r.error); return; }
                this.log("[OK] saved [offset:" + r.total + "] into " + r.path);
                mainApp.left.repaintBottom();
                return;
            }
            if (arg === "0") L.adj = 0;
            else if (/^[+-]\d+$/.test(arg)) L.adj = Math.max(-600000, Math.min(600000, L.adj + parseInt(arg, 10)));
            else { this.err("Usage: lrc offset <+N|-N|0>   (milliseconds, e.g. lrc offset -300)"); return; }
            this.log("[OK] manual offset " + L.adj + " ms");
            mainApp.left.repaintBottom();
            return;
        }
        if (sub === "import") {
            let spec = parts.slice(2).join(" ").trim();
            if (!spec) { this.err("Usage: lrc import <file.lrc|file.txt>"); return; }
            if (!fb.IsPlaying) { this.err("[!] lrc: play the track first, the lyrics are saved under its name."); return; }
            let src = this.fsResolve(spec), fso = art1Fso();
            if (!this.fsAllow(src, "r", "lrc")) return;
            try {
                if (!fso.FileExists(src)) { this.err("[!] lrc: file not found: " + src); return; }
                if (fso.GetFile(src).Size > 524288) { this.err("[!] lrc: file is over 512 KB."); return; }
            } catch (e) { ErrLog.note("Terminal.cmdLrc:23874", e); this.err("[!] lrc: " + e.message); return; }
            let txt = readTextUtf8(src);
            if (txt === null) { this.err("[!] lrc: could not read that file."); return; }
            let dst = L.dirs()[0] + "\\" + L.libName(fb.GetNowPlaying());
            if (!this.fsAllow(dst, "w", "lrc")) return;
            try { fsoMkdirP(fso, L.dirs()[0]); writeTextFile(dst, txt, true); } catch (e) { ErrLog.note("Terminal.cmdLrc:23879", e); this.err("[!] lrc: " + e.message); return; }
            L.load();
            this.log("[OK] Lyrics saved as " + dst);
            return;
        }
        if (sub === "fetch" || sub === "download" || sub === "scrape") {
            let force = parts.indexOf("--force") >= 0 || parts.indexOf("-f") >= 0;
            if (!force && fb.IsPlaying && (L.lines.length || L.plain.length)) { this.log("[*] This track already has lyrics (" + L.source + "). Use: lrc fetch --force"); return; }
            L.fetchOnline(m => this.log(m));
            return;
        }
        if (sub === "lead") {
            if (arg === undefined) { this.log("lyrics click lead: " + L.lead + " ms", "Usage: lrc lead <0-300>"); return; }
            let n = parseInt(arg, 10);
            if (isNaN(n) || n < 0 || n > 300) { this.err("Usage: lrc lead <0-300>   (milliseconds)"); return; }																																								// YOU HAD MY HEARTTTTTTT AT LEAST FOR THE MOST PAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAART, CUS EVERYBODY'S GOTAT DIE SOMETIME!!!!!! WE FELL APART, LET'S MAKE A NEW STARTTTTT
            L.setLead(n); this.log("[OK] lead = " + L.lead + " ms");
            return;
        }
        if (sub === "auto") {
            let v = String(arg || "").toLowerCase();
            if (v !== "on" && v !== "off") { this.log("Auto-download lyrics: " + (L.auto ? "on" : "off"), "Usage: lrc auto <on|off>   (sends artist/title/album to lrclib.net)"); return; }
            L.auto = v === "on"; window.SetProperty("Lyrics.Auto", L.auto);
            this.log("[OK] Auto-download " + v + ".");
            return;
        }
		if (sub === "batch" || sub === "mass" || sub === "fetchall") {
			let o = unixArgs(parts.slice(2), ["scope", "limit"]);
			let scope = String(o.opts.scope || o.rest[0] || "").toLowerCase();
			if (!scope) {
				if (o.flags.album || o.flags.a) scope = "album";
				else if (o.flags.library || o.flags.l || o.flags.all) scope = "library";
				else scope = "song";
			}
			if (["song", "album", "library"].indexOf(scope) < 0) {
				this.err("Usage: lrc batch [song|album|library]   (also: --scope=…  --limit=N  --force)");
				return;
			}
			if (L.fetching) { this.err("[!] lrc: a download is already running."); return; }
			let limit = parseInt(o.opts.limit || "0", 10) || 0;
			let force = !!(o.flags.force || o.flags.f);
			let start = () => {
				this.log("[*] Fetching lyrics (" + scope + (limit ? ", limit " + limit : "") + (force ? ", overwrite" : "") + ")…");
				L.fetchBatch(scope, { limit: limit, force: force },
					(m) => this.log(m),
					(r) => { this.log(r); this._userScrolled = false; Paint.all(); });
			};
			if (scope === "library" && !force) {
				let n = fb.GetLibraryItems().Count;
				if (n > 500) {
					{ let miss = psHelperMissing("lrc-fetch.ps1"); if (miss) { this.err("[!] " + miss); return; } } this.ask(false, "Fetch lyrics for the entire library (" + n + " tracks)? This will take a while.", start);																																																																// BLUEEEEEEEE ORCHIDS BLOOOOOOOOOOOOOOOOOOOM THROUGH THE CITY STREETS AT NIGHT!!!!!!!!!!!!!!!!!!!!!!!!!! into STAAAAAAARLIGHT WE FADE OUT; THERE'S NO TEARS, NO CELEBRATION!!!!!!!!!!!!!!!!!!!!!!!! FROM UP ABOVE THE MOON SHE'S BATHED IN BURNING NEON LIGHTS AS THE STARLIGHT JUST FADES OUT, THERE'S NO TEARS, NO CELEBRATIOMNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNNN
					return;
				}
			}
			start();
			return;
		}
        if (sub === "note") {
            let N = LrcNote, names = { panel: "panel", f2k: "fcon", skin: "skin", term: "term", terminal: "term" };
            let w = String(arg || "").toLowerCase(), v = String(parts[3] || "").toLowerCase();
            let show = () => this.log("[*] 'looked for' message:  panel " + (N.panel ? "on" : "off") + " | f2k console " + (N.fcon ? "on" : "off") + " | skin log " + (N.skin ? "on" : "off") + " | terminal " + (N.term ? "on" : "off"));
            if (!w) { show(); this.log("Usage: lrc note <panel|f2k|skin|term|all> <on|off>"); return; }
            if ((v !== "on" && v !== "off") || (w !== "all" && !hasOwn(names, w))) { this.err("Usage: lrc note <panel|f2k|skin|term|all> <on|off>"); return; }
            if (w === "all") ["panel", "fcon", "skin", "term"].forEach(k => { N[k] = v === "on"; });
            else N[names[w]] = v === "on";
            N.save(); show(); mainApp.left.repaintBottom();
            return;
        }
        if (sub === "status") {
            if (!fb.IsPlaying) { this.log("Nothing is playing."); return; }
            if (!L.lines.length && !L.plain.length) { this.log("No lyrics for this track.", "    Put <song>.lrc beside the file, or: lrc import <file>"); return; }
            this.log("source : " + L.source,
                     "type   : " + (L.synced ? "synced LRC, " + L.lines.length + " lines" : "plain text, " + L.plain.length + " lines (no timestamps)"),
                     "offset : " + L.offset + " ms (file), " + L.adj + " ms (manual)");
            return;
        }
        this.err("Usage: lrc [status|show|reload|offset <+N|-N|0>|import <file>]   (help lrc)");
    }

    cmdChmod(parts) {
        let args = parts.slice(1), rec = false, verbose = false, changes = false, i = 0;
        for (; i < args.length; i++) {
            let t = args[i];
            if (t === "--") { i++; break; }
            if (t === "--recursive") rec = true;
            else if (t === "--verbose") verbose = true;
            else if (t === "--changes") changes = true;
            else if (/^-[Rvcf]+$/.test(t)) { if (t.indexOf("R") >= 0) rec = true; if (t.indexOf("v") >= 0) verbose = true; if (t.indexOf("c") >= 0) changes = true; }
            else break;
        }
        let mode = args[i], files = args.slice(i + 1);
        if (!mode || !files.length) { this.printHelp("chmod"); return; }
        if (chmodApply(mode, 420, false) === null) { this.err("chmod: invalid mode: '" + mode + "'"); return; }
        let fso;
        try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.cmdChmod:23972", e); this.err("[!] File access is unavailable here."); return; }
        let noted = false, count = 0, CAP = 5000;
        let one = (p, dir) => {
            if (count++ > CAP) return;
            let it;
            try { it = dir ? fso.GetFolder(p) : fso.GetFile(p); } catch (e) { ErrLog.note("Terminal.one:23977", e); this.err("chmod: cannot access '" + p + "'"); return; }
            let attr = it.Attributes, cur = modeBitsOf(it.Name, dir, attr), want = chmodApply(mode, cur, dir);
            let na = ((want >> 7) & 1) ? (attr & ~1) : (attr | 1), got = modeBitsOf(it.Name, dir, na);
            if (na !== attr) {
                try { it.Attributes = na; } catch (e) { ErrLog.note("Terminal.one:23981", e); this.err("chmod: changing permissions of '" + p + "': " + e.message); return; }
            }
            if (got !== want && !noted) {
                noted = true;
                this.warn("[~] chmod: Windows keeps ONE flag (owner write = read-only attribute). r, x, and group/other bits are accepted but not stored.");
            }
            if (verbose || (changes && na !== attr)) this.log("mode of '" + p + "' " + (na !== attr ? "changed from " + modeOct(cur) + " (" + modeRwx(cur) + ") to " : "retained as ") + modeOct(got) + " (" + modeRwx(got) + ")");
            if (dir && rec) {
                try {
                    let f = fso.GetFolder(p);
                    for (let e = new Enumerator(f.SubFolders); !e.atEnd(); e.moveNext()) one(e.item().Path, true);
                    for (let e2 = new Enumerator(f.Files); !e2.atEnd(); e2.moveNext()) one(e2.item().Path, false);
                } catch (e) { ErrLog.note("Terminal.one:23993", e); }
            }
        };
        files.forEach(spec => {
            let p = this.fsResolve(spec);
            if (!this.fsAllow(p, "w", "chmod")) return;
            try {
                if (fso.FolderExists(p)) {
                    if (rec && Perm.treeHasReparse(p)) { this.err("[!] chmod: refusing, '" + p + "' contains a junction/symlink."); return; }
                    one(p, true);
                } else if (fso.FileExists(p)) one(p, false);
                else this.err("chmod: cannot access '" + spec + "': No such file or directory");
            } catch (e) { ErrLog.note("Terminal.cmdChmod:24005", e); this.err("chmod: " + e.message); }
        });
        if (count > CAP) this.err("[!] chmod: stopped after " + CAP + " items.");
    }

    cmdYemkApi(parts) {
        let o = unixArgs(parts.slice(1), ["port", "token", "permtoken", "timeout", "data", "file", "header", "type"]);
        let sub = (o.rest[0] || "").toLowerCase(), a = o.rest.slice(1), f = o.flags, skip = !!(f.y || f.yes);
        if (!sub || sub === "help" || f.h || f.help) { this.printHelp("yemk-api"); return; }
        let timeout = Math.round(ART1_clampNum(o.opts.timeout, 1, 30, 5));
        let headers = [].concat(o.multi && o.multi.header ? o.multi.header : (o.opts.header ? [o.opts.header] : []))
            .reduce((acc, s) => acc.concat(String(s).split("||")), []).map(s => s.trim()).filter(Boolean).slice(0, 8);
        if (sub === "serve" || sub === "start") { this.apiServe(o); return; } if (sub === "stop") { this.serverRunningAsync("api", (pid) => { if (!pid) { this.log("[*] No yemk-api server running."); YemkApi.stop(); Paint.all(); return; } runCmdCaptureAsync("taskkill /F /T /PID " + pid, () => { try { art1Fso().DeleteFile(this.serverPidFile("api"), true); } catch (e) { ErrLog.note("Terminal.cmdYemkApi:24017", e); } YemkApi.stop(); this.log("[OK] yemk-api server stopped."); Paint.all(); }); }); return; } if (sub === "status") { this.serverRunningAsync("api", (pid) => { this.log(pid ? "[*] yemk-api server: running (pid " + pid + ")" : "[*] yemk-api server: not running."); Paint.all(); }); return; }
        if (sub === "get" || sub === "post") {
            let url = a[0] || "";
            if (!/^https?:\/\/[^\s"'<>]+$/i.test(url)) { this.err("Usage: yemk-api " + sub + " <http(s)://url> [--timeout=S]" + (sub === "post" ? " [--data=TEXT | --file=PATH] [--type=MIME]" : "") + ' [--header="Name: value"] [-y]'); return; }
            let body = "";
            if (sub === "post") {
                if (o.opts.file) {
                    let p = this.fsResolve(o.opts.file);
                    if (!this.fsAllow(p, "r", "yemk-api")) return;
                    try { if (!art1Fso().FileExists(p) || art1Fso().GetFile(p).Size > 65536) { this.err("[!] --file must be an existing file up to 64 KB."); return; } } catch (e) { ErrLog.note("Terminal.cmdYemkApi:24026", e); return; }
                    body = readTextUtf8(p) || "";
                } else body = String(o.opts.data || "");
            }
            let ctype = o.opts.type ? String(o.opts.type) : (/^\s*[\{\[]/.test(body) ? "application/json" : "text/plain");
            this.apiOut({ mode: "http", url: url, method: sub === "post" ? "POST" : "GET", body: body, ctype: ctype, headers: headers, timeout: timeout },
                        "Send an HTTP " + sub.toUpperCase() + " to " + url.slice(0, 80) + "?", skip);
            return;
        }
        if (sub === "tcp" || sub === "udp") {
            let host = a[0] || "", port = parseInt(a[1], 10), msg = a.slice(2).join(" ");
            if (!/^[A-Za-z0-9.\-]{1,253}$/.test(host) || isNaN(port) || port < 1 || port > 65535 || msg.length > 1024) {
                this.err("Usage: yemk-api " + sub + " <host> <port> <message...> [--read] [--nl] [--timeout=S] [-y]"); return;
            }
            this.apiOut({ mode: sub, host: host, port: port, msg: msg, read: !!f.read, nl: !!f.nl, timeout: timeout },
                        "Send " + msg.length + " chars over " + sub.toUpperCase() + " to " + host + ":" + port + "?", skip);
            return;
        }
        if (sub === "serial") {
            if ((a[0] || "").toLowerCase() === "list") { this.apiOut({ mode: "serial-list", timeout: timeout }, "List the serial (COM) ports?", true); return; }
            let com = String(a[0] || "").toUpperCase(), baud = parseInt(a[1], 10), msg = a.slice(2).join(" ");
            if (!/^COM\d{1,3}$/.test(com) || isNaN(baud) || baud < 300 || baud > 921600 || msg.length > 1024) {
                this.err("Usage: yemk-api serial list   |   yemk-api serial <COMn> <baud> <message...> [--read] [--timeout=S] [-y]"); return;
            }
            this.apiOut({ mode: "serial", com: com, baud: baud, msg: msg, read: !!f.read, timeout: timeout }, "Send " + msg.length + " chars to " + com + " at " + baud + " baud?", skip);
            return;
        }
        this.err("Usage: yemk-api <serve|stop|status|get|post|tcp|udp|serial> ...   (help yemk-api)");
    }
    apiServe(o) {
        let f = o.flags, skip = !!(f.y || f.yes);
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        let port = parseInt(o.opts.port || "8765", 10);
        if (isNaN(port) || port < 1024 || port > 65535) { this.err("[!] --port must be 1024-65535."); return; }
        let lan = !!f.lan, bind = lan ? "lan" : "127.0.0.1";
        let tls = f["no-tls"] ? false : !!(f.tls || lan);
		if (lan && !Root.on) { this.err("[!] yemk-api: --lan permission denied."); return; }
		let givenTok = o.opts.token !== undefined ? String(o.opts.token) : null;
		if (givenTok !== null && !/^[A-Za-z0-9_.\-]{16,64}$/.test(givenTok)) {
			this.err("[!] --token must be 16-64 letters, digits or . _ -"); return;
		}

		let ptOpt = o.opts.permtoken !== undefined ? String(o.opts.permtoken) : (f.permtoken ? "1" : null);
		if (ptOpt === "0") {
			try { window.SetProperty("Api.PermToken", ""); } catch (e) { ErrLog.note("Terminal.apiServe:24070", e); }
			this.log("[*] Permanent API token cleared.");
		}
		let savedTok = "";
		if (ptOpt !== "0") {
			try { savedTok = String(window.GetProperty("Api.PermToken", "") || ""); } catch (e) { ErrLog.note("Terminal.apiServe:24075", e); }
		}

		{ if (!ApiPkg.installed()) { this.err("[!] yemk-api is not installed. Type: yemk-pkg install yemk-api"); return; } if (!ApiPkg.files.every(n => ApiPkg.get()[n])) { this.err("[!] yemk-api is not pinned yet. When you trust it, type: libpin pin"); return; } } let needRand = givenTok === null && !savedTok; // i won't run prettier for this shit (do i even have it? no :D )
		let proceed = (bytes) => {
			let token = givenTok !== null ? givenTok : (savedTok || randPass(24, bytes));
			if (ptOpt === "1" || (givenTok !== null && ptOpt === "1")) {
				try { window.SetProperty("Api.PermToken", token); } catch (e) { ErrLog.note("Terminal.proceed:24082", e); }
				this.log("[*] Saved as permanent API token.");
			}
    let go = () => this.launchApi(port, token, bind, tls);
            if (lan) {
                if (!byHand) { this.err("[!] --lan can only be typed by hand (not from scripts, pipes or $(...))."); return; }
                this.log("[!] WARNING: every device on your network can then try to control foobar2000.",
                         tls ? "    TLS is on, but still NEVER port-forward it; use a VPN." : "    The API is plain HTTP, so the token travels unencrypted. NEVER port-forward it; use a VPN.");
                this.askTyped("Start the yemk-api server on your whole network (port " + port + ")?", "expose", go);
            } else this.ask(skip, "Start the yemk-api server on 127.0.0.1:" + port + " (this computer only)?", go);
        };
        this.serverRunningAsync("api", (pid) => {
            if (pid) { this.err("[!] The yemk-api server is already running. Stop it first: yemk-api stop"); return; }
            this.portBusyAsync(port, (busy) => {
                if (busy) { this.err("[!] Port " + port + " is already in use. Pick another: --port=N"); return; }
                if (needRand) csprngBytesAsync(24, proceed); else proceed();
            });
        });
    }
    launchApi(port, token, bind, tls) { ApiPkg.verify((why) => { if (why) { this.err("[!] " + why); Paint.all(); return; } this._launchApi(port, token, bind, tls); }); } _launchApi(port, token, bind, tls) { if (tls) TlsCert.begin(); // maybe in another life i'll have a laptop with a great 1440p monitor :'D meh
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Terminal._launchApi:24103", e); this.err("[!] No file / shell access."); return; }
        try {
            let prefix = stripSlash(F2kEnv.get("PREFIX")), dir = YemkApi.dir(), pf = this.serverPidFile("api"), sf = ApiPkg.dir() + "\\api.ps1";
            if (!ApiPkg.installed()) throw new Error("yemk-api is not installed. Type: yemk-pkg install yemk-api");
            fsoMkdirP(fso, dir + "\\in"); fsoMkdirP(fso, dir + "\\out");
            [dir + "\\in", dir + "\\out"].forEach(d => {
                let old = [];
                for (let e = new Enumerator(fso.GetFolder(d).Files); !e.atEnd(); e.moveNext()) old.push(e.item().Path);
                old.forEach(p => { try { fso.DeleteFile(p, true); } catch (x) { ErrLog.note("Terminal._launchApi:24111", x); } });
            });
            try { if (fso.FileExists(pf)) fso.DeleteFile(pf, true); } catch (e) { ErrLog.note("Terminal._launchApi:24113", e); }
            let dq = s => '"' + s + '"';
            let tf = dir + "\\.token";
            writeTextFile(tf, token, true);
            let wrap = "try { $env:F2K_TOKEN = (Get-Content -LiteralPath " + psq(tf) + " -Raw -Encoding UTF8).Trim() } finally { Remove-Item -LiteralPath " + psq(tf) + " -Force -ErrorAction SilentlyContinue };\n" +
                this.honeypotEnv() + (Root.on ? "$env:F2K_ROOT='1'; " : "") + "\n" +
                "$p = Start-Process -FilePath 'powershell.exe' -PassThru -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-WindowStyle','Hidden','-File'," +
                psq(dq(sf)) + ",'-Dir'," + psq(dq(dir)) + ",'-Port','" + port + "','-Bind'," + psq(dq(bind)) + (!tls && bind !== "127.0.0.1" ? ",'-AllowPlain'" : "") + (tls ? ",'-TlsDir'," + psq(dq(TlsCert.dir())) : "") + ");\n" +
                "Set-Content -Path " + psq(pf) + " -Value $p.Id";
            let cmdLine = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand " + psEncode(wrap);
			sh.Run('cmd /c start "" /min ' + cmdLine, 0, true);
        } catch (e) { ErrLog.note("Terminal._launchApi:24124", e); this.err("[!] Could not start the server: " + e.message); return; }
        let _apiUp = (lanIp) => {
        YemkApi.start();
        let host = bind === "lan" ? (lanIp || "127.0.0.1") : "127.0.0.1";
        this.log("[OK] yemk-api is up: " + (tls ? "https" : "http") + "://" + host + ":" + port + "/v1/   (" + (bind === "lan" ? "whole local network" : "this computer only") + ")"); if (tls) TlsCert.announceWhenReady(this);
        this.logPrivate("     token: " + token + "     (send as header:  Authorization: Bearer <token>)");
        this.log("     GET  /v1/status /v1/np /v1/lyrics /v1/playlists /v1/search?q=artist:miko&n=10",
                 "     POST /v1/play /v1/pause /v1/toggle /v1/stop /v1/next /v1/prev /v1/volume?v=50 /v1/seek?to=60 or ?by=-10",
                 "     Stop it: yemk-api stop");
        };
        let _apiEnd = Date.now() + (tls ? 45000 : 20000);
        let _apiPoll = () => {
            this.serverRunningAsync("api", (pid) => {
                if (pid) { this.portBusyAsync(port, (busy) => { if (busy) { if (bind === "lan") this.lanIPAsync((ip) => _apiUp(ip)); else _apiUp(""); return; } if (Date.now() > _apiEnd) { this.err("[!] The server did not start after " + (tls ? 45 : 20) + " s. Try another --port."); return; } if (typeof setTimeout === "function") setTimeout(_apiPoll, 400); }); return; }
                if (Date.now() > _apiEnd) { this.err("[!] The server did not start after " + (tls ? 45 : 20) + " s. Try another --port."); return; }
                if (typeof setTimeout === "function") setTimeout(_apiPoll, 400); else _apiUp(bind === "lan" ? this.lanIP() : "");
            });
        };
        _apiPoll();
    }
    apiOut(req, label, skip) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Terminal.apiOut:24146", e); this.err("[!] File / shell access is unavailable here."); return; }
        if (typeof setInterval !== "function") { this.err("[!] Timers are not available in this panel."); return; }
        { let miss = psHelperMissing("api-call.ps1"); if (miss) { this.err("[!] " + miss); return; } } this.ask(skip, label, () => {
            let dir = stripSlash(F2kEnv.get("TMPDIR")), prefix = stripSlash(F2kEnv.get("PREFIX"));
            let id = Date.now() + "" + Math.floor(Math.random() * 1000);
            let rq = dir + "\\api-" + id + ".req.json", rs = dir + "\\api-" + id + ".res.json", ps = prefix + "\\etc\\yemk-api-call.ps1";
            try {
                fsoMkdirP(fso, dir); fsoMkdirP(fso, prefix + "\\etc");
                writeTextFile(rq, JSON.stringify(req), true);
                runPsHelper("api-call.ps1", [rq]);
            } catch (e) { ErrLog.note("Terminal.apiOut:24156", e); this.err("[!] " + e.message); return; }
            this.log("[*] working in the background...");
            let t0 = Date.now(), limit = ((req.timeout || 5) + 8) * 1000;
            let timer = setInterval(() => {
                let fin = false, res = null, msg = "";
                try {
                    if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); }
                    else if (Date.now() - t0 > limit) { fin = true; msg = "timed out."; }
                } catch (e) { ErrLog.note("Terminal.timer:24164", e); fin = true; msg = e.message; }
                if (!fin) return;
                clearInterval(timer);
                try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Terminal.timer:24167", e); }
                try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Terminal.timer:24168", e); }
                this.apiShow(res, msg);
            }, 150);
        });
    }
    apiShow(res, msg) {
        if (!res || msg) this.err("[!] yemk-api: " + (msg || "no answer"));
        else if (!res.ok) this.err("[!] yemk-api: " + res.error);
        else {
            if (res.status !== undefined) this.log("[OK] HTTP " + res.status);
            else if (res.ports !== undefined) { let l = [].concat(res.ports); this.log(l.length ? "[OK] Serial ports: " + l.join(", ") : "[*] No serial ports found."); }
            else this.log("[OK] done" + (res.sent !== undefined ? " (" + res.sent + " bytes sent)" : ""));
            if (res.body) stripAnsi(res.body).split(/\r?\n/).slice(0, 40).forEach(l => this.out(l.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, "").slice(0, 300)));
        }
        this._userScrolled = false;
        Paint.all();
    }
	
    upnpDevices() {
        try { let a = JSON.parse(window.GetProperty("Upnp.Devices", "[]")); return Array.isArray(a) ? a : []; } catch (e) { ErrLog.note("Terminal.upnpDevices:24187", e); return []; }
    }
    upnpCurrent() {
        let l = this.upnpDevices(), u = String(window.GetProperty("Upnp.Current", ""));
        for (let i = 0; i < l.length; i++) if (l[i].udn === u) return l[i];
        return l.length === 1 ? l[0] : null;
    }
    upnpRun(req, done) {
        let fso, sh;
        try { fso = art1Fso(); sh = getShell(); } catch (e) { ErrLog.note("Terminal.upnpRun:24196", e); this.err("[!] File / shell access is unavailable here."); return; }
        if (typeof setInterval !== "function") { this.err("[!] Timers are not available in this panel."); return; }
        let dir = stripSlash(F2kEnv.get("TMPDIR")), prefix = stripSlash(F2kEnv.get("PREFIX"));
        let id = Date.now() + "" + Math.floor(Math.random() * 1000);
        let rq = dir + "\\upnp-" + id + ".req.json", rs = dir + "\\upnp-" + id + ".res.json", ps = prefix + "\\etc\\upnp.ps1";
        try {
            fsoMkdirP(fso, dir); fsoMkdirP(fso, prefix + "\\etc");
            writeTextFile(rq, JSON.stringify(req), true);
            runPsHelper("upnp.ps1", [rq]);
        } catch (e) { ErrLog.note("Terminal.upnpRun:24205", e); this.err("[!] " + e.message); return; }
        let t0 = Date.now(), limit = req.mode === "scan" ? 40000 : 15000;
        let timer = setInterval(() => {
            let fin = false, res = null, msg = "";
            try {
                if (fso.FileExists(rs)) { fin = true; res = JSON.parse(readTextUtf8(rs)); }
                else if (Date.now() - t0 > limit) { fin = true; msg = "timed out."; }
            } catch (e) { ErrLog.note("Terminal.timer:24212", e); fin = true; msg = e.message; }
            if (!fin) return;
            clearInterval(timer);
            try { fso.DeleteFile(rq, true); } catch (e) { ErrLog.note("Terminal.timer:24215", e); }
            try { fso.DeleteFile(rs, true); } catch (e) { ErrLog.note("Terminal.timer:24216", e); }
            done(msg, res);
            this._userScrolled = false;
            Paint.all();
        }, 200);
    }
    cmdUpnp(parts) {
        let o = unixArgs(parts.slice(1)), sub = (o.rest[0] || "").toLowerCase(), a = o.rest.slice(1);
        if (!sub || sub === "help" || o.flags.h || o.flags.help) { this.printHelp("upnp"); return; }
        if (sub === "scan") {
            this.log("[*] Looking for UPnP / DLNA renderers on your network (up to about 15 s)...");
            this.upnpRun({ mode: "scan" }, (err, res) => {
                if (err || !res || !res.ok) { this.err("[!] upnp: " + (err || (res && res.error) || "no answer")); return; }
                let list = [].concat(res.devices || []);
                try { window.SetProperty("Upnp.Devices", JSON.stringify(list)); } catch (e) { ErrLog.note("Terminal.cmdUpnp:24230", e); }
                if (!list.length) {
                    this.log("[*] No renderer answered.",
                             "    Check: the phone is on the same Wi-Fi, its UPnP/renderer feature is on,",
                             "    and Windows Firewall allows powershell.exe on private networks.");
                    return;
                }
                list.forEach((d, i) => this.log("  " + (i + 1) + ". " + d.name + "   (" + d.host + ")"));
                if (list.length === 1) { window.SetProperty("Upnp.Current", list[0].udn); this.log("[OK] Selected the only device found."); }
                else this.log("Pick one with: upnp use <number>");
            });
            return;
        }
        if (sub === "list") {
            let l = this.upnpDevices(), cur = this.upnpCurrent();
            if (!l.length) { this.log("[*] No saved devices. Run: upnp scan"); return; }
            l.forEach((d, i) => this.log((cur && cur.udn === d.udn ? "* " : "  ") + (i + 1) + ". " + d.name + "   (" + d.host + ")"));
            return;
        }
        if (sub === "use") {
            let l = this.upnpDevices(), want = a.join(" ").trim(), n = parseInt(want, 10), d = null;
            if (!want) { this.err("Usage: upnp use <number|name>"); return; }
            if (!isNaN(n) && n >= 1 && n <= l.length) d = l[n - 1];
            else d = l.filter(x => String(x.name).toLowerCase().indexOf(want.toLowerCase()) >= 0)[0] || null;
            if (!d) { this.err("[!] upnp: no such device. See: upnp list"); return; }
            window.SetProperty("Upnp.Current", d.udn);
            this.log("[OK] Using " + d.name + " (" + d.host + ")");
            return;
        }
        if (sub === "output" || sub === "out" || sub === "device") {
            let installed = hasOutUpnp();
            let dev = this.upnpCurrent();
            if (installed === false) {
                this.err("[!] upnp output: foo_out_upnp is NOT installed.");
                this.err("    Get it from https://www.foobar2000.org/components/view/foo_out_upnp");
                this.err("    Then restart foobar2000. Meanwhile, the fallback is: upnp cast");
                return;
            }
            this.log("[*] foo_out_upnp is installed. Using it makes your phone a REAL output device:");
            this.log("    - PC speakers stay silent (audio goes to the phone)");
            this.log("    - Real sync, no drift, no re-running upnp sync");
            this.log("    - Buffer + bit depth set once in Preferences");
            this.log("");
            // try menu paths (works in some foobar2000 builds, not others. works for mine, good luck everybody)
            let paths = ["Playback/Output/UPnP", "Playback/Output/UPnP MediaRenderer Output", "Playback/Output/UPnP Media Renderer Output"];
            let ran = "";
            for (let i = 0; i < paths.length; i++) {
                if (runMenuPath(paths[i])) { ran = paths[i]; break; }
            }
            if (ran) {
                this.log("[OK] Ran: " + ran);
                this.log("    Now: Playback -> Output -> Device, pick your phone" + (dev ? " (e.g. '" + dev.name + "')" : "") + ".");
                return;
            }
            this.log("[~] This foobar2000 version has no menu shortcut for output devices; opening Preferences.");
            this.log("      1. Go to Playback -> Output");
            this.log("      2. Device dropdown -> your phone" + (dev ? " (look for '" + dev.name + "')" : ""));
            try {
                let t = JSON.parse(window.GetProperty("Audio.Target", "{}"));
                let line = [];
                if (t.depth) line.push((t.dither ? "16-bit dithered" : t.depth + "-bit"));
                if (t.buffer) line.push(t.buffer + " ms buffer");
                if (line.length) this.log("      3. Set: " + line.join(", ") + "   (matches your 'audio' notes)");
                else this.log("      3. Optional: set bit depth / buffer  (audio depth 24, audio buffer 1000)");
            } catch (e) { ErrLog.note("Terminal.cmdUpnp:24294", e); }
            this.log("      4. Apply, then Play. PC speakers stay silent automatically.");
            this.log("      If the phone doesn't appear, check: same Wi-Fi, phone's UPnP renderer is on,");
            this.log("      and Windows Firewall allows foobar2000 on private networks.");
            if (!openPreferences()) this.err("    (could not open Preferences; use File -> Preferences or your hotkey)");
            return;
        }
        if (sub === "mute" || sub === "unmute" || sub === "silence") {
            if (sub === "mute" || sub === "silence") { if (AppState.castPrevVol !== undefined) { this.log("[*] PC audio is already muted. Restore it with: upnp unmute"); return; }
                AppState.castPrevVol = fb.Volume;
                fb.Volume = -100;
                AppState.castActive = true;
                this.log("[OK] PC audio muted. Restore with: upnp unmute");
            } else {
                if (AppState.castPrevVol !== undefined) fb.Volume = AppState.castPrevVol;
                AppState.castPrevVol = undefined;
                AppState.castActive = false;
                this.log("[OK] PC audio restored to " + volToPct(fb.Volume) + "%");
            }
            return;
        }
        if (sub === "sync" || sub === "align") {
            let dev = this.upnpCurrent();
            if (!dev) { this.err("[!] upnp sync: no device chosen. Run: upnp use <number>"); return; }
            if (!fb.IsPlaying) { this.err("[!] upnp sync: nothing is playing on the PC."); return; }
            let base = { mode: "act", avUrl: dev.avUrl, avType: dev.avType, rcUrl: dev.rcUrl || "", rcType: dev.rcType || "", action: "status" };
            let self = this;
            this.upnpRun(base, (err, res) => {
                if (err || !res || !res.ok) { self.err("[!] upnp sync: " + (err || (res && res.error) || "no answer")); return; }
                let phoneTime = parseUpnpTime(res.time || "0:00:00.000");
                if (phoneTime === null) { self.err("[!] upnp sync: phone did not report a position."); return; }
                let pcTime = fb.PlaybackTime || 0;
                let drift = phoneTime - pcTime;
                if (Math.abs(drift) < 0.2) {
                    self.log("[OK] Already in sync (drift " + (drift * 1000).toFixed(0) + " ms)");
                    return;
                }
                let len = fb.PlaybackLength || 0;
                let target = Math.max(0, len > 0 ? Math.min(len - 1, phoneTime) : phoneTime);
                fb.PlaybackTime = target;
                self.log("[OK] Aligned PC to phone. Drift was " + (drift > 0 ? "+" : "") + drift.toFixed(2) + " s. PC time is now " + formatTime(target) + ".");
            });
            return;
        }
        if (sub === "cast" || sub === "stream") {
            let dev = this.upnpCurrent();
            if (!dev) { this.err("[!] upnp cast: no device chosen. Run: upnp scan   then: upnp use <number>"); return; }
            let np = fb.IsPlaying ? fb.GetNowPlaying() : null;
            if (!np) { this.err("[!] upnp cast: nothing is playing on the PC."); return; }

            let path = String(np.Path || "").replace(/^file:\/\//i, "");
            if (!path || /^(https?|mms|rtsp):\/\//i.test(path)) {
                this.err("[!] upnp cast: this track is a stream. Only local files can be cast this way.");
                return;
            }

            let fso;
            try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.cmdUpnp:24351", e); this.err("[!] upnp cast: file access unavailable."); return; }
            let absPath = path;
            try { absPath = fso.GetAbsolutePathName(path); } catch (e) { ErrLog.note("Terminal.cmdUpnp:24353", e); }

            let fileDir = "";
            try { fileDir = fso.GetParentFolderName(absPath); } catch (e) { ErrLog.note("Terminal.cmdUpnp:24356", e); }

            this.liveServer("serve", (srv) => {

            if (!srv || srv.bind === "127.0.0.1") {
                this.err("[!] upnp cast: the HTTP server is " + (srv ? "listening on 127.0.0.1 only (phone can't reach that)" : "not running") + ".");
                this.err("    The phone must be able to download the file over your LAN.");
                this.err('    Start serve on your LAN first:');
                this.err('      serve stop');
                this.err('      serve --lan --no-tls -y --root="' + fileDir + '"');
                this.err("    (auto-generates a random password; watch the terminal for it)");
                this.err("    If it complains about a grant, run once:");
                this.err('      yemk-setup-storage grant "' + fileDir + '" --net');
                return;
            }
			
            if (srv.auth && srv.auth !== "none" && !srv.pass) {
                this.err("[!] upnp cast: serve needs a password but this panel forgot it after a reload.");
                this.err("    Restart it: serve stop   then   serve --lan --no-tls -y --root=\"" + fileDir + "\"");
                return;
            }

            if (srv.tls) {
                this.err("[!] upnp cast: serve is running with --tls (self-signed). UPnP renderers can't trust that certificate.");
                this.err("    Restart it without TLS:  serve stop   then   serve --lan --no-tls -y --root=\"" + fileDir + "\"");
                return;
            }

            let root = stripSlash(srv.root || "");
            let nAbs = stripSlash(absPath).toLowerCase();
            let nRoot = root.toLowerCase();
            let rel = "";
            if (nAbs === nRoot) rel = "";
            else if (nAbs.indexOf(nRoot + "\\") === 0) rel = stripSlash(absPath).slice(root.length + 1);
            else {
                this.err("[!] upnp cast: this track is outside the serve root.");
                this.err("    serve root = " + root);
                this.err("    track      = " + absPath);
                this.err('    Restart serve with a wider root:');
                this.err('      serve stop');
                this.err('      serve --lan --no-tls -y --root="' + fileDir + '"');
                return;
            }

            let relUrl = rel.split(/[\\\/]/).map(s => encodeURIComponent(s)).join("/");
            this.lanIPAsync((freshIp) => {
            let host = (srv.bind && srv.bind !== "lan") ? srv.bind : (freshIp || this.lanIP() || "127.0.0.1");
            let port = srv.port || 8080;
            let cred = "";
            if (srv.auth && srv.auth !== "none" && srv.pass) {
                cred = encodeURIComponent(srv.auth) + ":" + encodeURIComponent(srv.pass) + "@";
            }
            let url = "http://" + cred + host + ":" + port + "/" + relUrl;
            if (url.length > 1000) { this.err("[!] upnp cast: URL is too long; shorten the filename."); return; }

            let safeUrl = url.replace(cred, cred ? "***:***@" : "");
            let sendCast = () => {
            this.log("[*] upnp cast: asking " + dev.name + " to fetch: " + safeUrl);

            if (AppState.castPrevVol === undefined) AppState.castPrevVol = fb.Volume;
            fb.Volume = -100;
            AppState.castActive = true;
            this.log("[*] PC audio muted; only the phone will be heard. Restore with: upnp unmute");

            let req = { mode: "act", avUrl: dev.avUrl, avType: dev.avType, rcUrl: dev.rcUrl || "", rcType: dev.rcType || "", action: "seturi", uri: url, thenPlay: true };
            let self = this;
            this.upnpRun(req, (err, res) => {
                if (err || !res || !res.ok) {
                    if (AppState.castPrevVol !== undefined) { fb.Volume = AppState.castPrevVol; AppState.castPrevVol = undefined; AppState.castActive = false; }
                    self.err("[!] upnp cast: " + (err || (res && res.error) || "no answer"));
                    return;
                }
                self.log("[OK] Cast sent to " + dev.name + ".");
                self.log("     [i] For real audio sync (no drift, no re-sync), use: upnp output");
                self.log("         cast is the fallback for devices foo_out_upnp won't talk to.");
                self.log("     If the phone shows the title but won't play, it can't fetch the file:");
                self.log("       1. open this URL in the phone's browser: " + safeUrl);
                self.log("          - if it downloads = good, the phone's UPnP client is picky");
                self.log("          - if it 401s       = the password in the URL got stripped");
                self.log("          - if it times out  = Windows Firewall is blocking port " + port);
                self.log("       2. Windows Firewall fix (Admin cmd):");
                self.log('          netsh advfirewall firewall add rule name="f2k serve ' + port + '" dir=in action=allow program="%SystemRoot%\\System32\\WindowsPowerShell\\v1.0\\powershell.exe" protocol=tcp localport=' + port + ' profile=private');
                self.log("       3. the phone's player might not support the codec (.flac/.mp3 safest; .opus/.aac/.wav sometimes refuse)");
            });
            };
            { let miss = psHelperMissing("upnp.ps1"); if (miss) { this.err("[!] " + miss); return; } } if (cred) {
                this.warn("[!] upnp cast: the URL sent to the phone contains user:pass@ in cleartext.");
                this.warn("    Any device on your LAN that queries the phone (UPnP GetPositionInfo) can read these credentials.");
                this.warn("    Many renderers also strip user:pass@ and fail silently.");
                this.warn("    Proper fix: install foo_out_upnp and use 'upnp output' instead of cast.");
                this.ask(!!(o.flags.y || o.flags.yes), "Send cleartext credentials in UPnP SetAVTransportURI to " + dev.name + "?", sendCast);
            } else {
                sendCast();
            }
            });
            });
            return;
		}
        if (sub === "stop" && AppState.castPrevVol !== undefined) {
            fb.Volume = AppState.castPrevVol;
            AppState.castPrevVol = undefined;
            AppState.castActive = false;
            this.log("[OK] PC audio restored.");
        }
        let ACT = { play: "play", pause: "pause", stop: "stop", next: "next", prev: "previous", previous: "previous", status: "status" };
        let dev = this.upnpCurrent();
        if (!dev) { this.err("[!] upnp: no device chosen. Run: upnp scan   then: upnp use <number>"); return; }
        let base = { mode: "act", avUrl: dev.avUrl, avType: dev.avType, rcUrl: dev.rcUrl || "", rcType: dev.rcType || "" };
        let req = null;
        if (hasOwn(ACT, sub)) req = Object.assign({}, base, { action: ACT[sub] });
        else if (sub === "vol" || sub === "volume") {
            let n = parseInt(a[0], 10);
            if (isNaN(n) || n < 0 || n > 100) { this.err("Usage: upnp vol <0-100>"); return; }
            req = Object.assign({}, base, { action: "volume", value: n });
        } else if (sub === "send") {
            let url = a.join(" ").trim();
            if (!/^https?:\/\/[^\s<>"']{1,900}$/i.test(url)) { this.err("Usage: upnp send <http(s)://address-of-a-song-or-stream>"); return; }
            req = Object.assign({}, base, { action: "seturi", uri: url, thenPlay: true });
        } else { this.err("Usage: upnp <scan|list|use|play|pause|stop|next|prev|vol|send|status>   (help upnp)"); return; }
        this.upnpRun(req, (err, res) => {
            if (err || !res || !res.ok) { this.err("[!] upnp: " + (err || (res && res.error) || "no answer")); return; }
            this.log("[OK] " + res.action + " -> " + dev.name);
            if (res.state) this.log("     state: " + res.state + (res.time ? "   position: " + res.time : ""));
            if (res.track) this.log("     track: " + String(res.track).slice(0, 120));
        });
    }
    cmdBashrc(parts) {
        let sub = String(parts[1] || "").toLowerCase(), p = BashrcMgr.path();
        const typedByHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        if (sub === "") {
            if (!BashrcMgr.exists()) { this.log("No ~/.bashrc yet. Type: bashrc edit"); return; }
            BashrcMgr.check(state => { if (state === "ok") BashrcMgr.source(this); else this.log("[~/.bashrc] not run: " + BashrcMgr.reason(state)); });
            return;
        }
        if (sub === "status") {
            this.log("~/.bashrc: " + p + (BashrcMgr.exists() ? "" : "   (missing)"));
            BashrcMgr.check(state => this.log("state: " + BashrcMgr.reason(state) + (state === "ok" ? " (runs in new tabs)" : "")));
            return;
        }
        if (sub === "edit") {
            if (BashrcMgr.exists()) { this.cmdNpad(["npad", p]); return; }
            this.ask(false, "No ~/.bashrc yet. Create a starter file and open it?", () => {
                try { writeTextFile(p, "# ~/.bashrc: runs in new tabs once you type: bashrc pin\r\nalias ll='ls -la'\r\n", true); }
                catch (e) { ErrLog.note("Terminal.cmdBashrc:24499", e); this.err("[!] bashrc: " + e.message); return; }
                this.cmdNpad(["npad", p]);
            });
            return;
        }
        if (sub === "pin") {
            if (!typedByHand) { this.err("[!] bashrc pin: can only be typed by hand (not from scripts, pipes or $(...))."); return; }
            if (!BashrcMgr.exists()) { this.err("[!] bashrc pin: no ~/.bashrc yet. Type: bashrc edit"); return; }
            BashrcMgr.hashFile(h => {
                if (!h) { this.err("[!] bashrc pin: could not hash ~/.bashrc"); return; }
                window.SetProperty("Bashrc.Pin", h);
                this.log("[OK] pinned ~/.bashrc (sha256 " + h.slice(0, 12) + "...)");
            });
            return;
        }
        if (sub === "unpin") {
            if (!typedByHand) { this.err("[!] bashrc unpin: can only be typed by hand (not from scripts, pipes or $(...))."); return; }
            window.SetProperty("Bashrc.Pin", "");
            this.log("[OK] ~/.bashrc unpinned: it will not run until you pin it again.");
            return;
        }
        this.err("Usage: bashrc [edit|pin|unpin|status]");
    }
    cmdNpad(parts) {
        let o = unixArgs(parts.slice(1)), sub = (o.rest[0] || "").toLowerCase();
        if (sub === "help" || o.flags.h || o.flags.help) { this.printHelp("npad"); return; }
        if (sub === "status") {
            let ed = Editor.pick();
            this.log(ed ? "Editor: " + ed.path + "   args: " + ed.args + (ed.custom ? "   (yours)" : "   (auto-detected)") : "No editor found. Use: npad set \"C:\\path\\editor.exe\"");
            return;
        }
        if (sub === "reset") { Editor.save({ path: "", args: "" }); this.log("[OK] Editor reset to auto-detect (Notepad++ then Notepad)."); return; }
        if ((parts[1] || "").toLowerCase() === "set") {
            if (Shell.depth > 0 || Shell.stdin !== null || !Shell.direct) {
                this.err("[!] npad set: can only be typed by hand (not from scripts, pipes or $(...)).");
                return;
            }
            let exe = String(parts[2] || ""), args = parts.slice(3).join(" ").trim();
            if (!exe) { this.err("Usage: npad set \"C:\\path\\to\\editor.exe\" [extra args] {file}"); return; }
            exe = this.fsResolve(exe);
            let ok = false;
            try { ok = /\.exe$/i.test(exe) && art1Fso().FileExists(exe); } catch (e) { ErrLog.note("Terminal.cmdNpad:24540", e); }
            if (!ok) { this.err("[!] npad set: that is not an existing .exe file: " + exe); return; }
            if (/[&|<>^%"]/.test(args)) { this.err('[!] npad set: the arguments cannot contain & | < > ^ % or quotes.'); return; }
            if (args.indexOf("{file}") < 0) args = (args ? args + " " : "") + "{file}";
            Editor.save({ path: exe, args: args });
            this.log("[OK] Editor set: " + exe, "     args: " + args + "    ({file} is replaced by the file you open)");
            return;
        }
        let ed = Editor.pick();
        if (!ed) { this.err("[!] npad: no editor found. Set one: npad set \"C:\\path\\to\\notepad++.exe\""); return; }
        let file = o.rest.join(" ").trim(), target = "", fso = art1Fso();
        if (file) {
            target = this.fsResolve(file);
            if (!this.fsAllow(target, "w", "npad")) return;
            if (/["&|<>^%]/.test(target)) { this.err("[!] npad: unsafe characters in the path."); return; }
        }
        let launch = () => {
            try {
                let a = ed.args.replace(/\{file\}/g, target ? '"' + target + '"' : "");
                getShell().Run('"' + ed.path + '" ' + a, 1, false);
                this.log("[OK] Opened " + (target || "an empty editor") + " with " + ed.path.replace(/^.*[\\\/]/, "") + (ed.custom ? " (your editor)" : " (auto-detected)"));
            } catch (e) { ErrLog.note("Terminal.launch:24561", e); this.err("[!] npad: " + e.message); }
        };
        if (target && !fso.FileExists(target)) {
            if (fso.FolderExists(target)) { this.err("[!] npad: that is a folder, not a file."); return; }
            this.ask(!!(o.flags.y || o.flags.yes), "File does not exist: " + target + ". Create it and open it?", () => {
                try { fsoMkdirP(fso, fso.GetParentFolderName(target)); fso.CreateTextFile(target, false, false).Close(); }
                catch (e) { ErrLog.note("Terminal.cmdNpad:24567", e); this.err("[!] npad: " + e.message); return; }
                launch();
            });
            return;
        }
        launch();
    }

    runBufferLines() {
        let lines = AppState.terminalBuffer.split("\n");
        if (lines.length < 2) { this.processCommand(); return; }
        AppState.terminalBuffer = ""; AppState.terminalCursor = 0;
        for (let i = 0; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            AppState.terminalBuffer = lines[i]; AppState.terminalCursor = lines[i].length;
            this.processCommand();
        }
        AppState.terminalBuffer = ""; AppState.terminalCursor = 0;
    }
    processCommand() {
        let cmd = AppState.terminalBuffer.trim(); AppState.terminalBuffer = ""; AppState.terminalCursor = 0;
        if (!cmd) {
            if (this.pending && this.pending.kind === "choice") { /* enter takes the default smth smth */ }
            else if (this.pending && (this.pending.kind === "confirm" || this.pending.kind === "yn")) cmd = "n";
            else if (TermSessions.active && TermSessions.active.attachId) { }
            else return;
        }
        this.clearSelection(); this.inAnchor = null;
        let routedToHelper = !!(TermSessions.active && TermSessions.active.attachId) && !/^\s*(cmd|gb|powershell)(\s|$)/i.test(cmd);
		let hx = !this.pending && !routedToHelper && Shell.histOn() ? Shell.histExpand(cmd) : { text: cmd }; // hell of a bug hunt
        if (hx.err) { this.pushLog({ prompt: true, text: redactCmd(cmd), ps: this.promptStr() }); this.trimLogs(); this._userScrolled = false; this.err(hx.err); Paint.all(); return; }
        cmd = hx.text;
        let shown = redactCmd(cmd);
        let pe = { prompt: true, text: shown, ps: this.promptStr() }; this.pushLog(pe); this._curPe = this.pending ? null : pe; this.trimLogs(); this._userScrolled = false;
        LogFile.append("~ $ " + shown);
        if (Shell.optHistory) {
            let hist0 = AppState.terminalCmdHistory;
            if (hist0[hist0.length - 1] !== shown) hist0.push(shown);
            while (hist0.length > 50) hist0.shift();
            saveCmdHistory();
        }
        this.histIdx = -1;
        Shell.cmdNum++;
        let parts = tokenizeCommand(cmd), core = (parts[0] || "").toLowerCase();
        if (this.pending) { this.handlePending(cmd, parts); Paint.all(); return; }
        if (this.attachRoute(cmd)) { Paint.all(); return; }
		if (hasOwn(Shell.vars, "PS0") && Shell.vars.PS0 !== "") {
            let ps0 = Shell.promptExpand(Shell.vars.PS0);
            if (ps0) ps0.replace(/\n$/, "").split("\n").forEach(l => this.out(l));
        }
        if (this.pkgChainTry(cmd)) { Paint.all(); return; }
        this.rawTyped = cmd;
        Shell.run(cmd, "sh", [], false);
        this.rawTyped = "";
        Paint.all();
    }

    cmdCmdOneShot(raw) {
        let m = /^cmd\s+-c\s+"([^"]*)"$/i.exec(String(raw || "").trim());
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        if (!byHand) { this.err("[!] cmd -c: can only be typed by hand (not from scripts, pipes or $(...))."); return; }
        if (xshOnly()) { this.err("[!] This tab is only for xsh."); return; }
        if (!m) { this.err('[!] cmd -c: write one command in quotes, with no quotes inside: cmd -c "dir %TEMP%"'); return; }
        let text = m[1].trim();
        if (!text) { this.err('Usage: cmd -c "<command>"'); return; }
        this.summonHelper("cmd", [], { once: text });
    }

    dispatch(parts) { // here comes the giant else ifs
        let _al0 = String(parts[0] || ""), _alMap = Shell.getAliases();
        if (!this._inAlias && Shell.shopt.expand_aliases && hasOwn(_alMap, _al0) && /[|;&<>]/.test(_alMap[_al0])) {
            this._inAlias = true;
            let _svLoop = Shell.loopIn;
            try {
                let tail = parts.slice(1).map(x => "'" + String(x).replace(/'/g, "'\\''") + "'").join(" ");
                Shell.run(_alMap[_al0] + (tail ? " " + tail : ""), Shell.name, Shell.args, false);
            } finally { this._inAlias = false; Shell.loopIn = _svLoop; }
            return;
        }
        if (!this._inAlias && Shell.shopt.expand_aliases) parts = Shell.expandAliasParts(parts);
        let core = (parts[0] || "").toLowerCase();
        if (core === "exit" && Root.on && Shell.depth === 0 && Shell.inSub === 0) { Root.leave(); this.log("[OK] Back to a normal user (~ $)."); Paint.all(); }
        else if (core === "exit") {
            if (Shell.depth > 0 || Shell.inSub > 0) { Shell.flow = "exit"; Shell.rc = parts[1] !== undefined ? (parseInt(parts[1], 10) || 0) : (Shell._prevRc || 0); return; }
            Shell.flow = "exit";
            if (TermSessions.list.length > 1) { TermSessions.deferClose(TermSessions.active.id); return; }
            AppState.terminalLogs = buildTerminalWelcome(); this.clearSelection(); setTerminalOpen(false); return;
        }
        else if (core === "clear") {
            if (parts[1]) this.handleClearCommand(parts);
            else { AppState.terminalLogs = ClearCfg.neo ? buildClearedWelcome() : buildTerminalWelcome(); AppState.welcomeN = AppState.terminalLogs.length; this.clearSelection(); }
        }
        else if (core === "help" || core === "?") { if (!Shell.helpBash(parts)) this.printHelp((parts[1] || "").toLowerCase()); }
        else if (core === "playlist") this.handlePlaylistCommand(parts);
        else if (core === "env" || core === "printenv" || core === "export" || core === "unset") this.handleEnvCommand(core === "printenv" ? "env" : core, parts);
        else if (core === "ls") {
            let lo = unixArgs(parts.slice(1));
            let wantPl = !!(lo.flags.p || lo.flags.playlists);
            if (!wantPl && (parts.length > 1 || AppState.lsFolder)) {
                this.handleFsCommand(["fs", "ls"].concat(parts.slice(1)));
            } else {
                for (let i = 0; i < plman.PlaylistCount; i++)
                    isHiddenPlaylist(i) ? 0 : this.out((i === plman.ActivePlaylist ? "* " : "  ") + (visiblePlaylists().indexOf(i) + 1) + ". " + plman.GetPlaylistName(i) +
                             (isLockedPlaylist(i) ? "  [locked]" : ""));
            }
        }
        else if (core === "cd") { if (Shell.disabledBuiltins.cd) this.err("cd: command not found"); else this.cmdCd(parts); }
        else if (core === "pwd") { if (Shell.disabledBuiltins.pwd) this.err("pwd: command not found"); else this.log(this.shellCwd()); }
        else if (core === "pushd") { if (Shell.disabledBuiltins.pushd) this.err("pushd: command not found"); else this.cmdPushd(parts); }
        else if (core === "popd") { if (Shell.disabledBuiltins.popd) this.err("popd: command not found"); else this.cmdPopd(parts); }
        else if (core === "dirs") { if (Shell.disabledBuiltins.dirs) this.err("dirs: command not found"); else this.cmdDirs(parts); }
        else if (core === "realpath") this.cmdRealpath(parts);
        else if (core === "xargs") this.cmdXargs(parts);
        else if (core === "fs") this.handleFsCommand(parts);
        else if (FS_DIRECT.indexOf(core) >= 0) this.handleFsCommand(["fs"].concat(parts));
        else if (core === "sort" && (Shell.stdin !== null || (parts[1] && !/^(title|artist|album|year|genre|duration)$/i.test(parts[1])))) this.cmdTextSort(parts);
        else if (core === "sort") {
            let col = (parts[1] || "").toLowerCase(), dirArg = (parts[2] || "").toLowerCase();
            let colIdx = { title: "title", artist: "artist", album: "album", year: "year", genre: "genre", duration: "len" }[col];
            if (colIdx === undefined) { this.log("Usage: sort <title|artist|album|year|genre|duration> [asc|desc]"); }
            else if (plman.ActivePlaylist < 0) this.log("No active playlist.");
            else if (ListCols.on[colIdx] === false) this.err("[!] sort: that column is hidden. Show it first: columns " + col + " on");
            else if (!mainApp.center.allowSort()) this.err("[!] sort: only the protected main list can be sorted (not user playlists or album/artist drill-downs).");
            else {
                let asc = dirArg !== "desc";
                mainApp.center.setSort(colIdx, asc);
                this.log("Sorted by " + col + " (" + (asc ? "ascending" : "descending") + ").");
            }
        }
        else if (core === "theme") {
            let mode = (parts[1] || "").toLowerCase();
            if (mode === "light" || mode === "dark") {
                AppState.themeMode = mode === "light" ? "Light" : "Dark"; window.SetProperty("Theme.Mode", AppState.themeMode); invalidateTermBackdrop(); AppState.colors = THEMES[AppState.themeMode];
                this.log("Theme set to " + AppState.themeMode + "."); Paint.all();
            } else this.log("Usage: theme <light|dark>");
        }
        else if (core === "history") {
            if (parts.length > 1) { this.cmdHistory(parts); }
            else {
                let hist = AppState.terminalCmdHistory;
                if (hist.length === 0) this.log("(no history yet)"); else hist.forEach((h, i) => this.out(String(i + 1).padStart(5) + "  " + h));
            }
        }
		else if (core === "echo") { if (Shell.disabledBuiltins.echo) this.err("echo: command not found"); else this.cmdEcho(parts); }
        else if (core === "uptime") {
            let secs = Math.floor((Date.now() - AppState.startTime) / 1000); let hh = Math.floor(secs / 3600), mm = Math.floor((secs % 3600) / 60), ss = secs % 60;
            this.log("up " + hh + "h " + mm + "m " + ss + "s");
        }
        else if (core === "neofetch" || core === "stats") this.logNeofetch();
        else if (core === "fortune") {
            let lines = ["A wandering fox spirit never loses her way--probably only her patience.", "Centuries length of paperwork, and still no lunch break :<", "The Grand Narukami Shrine now accepts feedback. Rarely reads it.", "Guuji-sama says: back up your playlists.", "Next pull: 80 pity, lost to Qiqi at 84 pity."];
            this.log(lines[Math.floor(Math.random() * lines.length)]);
        }
        else if (core === "roll") {
            let sides = parseInt(parts[1], 10); if (isNaN(sides) || sides < 2) sides = 6;
            this.log("Rolled a d" + sides + ": " + (Math.floor(Math.random() * sides) + 1));
        }
        else if (core === "time" && parts.length < 2) this.log(new Date().toLocaleTimeString());
        else if (core === "date") this.cmdDate(parts);
        else if (core === "base64") this.fsBase64(parts.slice(1));
        else if (core === "cache") this.handleCacheCommand(parts);
        else if (core === "albumres") this.handleAlbumResCommand(parts);
        else if (core === "art" && (parts[1] || "").toLowerCase() === "reload") {
            if (fb.IsPlaying) {
                let np = fb.GetNowPlaying();
                if (np) {
                    let existing = AppState.artCache.get(np.Path);
                    if (existing) { AppState.artCacheBytes -= existing.bytes; if (MemCfg.disposeEvicted) disposeImg(existing.image); }
                    AppState.artCache.delete(np.Path); try { let _df = ArtDisk.file(np.Path), _fs = art1Fso(); if (_fs.FileExists(_df)) _fs.DeleteFile(_df, true); ArtDisk.miss.delete(np.Path); } catch (e) { ErrLog.note("Terminal.dispatch:24719", e); }
                    AppState.artPending.delete(np.Path);
                    dropNowArt(); AppState.artPath = "";
                    mainApp.right.updateMetadata();
                    this.log("Re-requested album art for the current track.");
                }
            } else this.log("Nothing is playing.");
        }
        else if (core === "f2k-art1") this.handleArt1Command(parts);
        else if (core === "f2k-art2") this.handleArt2Command(parts);
        else if (core === "f2k-art3") this.handleArt3Command(parts);
        else if (core === "play") this.cmdPlay(parts);
        else if (core === "artscrape" || core === "scrape") this.cmdArtScrape(parts);
        else if (core === "artpreload") this.cmdArtPreload(parts);
        else if (core === "libtime") this.cmdLibTime(parts);
        else if (core === "qtest") this.cmdQTest(parts);
        else if (core === "npad" || core === "notepad") this.cmdNpad(parts);
        else if (core === "selftest") this.cmdSelfTest();
        else if (core === "bashrc") this.cmdBashrc(parts);
        else if (core === "upnp") this.cmdUpnp(parts);
        else if (core === "pause") this.cmdPause();
        else if (core === "stop") { if (fb.IsPlaying) { fb.Stop(); this.log("[OK] Stopped."); } else this.log("Nothing is playing."); }
        else if (core === "next") { fb.Next(); this.log("[OK] Next."); }
        else if (core === "prev" || core === "previous") { fb.Prev(); this.log("[OK] Previous."); }
        else if (core === "volume" || core === "vol") this.cmdVolume2(parts);
        else if (core === "seek") this.cmdSeek(parts);
        else if (core === "np" || core === "nowplaying") this.cmdNowPlaying(parts);
        else if (core === "db") this.cmdDb(parts);
        else if (core === "spectrum") this.cmdSpectrum(parts);
        else if (core === "uname") this.cmdUname(parts);
        else if (core === "grep") this.cmdGrep(parts);
        else if (core === "cut") this.cmdCut(parts);
        else if (core === "uniq") this.cmdUniq(parts);
        else if (core === "which") this.cmdWhich(parts);
        else if (core === "type") { if (Shell.disabledBuiltins.type) this.err("type: command not found"); else this.cmdType(parts); }
        else if (core === "basename") this.cmdBasename(parts);
        else if (core === "dirname") this.cmdDirname(parts);
        else if (core === "cygpath") this.cmdCygpath(parts);
        else if (core === "printf") this.cmdPrintf(parts);
        else if (core === "tr") this.cmdTr(parts);
        else if (core === "tee") this.cmdTee(parts);
        else if (core === "nl") this.cmdNl(parts);
        else if (core === "tac") this.cmdTac(parts);
		else if (core === "host") this.cmdHost(parts);
        else if (core === "rev") this.cmdRev(parts);
        else if (core === "awk") this.cmdAwk(parts);
        else if (core === "paste") this.cmdPaste(parts);
        else if (core === "join") this.cmdJoin(parts);
        else if (core === "comm") this.cmdComm(parts);
        else if (core === "diff") this.cmdDiff(parts);
        else if (core === "fold") this.cmdFold(parts);
        else if (core === "fmt") this.cmdFold(parts);
        else if (core === "column") this.cmdColumn(parts);
        else if (core === "expand") this.cmdExpand(parts);
        else if (core === "od" || core === "xxd") this.cmdHex(parts, core === "xxd");
        else if (core === "strings") this.cmdStrings(parts);
        else if (core === "split") this.cmdSplit(parts);
        else if (core === "shuf") this.cmdShuf(parts);
        else if (core === "yes") this.cmdYes(parts);
        else if (core === "mktemp") this.cmdMktemp(parts);
        else if (core === "ln") this.cmdLn(parts);
        else if (core === "readlink") this.cmdReadlink(parts);
        else if (core === "file") this.cmdFile(parts);
        else if (core === "tput") this.cmdTput(parts);
        else if (core === "stty") this.cmdStty(parts);
        else if (core === "jobs" || core === "bg" || core === "fg") this.cmdJobs(core, parts);
        else if (core === "kill") this.cmdKill(parts);
        else if (core === "ps") this.cmdPs();
        else if (core === "pastelimit") this.cmdPasteLimit(parts);
        else if (core === "pgrep") this.cmdPgrep(parts);
        else if (core === "base32") this.cmdBase32(parts);
        else if (core === "basenc") this.cmdBasenc(parts);
        else if (core === "csplit") this.cmdCsplit(parts);
        else if (core === "pr") this.cmdPr(parts);
        else if (core === "ptx") this.cmdPtx(parts);
        else if (core === "tsort") this.cmdTsort(parts);
        else if (core === "unexpand") this.cmdUnexpand(parts);
        else if (core === "factor") this.cmdFactor(parts);
        else if (core === "numfmt") this.cmdNumfmt(parts);
        else if (core === "sum") this.cmdSum(parts);
        else if (core === "cksum") this.cmdCksum(parts);
        else if (core === "dd") this.cmdDd(parts);
        else if (core === "install") this.cmdInstall(parts);
        else if (core === "link") this.cmdLink(parts);
        else if (core === "unlink") this.cmdUnlink(parts);
        else if (core === "truncate") this.cmdTruncate(parts);
        else if (core === "shred") this.cmdShred(parts);
        else if (core === "vdir") this.cmdVdir(parts);
        else if (core === "pathchk") this.cmdPathchk(parts);
        else if (core === "sync") LogFile.flush();
        else if (core === "chown") this.cmdChown(parts);
        else if (core === "id") this.cmdId(parts);
        else if (core === "logname") this.cmdLogname(parts);
        else if (core === "groups") this.cmdGroups(parts);
        else if (core === "users") this.cmdUsers(parts);
        else if (core === "who") this.cmdWho(parts);
        else if (core === "nproc") this.cmdNproc(parts);
        else if (core === "hostid") this.cmdHostid(parts);
        else if (core === "ident") this.cmdIdent(parts);
        else if (core === "sha384sum") this.fsHash(parts.slice(1), "SHA384");
        else if (core === "sha512sum") this.fsHash(parts.slice(1), "SHA512");
        else if (["chcon", "runcon", "chroot", "mknod", "mkfifo", "stdbuf", "pinky", "dircolors", "chgrp"].indexOf(core) >= 0) this.cmdUnsupported(core);
        else if (core === "ulimit") this.cmdUlimit(parts);
        else if (core === "umask") this.cmdUmask(parts);
        else if (core === "df") this.cmdDf(parts);
        else if (core === "wc") this.cmdWc(parts);
        else if (core === "f2k-comp") this.cmdF2kComp(parts)
        else if (core === "sleepy") this.cmdSleep(parts);
        else if (core === "reload") this.cmdReload();
        else if (core === "annihilate") this.cmdAnnihilate(parts);
        else if (core === "reset") this.cmdReset(parts);
        else if (core === "mem" || core === "dispose") this.cmdMem(parts);
        else if (core === "gamemode" || core === "game") this.cmdGameMode(parts);
        else if (core === "tls") this.cmdTls(parts);
        else if (core === "tunnel") this.cmdTunnel(parts);
        else if (core === "xsh") this.cmdXsh(parts);
        else if (core === "lrc" || core === "lyrics") this.cmdLrc(parts);
        else if (core === "queue") this.cmdQueue(parts);
        else if (core === "albumview") this.cmdAlbumView(parts);
        else if (core === "columns" || core === "cols") this.cmdColumns(parts);
        else if (core === "chmod") this.cmdChmod(parts);
        else if (core === "yemk-api" || core === "api") this.cmdYemkApi(parts);
        else if (core === "dsp") this.handleDspCommand(parts);
        else if (core === "hotkey" || core === "hotkeys") this.cmdHotkey(parts);
        else if (core === "shortcut" || core === "shortcuts") this.cmdShortcut(parts);
		else if (core === "layout" || core === "panels") this.cmdLayout(parts);
		else if (core === "scroll") this.handleScrollCommand(parts);
        else if (core === "aa") this.cmdAA(parts);
        else if (core === "fps") this.handleFpsCommand(parts);
        else if (core === "txtanim") this.handleTxtAnimCommand(parts);
        else if (core === "textq" || core === "textquality") this.handleTextQualityCommand(parts);
        else if (core === "neolive") this.handleNeoLiveCommand(parts);
        else if (core === "killservers") this.killAllServers();
        else if (core === "textsize" || core === "font") this.handleTextSizeCommand(parts);
        else if (core === "colors" || core === "colours" || core === "colour" || core === "color") this.handleColorsCommand(parts);
        else if (core === "profile") this.handleProfileCommand(parts);
        else if (core === "radio") this.handleRadioCommand(parts);
        else if (core === "rg") this.cmdRG(parts);
        else if (core === "serve") this.cmdServe(parts);
        else if (core === "ftpd") this.cmdFtpd(parts);
        else if (core === "honeypot") this.cmdHoneypot(parts); else if (core === "libpin") this.cmdLibPin(parts);
        else if (core === "smb") this.cmdSmb(parts);
        else if (core === "console" || core === "logs") this.cmdConsole(parts);
        else if (core === "logbuf") this.cmdLogbuf(parts);
        else if (core === "conlog") this.cmdConlog(parts);
        else if (core === "audio") this.cmdAudio(parts);
        else if (core === "ifconfig" || core === "net" || core === "network") this.cmdIfconfig(parts);
        else if (core === "yemk-pkg") this.cmdPkg(parts);
        else if (core === "guuji") this.cmdGuuji(parts);
        else if (core === "alias" || core === "unalias") { if (Shell.disabledBuiltins[core]) this.err(core + ": command not found"); else this.cmdAlias(parts); }
        else if (core === "sharedir") this.cmdSharedir(parts);
        else if (core === "helper") this.cmdHelper(parts);
        else if (core === "cmd" && parts[1] === "-c") this.cmdCmdOneShot(this.rawTyped);
        else if (core === "cmd" || core === "powershell" || core === "gb") this.summonHelper(core, parts.slice(1), parts.length === 1 ? { attach: true } : undefined);
        else if (core === "session") this.cmdSession(parts);
        else if (Shell.builtin(core, parts)) {}
        else if (core === "sudo" || core === "su" || core === "root") this.cmdRoot(parts);
        else if (core === "whoami") this.cmdWhoami(parts);
        else if (core === "yemk-setup-storage" || core === "setup-storage") this.cmdSetupStorage(parts);
        else if (!Shell.tryScript(parts)) {
            let p0 = parts[0], isDir = false;
            try { let rp = this.fsResolve(p0); if (rp && art1Fso().FolderExists(rp)) isDir = true; } catch (e) { ErrLog.note("Terminal.dispatch:24845", e); }
            if (isDir && Shell.shopt.autocd && Shell.depth === 0 && parts.length === 1) this.handleFsCommand(["fs", "cd", p0]);
            else if (isDir) { this.err("sh: " + p0 + ": Is a directory"); Shell.rc = 126; }
            else if (/[\\\/]|^[A-Za-z]:/.test(p0)) { this.err("sh: " + p0 + ": No such file or directory"); Shell.rc = 127; }
            else { this.err(p0 + ": command not found"); Shell.rc = 127; }
        }
    }
    textInput(files, who) {
        if (!files.length) return Shell.stdin !== null ? Shell.consumeStdin() : null;
        let out = [];
        for (let i = 0; i < files.length; i++) {
            let l = Shell.fileLines(files[i]);
            if (!l) { this.err(who + ": cannot read " + files[i]); return null; }
            out = out.concat(l);
        }
        return out;
    }
    cmdTextSort(parts) {
        let o = this.shortArgs(parts.slice(1), "sort", "nrfubscCVh", "kto", { "numeric-sort": "n", reverse: "r", "ignore-case": "f", unique: "u", "ignore-leading-blanks": "b", stable: "s", check: "c", "version-sort": "V", "human-numeric-sort": "h", key: "k", "field-separator": "t", output: "o" });
        if (!o) return;
        let f = o.f, lines = this.textInput(o.rest, "sort");
        if (!lines && !o.rest.length) { this.err("Usage: sort [-nrfubsVh] [-k F[,F]] [-t SEP] [-o FILE] [FILE...]. Playlist sort: sort <title|artist|album|duration>"); return; }
        if (!lines) return;
        let sep = o.o.t === "\\t" ? "\t" : o.o.t, keys = [];
        for (let spec of (o.multi.k || [])) {
            let m = /^(\d+)(?:\.(\d+))?([bfnrVh]*)(?:,(\d+)(?:\.(\d+))?([bfnrVh]*))?$/.exec(spec);
            if (!m || +m[1] < 1) { this.err("sort: invalid key: " + spec); Shell.rc = 2; return; }
            keys.push({ a: +m[1], ac: +(m[2] || 1), b: m[4] ? +m[4] : 0, bc: +(m[5] || 0), opts: (m[3] || "") + (m[6] || "") });
        }
        if (!keys.length) keys.push({ a: 0, opts: "" });
        const slice = (line, k) => {
            if (!k.a) return line;
            let fields = sep !== undefined ? line.split(sep) : (line.match(/[ \t]*[^ \t]+|[ \t]+$/g) || [""]);
            let glue = sep !== undefined ? sep : "", start = [], at = 0;
            fields.forEach(x => { start.push(at); at += x.length + glue.length; });
            if (k.a > fields.length) return "";
            const blanks = i => fields[i].length - fields[i].replace(/^[ \t]+/, "").length;
            let skipB = sep === undefined && (k.ac > 1 || k.bc > 0) && (f.b || k.opts.indexOf("b") >= 0);
            let from = start[k.a - 1] + (skipB ? blanks(k.a - 1) : 0) + k.ac - 1, to = line.length;
            if (k.b && k.b <= fields.length) to = k.bc ? start[k.b - 1] + (skipB ? blanks(k.b - 1) : 0) + k.bc : start[k.b - 1] + fields[k.b - 1].length;
            return line.slice(from, Math.max(from, to));
        };
        const num = (s, human) => {
            let m = /^[ \t]*(-?(?:\d+(?:\.\d*)?|\.\d+))([KMGTP])?/i.exec(s);
            if (!m) return 0;
            return parseFloat(m[1]) * (human && m[2] ? Math.pow(1024, "KMGTP".indexOf(m[2].toUpperCase()) + 1) : 1);
        };
        const plain = (x, y) => x < y ? -1 : (x > y ? 1 : 0);
        const version = (x, y) => {
            let a = x.match(/\d+|\D+/g) || [], b = y.match(/\d+|\D+/g) || [];
            for (let i = 0; i < a.length && i < b.length; i++) {
                let d = /^\d/.test(a[i]) && /^\d/.test(b[i]) ? Number(a[i]) - Number(b[i]) : plain(a[i], b[i]);
                if (d) return d;
            }
            return a.length - b.length;
        };
        const byKeys = (a, b) => {
            for (let k of keys) {
                let fl = k.opts || ((f.n ? "n" : "") + (f.r ? "r" : "") + (f.f ? "f" : "") + (f.b ? "b" : "") + (f.V ? "V" : "") + (f.h ? "h" : ""));
                let x = slice(a, k), y = slice(b, k), d;
                if (fl.indexOf("b") >= 0 || (k.a && sep === undefined && !k.opts && f.b)) { x = x.replace(/^[ \t]+/, ""); y = y.replace(/^[ \t]+/, ""); }
                if (fl.indexOf("n") >= 0 || fl.indexOf("h") >= 0) d = num(x, fl.indexOf("h") >= 0) - num(y, fl.indexOf("h") >= 0);
                else {
                    if (fl.indexOf("f") >= 0) { x = x.toUpperCase(); y = y.toUpperCase(); }
                    d = fl.indexOf("V") >= 0 ? version(x, y) : plain(x, y);
                }
                if (d) return fl.indexOf("r") >= 0 ? -d : d;
            }
            return 0;
        };
        const full = (a, b) => {
            let d = byKeys(a, b);
            if (d || f.s || f.u) return d;
            d = plain(a, b);
            return f.r ? -d : d;
        };
        if (f.c || f.C) {
            for (let i = 1; i < lines.length; i++) {
                let d = full(lines[i - 1], lines[i]);
                if (d > 0 || (f.u && d === 0)) {
                    if (f.c) this.err("sort: " + (o.rest[0] || "-") + ":" + (i + 1) + ": disorder: " + lines[i]);
                    Shell.rc = 1;
                    return;
                }
            }
            return;
        }
        let rows = lines.map((l, i) => ({ l: l, i: i }));
        rows.sort((a, b) => full(a.l, b.l) || a.i - b.i);
        let result = [], last = null;
        rows.forEach(r => {
            if (f.u && last !== null && byKeys(last, r.l) === 0) return;
            last = r.l;
            result.push(r.l);
        });
        if (o.o.o !== undefined) {
            let p = this.fsResolve(o.o.o);
            if (!this.fsAllow(p, "w", "sort")) return;
            writeTextFile(p, result.length ? result.join("\r\n") + "\r\n" : "", true);
            return;
        }
        let cap = Shell.direct ? 2000 : Infinity;
        result.slice(0, cap).forEach(l => this.out(l));
        if (result.length > cap) this.log("... " + (result.length - cap) + " more lines not shown");
    }
    cmdUniq(parts) {
        let o = this.shortArgs(parts.slice(1), "uniq", "cdui", "fsw", { count: "c", repeated: "d", unique: "u", "ignore-case": "i", "skip-fields": "f", "skip-chars": "s", "check-chars": "w" });
        if (!o) return;
        let f = o.f, lines = this.textInput(o.rest.slice(0, 1), "uniq");
        if (!lines && !o.rest.length) { this.err("Usage: uniq [-cdui] [-f N] [-s N] [-w N] [INPUT [OUTPUT]]"); return; }
        if (!lines) return;
        let skipF = parseInt(o.o.f, 10) || 0, skipC = parseInt(o.o.s, 10) || 0, width = o.o.w !== undefined ? parseInt(o.o.w, 10) : Infinity;
        const key = l => {
            let k = l;
            for (let i = 0; i < skipF; i++) k = k.replace(/^[ \t]*[^ \t]*/, "");
            k = k.substr(skipC, width);
            return f.i ? k.toLowerCase() : k;
        };
        let groups = [];
        lines.forEach(l => {
            let k = key(l), g = groups[groups.length - 1];
            if (g && g.k === k) g.n++; else groups.push({ l: l, k: k, n: 1 });
        });
        let result = [];
        groups.forEach(g => {
            if (f.d && g.n < 2) return;
            if (f.u && g.n > 1) return;
            result.push(f.c ? String(g.n).padStart(7) + " " + g.l : g.l);
        });
        if (o.rest.length > 1) {
            let p = this.fsResolve(o.rest[1]);
            if (!this.fsAllow(p, "w", "uniq")) return;
            writeTextFile(p, result.length ? result.join("\r\n") + "\r\n" : "", true);
            return;
        }
        let cap = Shell.direct ? 2000 : Infinity;
        result.slice(0, cap).forEach(l => this.out(l));
        if (result.length > cap) this.log("... " + (result.length - cap) + " more lines not shown");
    }
	cmdXargs(parts) {
        let o = unixArgs(parts.slice(1), ["I", "n"]);
        if (Shell.stdin === null) { this.err("Usage: ... | xargs [-I {}] [-n N] [command...]"); return; }
        let cmdParts = o.rest.length ? o.rest : ["echo"];
        let repl = o.opts.I, batch = parseInt(o.opts.n || "0", 10) || 0;
        let q = s => "'" + String(s).replace(/'/g, "'\\''") + "'";
        let xIn = Shell.consumeStdin();
        if (repl !== undefined) {
            xIn.filter(l => l !== "").forEach(line => {
                let lineCmd = cmdParts.map(t => t.split(repl).join(line)).map(q).join(" ");
                Shell.run(lineCmd, Shell.name, Shell.args, false);
            });
            return;
        }
        let toks = [];
        xIn.forEach(l => l.trim().split(/\s+/).filter(Boolean).forEach(t => toks.push(t)));
        if (!toks.length) return;
        let step = batch > 0 ? batch : toks.length;
        for (let i = 0; i < toks.length; i += step) {
            let lineCmd = cmdParts.map(q).join(" ") + " " + toks.slice(i, i + step).map(q).join(" ");
            Shell.run(lineCmd, Shell.name, Shell.args, false);
        }
    }
	cmdEcho(parts) {
        let a = parts.slice(1), esc = !!Shell.shopt.xpg_echo, noNl = false;
        while (a.length && /^-[enE]+$/.test(a[0])) {
            for (let q = 1; q < a[0].length; q++) {
                let ch = a[0].charAt(q);
                if (ch === "e") esc = true;
                else if (ch === "E") esc = false;
                else if (ch === "n") noNl = true;
            }
            a.shift();
        }
        let text = a.join(" ");
        if (esc) text = Shell.ansiC(text);
        if (text.indexOf("\n") >= 0) {
            text.split("\n").forEach(l => {
                if (esc && /\x1b\[/.test(l)) { let e = parseAnsiRuns(l); this.out({ text: e.text, runs: e.runs, color: COL_TERM_LOG }); }
                else this.out(l);
            });
            if (noNl && Shell.cap) Shell.cap.noNl = true;
            return;
        }
        if (esc && /\x1b\[/.test(text)) { let e = parseAnsiRuns(text); this.out({ text: e.text, runs: e.runs, color: COL_TERM_LOG }); }
        else if (!noNl || text !== "") this.out(text);
        if (noNl && Shell.cap) Shell.cap.noNl = true;
    }
    cmdDirs(parts) {
        let a = (parts || []).slice(1), clr = false, perLine = false, verbose = false, full = false, idxSpec = null;
        for (let i = 0; i < a.length; i++) {
            let t = a[i];
            if (t === "-c") clr = true;
            else if (t === "-p") perLine = true;
            else if (t === "-v") { verbose = true; perLine = true; }
            else if (t === "-l") full = true;
            else if (/^[+-]\d+$/.test(t)) idxSpec = t;
            else if (/^-[cplv]+$/.test(t)) { clr = clr || t.indexOf("c") >= 0; perLine = perLine || t.indexOf("p") >= 0; if (t.indexOf("v") >= 0) { verbose = true; perLine = true; } full = full || t.indexOf("l") >= 0; }
            else { this.err("dirs: " + t + ": invalid option"); Shell.rc = 2; return; }
        }
        let st = AppState.dirStack || (AppState.dirStack = []);
        if (clr) { st.length = 0; return; }
        let ds = [this.shellCwd()].concat(st.slice().reverse());
        let home = stripSlash(F2kEnv.get("HOME") || "");
        let fmt = p => {
            if (!full && home && p.toLowerCase().indexOf(home.toLowerCase()) === 0 && (p.length === home.length || /[\\\/]/.test(p.charAt(home.length)))) {
                return "~" + p.slice(home.length);
            }
            return p;
        };
        if (idxSpec !== null) {
            let n = parseInt(idxSpec.slice(1), 10);
            let k = idxSpec.charAt(0) === "-" ? (ds.length - 1 - n) : n;
            if (k < 0 || k >= ds.length) { this.err("dirs: " + idxSpec + ": directory stack index out of range"); Shell.rc = 1; return; }
            this.out(fmt(ds[k]));
            return;
        }
        if (perLine) ds.forEach((d, i) => this.out((verbose ? " " + i + "  " : "") + fmt(d)));
        else this.out(ds.map(fmt).join("  "));
    }
    cmdPushd(parts) {
        let st = AppState.dirStack || (AppState.dirStack = []), a = parts.slice(1), noCd = false;
        while (a.length && a[0] === "-n") { noCd = true; a.shift(); }
        let target = a.join(" ").trim(), here = this.shellCwd();
        if (!target) {
            if (!st.length) { this.err("pushd: no other directory"); Shell.rc = 1; return; }
            let top = st.pop();
            if (!noCd && (!this.fsAllow(top, "r", "pushd") || !this.setShellCwd(top))) { st.push(top); Shell.rc = 1; return; }
            if (!noCd) AppState.shellPrev = here;
            st.push(here); this.cmdDirs(["dirs"]); return;
        }
        if (/^[+-]\d+$/.test(target)) {
            let ds = [here].concat(st.slice().reverse()), n = parseInt(target.slice(1), 10);
            let k = target.charAt(0) === "-" ? (ds.length - 1 - n) : n;
            if (k < 0 || k >= ds.length) { this.err("pushd: " + target + ": directory stack index out of range"); Shell.rc = 1; return; }
            let rot = ds.slice(k).concat(ds.slice(0, k));
            if (!noCd) {
                if (!this.fsAllow(rot[0], "r", "pushd") || !this.setShellCwd(rot[0])) { Shell.rc = 1; return; }
                AppState.shellPrev = here;
            }
            AppState.dirStack = rot.slice(1).reverse();
            this.cmdDirs(["dirs"]); return;
        }
        let p = this.fsResolve(target);
        if (!this.fsAllow(p, "r", "pushd")) { Shell.rc = 1; return; }
        if (noCd) {
            try { if (!art1Fso().FolderExists(p)) { this.err("pushd: " + target + ": No such directory"); Shell.rc = 1; return; } } catch (e) { ErrLog.note("Terminal.cmdPushd:25090", e); Shell.rc = 1; return; }
            st.push(p); this.cmdDirs(["dirs"]); return;
        }
        if (!this.setShellCwd(p)) { this.err("pushd: " + target + ": No such directory"); Shell.rc = 1; return; }
        AppState.shellPrev = here; st.push(here); this.cmdDirs(["dirs"]);
    }
    cmdPopd(parts) {
        let st = AppState.dirStack || (AppState.dirStack = []), a = (parts || []).slice(1), noCd = false, idxSpec = null;
        a.forEach(t => { if (t === "-n") noCd = true; else if (/^[+-]\d+$/.test(t)) idxSpec = t; });
        if (!st.length) { this.err("popd: directory stack empty"); Shell.rc = 1; return; }
        if (idxSpec !== null) {
            let ds = [this.shellCwd()].concat(st.slice().reverse()), n = parseInt(idxSpec.slice(1), 10);
            let k = idxSpec.charAt(0) === "-" ? (ds.length - 1 - n) : n;
            if (k < 0 || k >= ds.length) { this.err("popd: " + idxSpec + ": directory stack index out of range"); Shell.rc = 1; return; }
            if (k === 0) {
                let top = st.pop(), here = this.shellCwd();
                if (!noCd && (!this.fsAllow(top, "r", "popd") || !this.setShellCwd(top))) { st.push(top); Shell.rc = 1; return; }
                if (!noCd) AppState.shellPrev = here;
            } else {
                ds.splice(k, 1);
                AppState.dirStack = ds.slice(1).reverse();
            }
            this.cmdDirs(["dirs"]); return;
        }
        let top = st.pop(), here = this.shellCwd();
        if (!noCd && (!this.fsAllow(top, "r", "popd") || !this.setShellCwd(top))) { st.push(top); Shell.rc = 1; return; }
        if (!noCd) AppState.shellPrev = here;
        this.cmdDirs(["dirs"]);
    }
    cmdRealpath(parts) {
        let a = parts.slice(1).filter(Boolean);
        if (!a.length) { this.err("Usage: realpath <path>..."); return; }
        a.forEach(p => this.out(this.fsResolve(p)));
    }
	cmdHost(parts) {
		let sub = String(parts[1] || "").toLowerCase();
		if (sub === "auto" || sub === "smp" || sub === "jsplitter") {
			Host.setForce(sub); RenderMode.apply();
			this.log("[OK] host = " + Host.label() + ", render: " + RenderMode.label()); return;
		}
		if (sub === "render") {
			let v = String(parts[2] || "").toLowerCase();
			if (["auto", "gdi", "d2d"].indexOf(v) < 0) { this.log("Usage: host render <auto|gdi|d2d>"); return; }
			RenderMode.pref = v; RenderMode.save(); if (SessionKeep.on) SessionKeep.save(AppState.terminalLogs); PaneKeep.save();
			this.log("[OK] render: " + v + ", reloading panel"); window.Reload(); return;
		}
		if (sub === "probe") {
			let k = []; try { for (let n in window) k.push(n); } catch (e) { ErrLog.note("Terminal.cmdHost:25137", e); }
			this.log("window: " + (k.join(", ") || "(not enumerable)")); return;
		}
		Host.detect();
		this.log("[*] host: " + Host.label() + "   render: " + RenderMode.label(),
				 "    installed: " + (Host.found.map(f => f.id + " " + f.ver).join(", ") || "none found"));
	}
    cmdWhich(parts) {
        let names = parts.slice(1).filter(a => a && a.charAt(0) !== "-"), allOk = true, al = Shell.getAliases();
        if (!names.length) { this.err("Usage: which <name>..."); return; }
        names.forEach(n => {
            let l = n.toLowerCase();
            if (hasOwn(Shell.funcs, n)) { this.out(n + " is a function"); return; }
            if (hasOwn(al, n)) { this.out(n + ": aliased to `" + al[n] + "'"); return; }
            if (Shell.isBuiltin(l)) { this.out(n + ": shell builtin"); return; }
            if (Shell.internalUtils.indexOf(l) >= 0) { this.out(n + ": internal utility"); return; }
            if (TAB_CMDS.indexOf(l) >= 0 || FS_DIRECT.indexOf(l) >= 0) { this.out(n + ": f2k command"); return; }
            let f = Shell.find(n, true);
            if (f) { this.out(f); return; }
            this.err(n + ": not found"); allOk = false;
        });
        if (!allOk) Shell.rc = 1;
    }
    cmdType(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, allOk = true, al = Shell.getAliases();
        if (!o.rest.length) return;
        o.rest.forEach(n => {
            let l = n.toLowerCase(), hits = [];
            if (!f.P && hasOwn(al, n)) hits.push({ kind: "alias", out: f.t ? "alias" : (f.p ? "" : n + " is aliased to `" + al[n] + "'") });
            if (!f.P && Shell.keywords.indexOf(n) >= 0) hits.push({ kind: "keyword", out: f.t ? "keyword" : (f.p ? "" : n + " is a shell keyword") });
            if (!f.P && hasOwn(Shell.funcs, n)) hits.push({ kind: "function", out: f.t ? "function" : (f.p ? "" : n + " is a function") });
            if (!f.P && Shell.isBuiltin(l)) hits.push({ kind: "builtin", out: f.t ? "builtin" : (f.p ? "" : n + " is a shell builtin") });
            let isUtil = Shell.bashBuiltins.indexOf(l) < 0 && (Shell.internalUtils.indexOf(l) >= 0 || TAB_CMDS.indexOf(l) >= 0 || FS_DIRECT.indexOf(l) >= 0);
            if (!f.P && isUtil) hits.push({ kind: "file", out: f.t ? "file" : (f.p ? n : n + " is " + n) });
            let fp = Shell.find(n, true);
            if (fp) hits.push({ kind: "file", out: f.t ? "file" : ((f.p || f.P) ? fp : (hasOwn(Shell.hashMap, n) ? n + " is hashed (" + fp + ")" : n + " is " + fp)) });
            else if (f.P && isUtil) hits.push({ kind: "file", out: f.t ? "file" : n });
            if (!hits.length) {
                if (!f.t && !f.p && !f.P) this.err("-bash: type: " + n + ": not found");
                allOk = false;
                return;
            }
            let show = f.a ? hits : [hits[0]];
            show.forEach(h => { if (h.out) this.out(h.out); });
        });
        if (!allOk) Shell.rc = 1;
    }
    pathRoot(p) {
        let m = /^(?:[A-Za-z]:[\\\/]?|\\\\[^\\\/]+[\\\/][^\\\/]+|\/\/[^\/]+\/[^\/]+|[\\\/])/.exec(p);
        return m ? m[0] : "";
    }
    cmdBasename(parts) {
        let a = parts.slice(1), sfx = "", many = false;
        while (a.length && /^-./.test(a[0])) {
            let f = a.shift();
            if (f === "--") break;
            if (f === "-a") many = true;
            else if (f === "-s") { sfx = a.shift() || ""; many = true; }
            else { this.err("basename: unknown option " + f); return; }
        }
        if (!a.length) { this.err("Usage: basename <path> [suffix]"); return; }
        if (!many) { if (a.length > 1) sfx = a[1]; a = [a[0]]; }
        a.forEach(p => {
            let root = this.pathRoot(p), rest = p.slice(root.length).replace(/[\\\/]+$/, "");
            if (!rest) { this.out(root); return; }
            let b = rest.replace(/^.*[\\\/]/, "");
            if (sfx && b.length > sfx.length && b.slice(-sfx.length) === sfx) b = b.slice(0, -sfx.length);
            this.out(b);
        });
    }
    cmdDirname(parts) {
        let a = parts.slice(1);
        if (a[0] === "--") a.shift();
        if (!a.length) { this.err("Usage: dirname <path>"); return; }
        a.forEach(p => {
            let root = this.pathRoot(p), rest = p.slice(root.length).replace(/[\\\/]+$/, "");
            if (!rest) { this.out(root || "."); return; }
            let at = Math.max(rest.lastIndexOf("/"), rest.lastIndexOf("\\"));
            if (at < 0) { this.out(root || "."); return; }
            this.out(root + rest.slice(0, at).replace(/[\\\/]+$/, ""));
        });
    }
    cmdCygpath(parts) {
        let mode = "u", absolute = false, list = false, names = [];
        for (let i = 1; i < parts.length; i++) {
            let x = parts[i];
            if (/^-[wumap]+$/.test(x)) {
                for (let ch of x.slice(1)) {
                    if (ch === "a") absolute = true;
                    else if (ch === "p") list = true;
                    else mode = ch;
                }
            } else if (x.charAt(0) === "-" && x.length > 1) { this.err("cygpath: unsupported option " + x); return; }
            else names.push(x);
        }
        if (!names.length) { this.err("Usage: cygpath [-w|-u|-m] [-a] [-p] PATH..."); return; }
        const one = p => {
            let w = p, d = /^\/(?:cygdrive\/)?([A-Za-z])(?=\/|$)/.exec(w);
            if (d) w = d[1].toUpperCase() + ":" + (w.slice(d[0].length) || "/");
            if (absolute) w = this.fsResolve(w);
            if (mode === "w") return w.replace(/\//g, "\\");
            w = w.replace(/\\/g, "/");
            if (mode === "m") return w;
            return w.replace(/^([A-Za-z]):(?=\/|$)/, (m, l) => "/" + l.toLowerCase());
        };
        names.forEach(n => {
            if (!list) { this.out(one(n)); return; }
            let fromWin = n.indexOf(";") >= 0 || /^[A-Za-z]:/.test(n);
            let items = n.split(fromWin ? ";" : ":").filter(Boolean);
            this.out(items.map(one).join(mode === "u" ? ":" : ";"));
        });
    }
    cmdPrintf(parts) {
        let a = parts.slice(1), into = null;
        while (a.length && a[0] === "-v") {
            into = a[1];
            if (!into) { this.err("Usage: printf [-v var] format [arguments]"); return; }
            a = a.slice(2);
        }
        if (a[0] === "--") a.shift();
        if (into !== null) {
            let am = /^([A-Za-z_]\w*)(?:\[([^\]]*)\])?$/.exec(into);
            if (!am) { this.err("Usage: printf -v VAR FORMAT [ARGS...]"); return; }
            if (Shell.ro[am[1]]) { this.err("[!] printf: " + am[1] + ": readonly variable"); return; }
            let prev = Shell.cap, got;
            Shell.cap = [];
            try { this.cmdPrintf([parts[0]].concat(a)); } finally { got = Shell.cap; Shell.cap = prev; }
            let val = got.map(entryText).join("\n") + (got.length && !got.noNl ? "\n" : "");
            if (am[2] !== undefined) Shell.assign([am[1], val, am[2], false]);
            else Shell.vars[Shell.deref(am[1])] = val;
            return;
        }
        let fmt = a[0];
        if (fmt === undefined) { this.err("Usage: printf FORMAT [ARGS...]"); return; }
        let args = a.slice(1), ai = 0, rendered = "", stop = false, bad = false, badFmt = false;
        let esc = (s, isB) => {
            let out = "", k = 0;
            s = String(s);
            while (k < s.length) {
                let ch = s.charAt(k);
                if (ch !== "\\" || k + 1 >= s.length) { out += ch; k++; continue; }
                let nx = s.charAt(k + 1);
                if (isB && nx === "c") { stop = true; break; }
                if (nx === "n") { out += "\n"; k += 2; }
                else if (nx === "t") { out += "\t"; k += 2; }
                else if (nx === "r") { out += "\r"; k += 2; }
                else if (nx === "a") { out += "\x07"; k += 2; }
                else if (nx === "b") { out += "\b"; k += 2; }
                else if (nx === "e" || nx === "E") { out += "\x1b"; k += 2; }
                else if (nx === "f") { out += "\f"; k += 2; }
                else if (nx === "v") { out += "\v"; k += 2; }
                else if (nx === "\\" || nx === '"' || nx === "'") { out += nx; k += 2; }
                else if (nx === "x") {
                    let mh = /^[0-9a-fA-F]{1,2}/.exec(s.slice(k + 2));
                    if (mh) { out += String.fromCharCode(parseInt(mh[0], 16)); k += 2 + mh[0].length; }
                    else { out += "\\x"; k += 2; }
                } else if (nx === "u" || nx === "U") {
                    let mu = new RegExp("^[0-9a-fA-F]{1," + (nx === "u" ? 4 : 8) + "}").exec(s.slice(k + 2));
                    if (mu) { out += String.fromCodePoint ? String.fromCodePoint(parseInt(mu[0], 16)) : String.fromCharCode(parseInt(mu[0], 16)); k += 2 + mu[0].length; }
                    else { out += "\\" + nx; k += 2; }
                } else if ((isB && nx === "0") || (!isB && /[0-7]/.test(nx))) {
                    let off = (isB && nx === "0") ? 2 : 1;
                    let mo = /^[0-7]{1,3}/.exec(s.slice(k + off));
                    if (mo) { out += String.fromCharCode(parseInt(mo[0], 8) & 255); k += off + mo[0].length; }
                    else { out += (isB ? "\0" : "\\" + nx); k += 2; }
                } else { out += "\\" + nx; k += 2; }
            }
            return out;
        };
        let parseIntArg = (raw) => {
            let sv = String(raw === undefined ? "" : raw).trim();
            if (sv === "") return { ok: true, n: 0, bi: typeof BigInt === "function" ? 0 : 0 };
            if ((sv.charAt(0) === "'" || sv.charAt(0) === '"') && sv.length >= 2) {
                let code = sv.charCodeAt(1);
                return { ok: true, n: code, bi: typeof BigInt === "function" ? BigInt(code) : code };
            }
            let sign = 1;
            if (sv.charAt(0) === "-") { sign = -1; sv = sv.slice(1); }
            else if (sv.charAt(0) === "+") sv = sv.slice(1);
            let radix = 10;
            if (/^0[xX][0-9a-fA-F]+$/.test(sv)) { radix = 16; sv = sv.slice(2); }
            else if (/^0[0-7]+$/.test(sv)) radix = 8;
            else if (!/^\d+$/.test(sv)) { this.err("printf: " + raw + ": invalid number"); bad = true; return { ok: false, n: 0, bi: typeof BigInt === "function" ? 0 : 0 }; }
            let n = sign * parseInt(sv, radix);
            if (typeof BigInt === "function") {
                let bi = BigInt((radix === 16 ? "0x" : radix === 8 ? "0o" : "") + sv);
                if (sign < 0) bi = -bi;
                return { ok: true, n: n, bi: bi };
            }
            return { ok: true, n: n, bi: n };
        };
        let fstr = esc(fmt, false);
        do {
            let startAi = ai, i = 0;
            while (i < fstr.length && !stop) {
                let ch = fstr.charAt(i);
                if (ch !== "%") { rendered += ch; i++; continue; }
                if (fstr.charAt(i + 1) === "%") { rendered += "%"; i += 2; continue; }
				let tm = /^%(-?)(\d*)\(([^)]*)\)T/.exec(fstr.slice(i));
                if (tm) {
                    i += tm[0].length;
                    let raw = ai < args.length ? args[ai++] : "";
                    let d = (raw === "" || raw === "-1") ? new Date()
                          : (raw === "-2" ? new Date(AppState.startTime) : new Date(parseIntArg(raw).n * 1000));
                    let tfmt = tm[3] || "%X";
                    let prevCap = Shell.cap, held = [];
                    Shell.cap = held;
                    try { this.cmdDate(["date", "-d", "@" + Math.floor(d.getTime() / 1000), "+" + tfmt]); }
                    finally { Shell.cap = prevCap; }
                    let ts = held.map(entryText).join("\n");
                    let w = tm[2] ? parseInt(tm[2], 10) : 0;
                    if (w > ts.length) ts = tm[1] === "-" ? ts.padEnd(w) : ts.padStart(w);
                    rendered += ts;
                    continue;
                }
                let m = /^%([-+ #0]*)(?:(\*|\d+))?(?:\.(\*|\d*))?([sdfFeEgGxXoucqb])/.exec(fstr.slice(i));
                if (!m) { this.err("printf: `" + fstr.slice(i) + "': invalid format character"); bad = true; badFmt = true; break; }
                i += m[0].length;
                let fl = m[1], wSpec = m[2], pSpec = m[3], t = m[4];
                let left = fl.indexOf("-") >= 0, plus = fl.indexOf("+") >= 0, space = fl.indexOf(" ") >= 0;
                let alt = fl.indexOf("#") >= 0, zero = fl.indexOf("0") >= 0 && !left;
                let width = 0, prec = -1;
                if (wSpec === "*") {
                    let wv = parseIntArg(args[ai++]).n;
                    if (wv < 0) { left = true; zero = false; width = -wv; } else width = wv;
                } else if (wSpec !== undefined) width = parseInt(wSpec, 10) || 0;
                if (pSpec === "*") {
                    let pv = parseIntArg(args[ai++]).n;
                    prec = pv < 0 ? -1 : pv;
                } else if (pSpec !== undefined) prec = pSpec === "" ? 0 : (parseInt(pSpec, 10) || 0);
                let raw = ai < args.length ? args[ai++] : "";
                let out = "", prefix = "";
                if (t === "s") {
                    out = String(raw);
                    if (prec >= 0) out = out.slice(0, prec);
                } else if (t === "b") {
                    out = esc(String(raw), true);
                    if (prec >= 0) out = out.slice(0, prec);
                } else if (t === "q") {
                    let sv = String(raw);
                    out = sv === "" ? "''" : (/^[A-Za-z0-9_@%+=:,./-]+$/.test(sv) ? sv : "'" + sv.replace(/'/g, "'\\''") + "'");
                } else if (t === "c") {
                    out = String(raw).length ? String(raw).charAt(0) : "\0";
                } else if (t === "d" || t === "i" || t === "u" || t === "o" || t === "x" || t === "X") {
                    let p = parseIntArg(raw);
                    if (t === "d" || t === "i") {
                        let neg = typeof BigInt === "function" ? (p.bi < 0) : (p.n < 0);
                        let absStr = typeof BigInt === "function" ? (neg ? -p.bi : p.bi).toString(10) : String(Math.abs(p.n));
                        if (neg) prefix = "-"; else if (plus) prefix = "+"; else if (space) prefix = " ";
                        if (prec === 0 && absStr === "0") absStr = "";
                        else if (prec > absStr.length) absStr = "0".repeat(prec - absStr.length) + absStr;
                        out = absStr;
                    } else {
                        let base = t === "u" ? 10 : (t === "o" ? 8 : 16), digits;
                        if (typeof BigInt === "function") {
                            let u64 = BigInt.asUintN(64, p.bi);
                            digits = u64.toString(base);
                        } else {
                            digits = (p.n >>> 0).toString(base);
                        }
                        if (t === "X") digits = digits.toUpperCase();
                        if (alt && digits !== "0") {
                            if (t === "o") { if (prec <= digits.length) prefix = "0"; }
                            else if (t === "x") prefix = "0x";
                            else if (t === "X") prefix = "0X";
                        }
                        if (prec === 0 && digits === "0") digits = (alt && t === "o") ? "0" : "";
                        else if (prec > digits.length) digits = "0".repeat(prec - digits.length) + digits;
                        out = digits;
                    }
                    if (zero && prec < 0 && width > prefix.length + out.length) {
                        out = "0".repeat(width - prefix.length - out.length) + out;
                    }
                    out = prefix + out;
                } else {
                    let num = Number(String(raw).trim() || 0);
                    if (isNaN(num)) { this.err("printf: " + raw + ": invalid number"); bad = true; num = 0; }
                    let dp = prec >= 0 ? prec : 6;
                    let neg = num < 0 || Object.is(num, -0);
                    let anum = Math.abs(num);
                    if (neg) prefix = "-"; else if (plus) prefix = "+"; else if (space) prefix = " ";
                    let body = "";
                    if (t === "f" || t === "F") body = anum.toFixed(dp);
                    else if (t === "e" || t === "E") {
                        body = anum.toExponential(dp).replace(/e([+-])(\d)$/, "e$10$2");
                        if (t === "E") body = body.toUpperCase();
                    } else {
                        let gp = dp === 0 ? 1 : dp;
                        body = anum.toPrecision(gp);
                        if (!alt && body.indexOf(".") >= 0) {
                            if (body.indexOf("e") >= 0) body = body.replace(/\.?0+(e)/i, "$1");
                            else body = body.replace(/\.?0+$/, "");
                        }
                        body = body.replace(/e([+-])(\d)$/, "e$10$2");
                        if (t === "G") body = body.toUpperCase();
                    }
                    if (zero && width > prefix.length + body.length) body = "0".repeat(width - prefix.length - body.length) + body;
                    out = prefix + body;
                }
                if (width > out.length) {
                    let pad = " ".repeat(width - out.length);
                    out = left ? (out + pad) : (pad + out);
                }
                rendered += out;
                if (stop) break;
            }
            if (ai === startAi || stop || badFmt) break;
        } while (ai < args.length);
        let endedNl = rendered.length > 0 && rendered.charAt(rendered.length - 1) === "\n";
        let lines = rendered.split("\n");
        if (endedNl) lines.pop();
        if (lines.length === 1 && lines[0] === "" && !endedNl) lines = [];
        lines.forEach(l => this.out(l));
        if (!endedNl && Shell.cap) Shell.cap.noNl = true;
        if (bad) Shell.rc = 1;
    }
    cmdTr(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, comp = !!(f.c || f.C);
        if (Shell.stdin === null) { this.err("Usage: ... | tr [-cds] SET1 [SET2]"); return; }
        let s1 = o.rest[0] || "", s2 = o.rest[1] || "";
        let classes = {
            lower: "abcdefghijklmnopqrstuvwxyz",
            upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
            digit: "0123456789",
            alpha: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
            alnum: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
            space: "\t\n\v\f\r ",
            blank: "\t ",
            punct: "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~"
        };
        let expandSet = s => {
            s = String(s).replace(/\[:([a-z]+):\]/g, (_, nm) => hasOwn(classes, nm) ? classes[nm] : _);
            s = s.replace(/\\n/g, "\n").replace(/\\t/g, "\t").replace(/\\r/g, "\r").replace(/\\\\/g, "\\");
            let out = "";
            for (let i = 0; i < s.length; i++) {
                if (i + 2 < s.length && s.charAt(i + 1) === "-") {
                    let c0 = s.charCodeAt(i), c1 = s.charCodeAt(i + 2);
                    for (let c = c0; c <= c1 && out.length < 512; c++) out += String.fromCharCode(c);
                    i += 2;
                } else out += s.charAt(i);
            }
            return out;
        };
        let a = expandSet(s1), b = expandSet(s2);
        if (comp) {
            let ca = "";
            for (let c = 0; c < 256; c++) { let ch = String.fromCharCode(c); if (a.indexOf(ch) < 0) ca += ch; }
            a = ca;
        }
        if (!a) { this.err("Usage: ... | tr [-cds] SET1 [SET2]"); return; }
        let rawLines = Shell.consumeStdin();
        let full = rawLines.length ? rawLines.join("\n") + (rawLines.noNl ? "" : "\n") : "";
        let res = "", prev = "";
        for (let i = 0; i < full.length; i++) {
            let ch = full.charAt(i), idx = a.indexOf(ch);
            if (f.d && idx >= 0) continue;
            let mapped = (!f.d && idx >= 0 && b.length) ? b.charAt(Math.min(idx, b.length - 1)) : ch;
            if (f.s && mapped === prev && ((f.d && b.indexOf(mapped) >= 0) || (!f.d && (idx >= 0 || b.indexOf(mapped) >= 0)))) continue;
            res += mapped; prev = mapped;
        }
        let endedNl = res.length > 0 && res.charAt(res.length - 1) === "\n";
        let outLines = res.split("\n");
        if (endedNl) outLines.pop();
        if (outLines.length === 1 && outLines[0] === "" && !endedNl) outLines = [];
        outLines.forEach(l => this.out(l));
        if (!endedNl && Shell.cap) Shell.cap.noNl = true;
    }
    cmdTee(parts) {
        let o = unixArgs(parts.slice(1)), app = !!o.flags.a;
        if (Shell.stdin === null) { this.err("Usage: ... | tee [-a] FILE..."); return; }
        let lines = Shell.consumeStdin();
        lines.forEach(l => this.out(l));
        if (lines.noNl && Shell.cap) Shell.cap.noNl = true;
        let text = lines.join("\r\n") + (lines.length && !lines.noNl ? "\r\n" : "");
        o.rest.forEach(spec => {
            if (spec === "/dev/null") return;
            let p = this.fsResolve(spec);
            if (!this.fsAllow(p, "w", "tee")) return;
            try {
                let body = text;
                if (app && art1Fso().FileExists(p)) {
                    let old = readTextUtf8(p) || "";
                    if (old.length && !/\n$/.test(old)) old += "\r\n";
                    body = old + text;
                }
                writeTextFile(p, body, true);
            } catch (e) { ErrLog.note("Terminal.cmdTee:25523", e); this.err("tee: " + spec + ": " + e.message); }
        });
    }
    cmdNl(parts) {
        let o = this.shortArgs(parts.slice(1), "nl", "", "bwsvin", {});
        if (!o) return;
        let lines = this.textInput(o.rest, "nl");
        if (!lines) { this.err("Usage: nl [-ba] [-w N] [-s SEP] [-v START] [-i STEP] [-n ln|rn|rz] [FILE...]"); return; }
        let style = o.o.b || "t", w = parseInt(o.o.w, 10) || 6, s = o.o.s !== undefined ? o.o.s : "\t", fmt = o.o.n || "rn";
        let n = o.o.v !== undefined ? parseInt(o.o.v, 10) : 1, step = o.o.i !== undefined ? parseInt(o.o.i, 10) : 1;
        lines.forEach(l => {
            if (style === "n" || (style === "t" && l === "")) { this.out(" ".repeat(w + s.length) + l); return; }
            let t = String(n);
            n += step;
            t = fmt === "ln" ? t.padEnd(w) : t.padStart(w, fmt === "rz" ? "0" : " ");
            this.out(t + s + l);
        });
    }
    cmdTac(parts) {
        let o = unixArgs(parts.slice(1)), lines = this.textInput(o.rest, "tac");
        if (!lines) { this.err("Usage: tac [FILE...] or pipe into it."); return; }
        for (let i = lines.length - 1; i >= 0; i--) this.out(lines[i]);
    }
    cmdRev(parts) {
        let o = unixArgs(parts.slice(1)), lines = this.textInput(o.rest, "rev");
        if (!lines) { this.err("Usage: rev [FILE...] or pipe into it."); return; }
        lines.forEach(l => this.out(Array.from(l).reverse().join("")));
    }
    awkCompile(program) {
        const toks = [];
        let i = 0, src = String(program);
        const fail = msg => { throw new Error(msg); };
        const escapes = { n: "\n", t: "\t", r: "\r", "\\": "\\", '"': '"', "/": "/", a: "\x07", b: "\b", f: "\f", v: "\v" };
        while (i < src.length) {
            let c = src.charAt(i), rest = src.slice(i), m;
            if (c === " " || c === "\t" || c === "\r") { i++; continue; }
            if (c === "\\" && src.charAt(i + 1) === "\n") { i += 2; continue; }
            if (c === "#") { while (i < src.length && src.charAt(i) !== "\n") i++; continue; }
            if (c === "\n") { toks.push({ t: "nl", v: "\n" }); i++; continue; }
            if (c === '"') {
                let s = "";
                for (i++; i < src.length && src.charAt(i) !== '"'; i++) {
                    let ch = src.charAt(i);
                    if (ch === "\\" && i + 1 < src.length) { let nx = src.charAt(++i); s += hasOwn(escapes, nx) ? escapes[nx] : "\\" + nx; }
                    else s += ch;
                }
                if (i >= src.length) fail("unterminated string");
                i++; toks.push({ t: "str", v: s }); continue;
            }
            let last = toks[toks.length - 1];
            let divOk = last && (last.t === "num" || last.t === "str" || last.t === "name" || last.v === ")" || last.v === "]" || last.v === "++" || last.v === "--");
            if (c === "/" && !divOk) {
                let s = "", inClass = false;
                for (i++; i < src.length && (inClass || src.charAt(i) !== "/"); i++) {
                    let ch = src.charAt(i);
                    if (ch === "\n") fail("unterminated regex");
                    if (ch === "\\" && i + 1 < src.length) { let nx = src.charAt(++i); s += nx === "/" ? "/" : "\\" + nx; continue; }
                    if (ch === "[") inClass = true; else if (ch === "]") inClass = false;
                    s += ch;
                }
                if (i >= src.length) fail("unterminated regex");
                i++; toks.push({ t: "re", v: s }); continue;
            }
            if ((m = /^(?:0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)/.exec(rest))) { toks.push({ t: "num", v: Number(m[0]) }); i += m[0].length; continue; }
            if ((m = /^[A-Za-z_]\w*/.exec(rest))) {
                i += m[0].length;
                toks.push({ t: "name", v: m[0], call: src.charAt(i) === "(" });
                continue;
            }
            if ((m = /^(?:\+=|-=|\*=|\/=|%=|\^=|==|!=|<=|>=|&&|\|\||\+\+|--|!~|>>|[-+*\/%^=<>!~?:,;(){}\[\]$|])/.exec(rest))) { toks.push({ t: "op", v: m[0] }); i += m[0].length; continue; }
            fail("unexpected character '" + c + "'");
        }
        let p = 0;
        const peek = () => toks[p] || { t: "eof", v: "" };
        const next = () => toks[p++] || { t: "eof", v: "" };
        const is = v => { let k = peek(); return (k.t === "op" || k.t === "nl" || k.t === "name") && k.v === v; };
        const eat = v => { if (is(v)) { p++; return true; } return false; };
        const need = v => { if (!eat(v)) fail("expected '" + v + "' near '" + peek().v + "'"); };
        const skipNl = () => { while (eat("\n")) {} };
        const skipSep = () => { while (eat("\n") || eat(";")) {} };
        const keywords = ["BEGIN", "END", "if", "else", "while", "for", "do", "break", "continue", "next", "exit", "delete", "print", "printf", "in", "function", "getline", "return"];
        const startsTerm = () => {
            let k = peek();
            if (k.t === "num" || k.t === "str" || k.t === "re") return k.t !== "re";
            if (k.t === "name") return keywords.indexOf(k.v) < 0;
            return k.v === "$" || k.v === "(" || k.v === "!" || k.v === "++" || k.v === "--";
        };
        const isLval = n => n.k === "var" || n.k === "field" || n.k === "idx";
        const expr = noGt => assign(noGt);
        const assign = noGt => {
            let l = ternary(noGt), k = peek();
            if (k.t === "op" && /^(?:=|\+=|-=|\*=|\/=|%=|\^=)$/.test(k.v)) {
                if (!isLval(l)) fail("cannot assign to that");
                p++; skipNl();
                return { k: "set", op: k.v, l: l, r: assign(noGt) };
            }
            return l;
        };
        const ternary = noGt => {
            let c = or(noGt);
            if (!eat("?")) return c;
            skipNl();
            let a = ternary(noGt); skipNl(); need(":"); skipNl();
            return { k: "tern", c: c, a: a, b: ternary(noGt) };
        };
        const or = noGt => { let l = and(noGt); while (eat("||")) { skipNl(); l = { k: "or", l: l, r: and(noGt) }; } return l; };
        const and = noGt => { let l = inExpr(noGt); while (eat("&&")) { skipNl(); l = { k: "and", l: l, r: inExpr(noGt) }; } return l; };
        const inExpr = noGt => {
            let l = match(noGt);
            while (eat("in")) l = { k: "in", keys: [l], name: next().v };
            return l;
        };
        const match = noGt => {
            let l = compare(noGt);
            while (is("~") || is("!~")) { let neg = next().v === "!~"; l = { k: "match", neg: neg, l: l, r: compare(noGt) }; }
            return l;
        };
        const compare = noGt => {
            let l = concat(), k = peek();
            if (k.t === "op" && /^(?:<|<=|==|!=|>=|>)$/.test(k.v) && !(noGt && k.v === ">")) { p++; return { k: "cmp", op: k.v, l: l, r: concat() }; }
            return l;
        };
        const concat = () => { let l = additive(); while (startsTerm()) l = { k: "cat", l: l, r: additive() }; return l; };
        const additive = () => { let l = mul(); while (is("+") || is("-")) { let op = next().v; l = { k: "bin", op: op, l: l, r: mul() }; } return l; };
        const mul = () => { let l = unary(); while (is("*") || is("/") || is("%")) { let op = next().v; l = { k: "bin", op: op, l: l, r: unary() }; } return l; };
        const unary = () => {
            if (eat("!")) return { k: "not", e: unary() };
            if (eat("-")) return { k: "neg", e: unary() };
            if (eat("+")) return { k: "pos", e: unary() };
            return power();
        };
        const power = () => { let l = incdec(); if (eat("^")) return { k: "bin", op: "^", l: l, r: unary() }; return l; };
        const incdec = () => {
            if (is("++") || is("--")) { let op = next().v, e = incdec(); if (!isLval(e)) fail("bad " + op); return { k: "pre", op: op, e: e }; }
            let e = primary();
            if ((is("++") || is("--")) && isLval(e)) return { k: "post", op: next().v, e: e };
            return e;
        };
        const primary = () => {
            let k = next();
            if (k.t === "num") return { k: "num", v: k.v };
            if (k.t === "str") return { k: "str", v: k.v };
            if (k.t === "re") return { k: "re", v: k.v };
            if (k.v === "$") return { k: "field", e: primary() };
            if (k.v === "(") {
                skipNl();
                let list = [expr(false)];
                while (eat(",")) { skipNl(); list.push(expr(false)); }
                need(")");
                if (list.length > 1) {
                    if (eat("in")) return { k: "in", keys: list, name: next().v };
                    return { k: "group", list: list };
                }
                return { k: "paren", e: list[0] };
            }
            if (k.t === "name") {
                if (k.v === "getline") fail("getline is not supported");
                if (keywords.indexOf(k.v) >= 0) fail("syntax error near '" + k.v + "'");
                if (eat("[")) {
                    let keys = [expr(false)];
                    while (eat(",")) keys.push(expr(false));
                    need("]");
                    return { k: "idx", name: k.v, keys: keys };
                }
                const builtin = ["length", "substr", "index", "split", "sub", "gsub", "match", "sprintf", "toupper", "tolower", "int", "sqrt", "log", "exp", "rand", "srand", "sin", "cos", "atan2"];
                if (builtin.indexOf(k.v) >= 0) {
                    let args = [];
                    if (eat("(")) {
                        skipNl();
                        if (!is(")")) do { skipNl(); args.push(expr(false)); } while (eat(","));
                        need(")");
                    } else if (k.v !== "length") fail("expected '(' after " + k.v);
                    return { k: "call", name: k.v, args: args };
                }
                if (k.call) fail("user functions are not supported: " + k.v);
                return { k: "var", name: k.v };
            }
            fail("syntax error near '" + k.v + "'");
        };
        const printArgs = () => {
            let args = [];
            const done = () => is(";") || is("\n") || is("}") || peek().t === "eof" || is(">") || is(">>") || is("|");
            if (!done()) do { skipNl(); args.push(expr(true)); } while (eat(","));
            if (args.length === 1 && args[0].k === "group") args = args[0].list;
            if (is(">") || is(">>") || is("|")) fail("redirect inside awk is not supported (redirect the whole awk command)");
            return args;
        };
        const block = () => {
            need("{");
            let list = [];
            skipSep();
            while (!eat("}")) {
                if (peek().t === "eof") fail("missing }");
                list.push(statement());
                skipSep();
            }
            return { k: "block", list: list };
        };
        const statement = () => {
            if (is("{")) return block();
            if (eat(";")) return { k: "block", list: [] };
            if (eat("if")) {
                need("("); let c = expr(false); need(")"); skipNl();
                let a = statement(), save = p;
                skipSep();
                if (eat("else")) { skipNl(); return { k: "if", c: c, a: a, b: statement() }; }
                p = save;
                return { k: "if", c: c, a: a, b: null };
            }
            if (eat("while")) { need("("); let c = expr(false); need(")"); skipNl(); return { k: "for", init: null, c: c, step: null, body: statement() }; }
            if (eat("do")) {
                skipNl(); let body = statement(); skipSep(); need("while"); need("("); let c = expr(false); need(")");
                return { k: "do", c: c, body: body };
            }
            if (eat("for")) {
                need("(");
                if (peek().t === "name" && toks[p + 1] && toks[p + 1].v === "in" && toks[p + 3] && toks[p + 3].v === ")") {
                    let v = next().v; next(); let name = next().v; next(); skipNl();
                    return { k: "forin", v: v, name: name, body: statement() };
                }
                let init = is(";") ? null : simple(); need(";"); skipNl();
                let c = is(";") ? null : expr(false); need(";"); skipNl();
                let step = is(")") ? null : simple(); need(")"); skipNl();
                return { k: "for", init: init, c: c, step: step, body: statement() };
            }
            return simple();
        };
        const simple = () => {
            if (eat("print")) return { k: "print", args: printArgs() };
            if (eat("printf")) return { k: "printf", args: printArgs() };
            if (eat("break")) return { k: "break" };
            if (eat("continue")) return { k: "continue" };
            if (eat("next")) return { k: "next" };
            if (eat("exit")) return { k: "exit", e: (is(";") || is("\n") || is("}") || peek().t === "eof") ? null : expr(false) };
            if (eat("delete")) {
                let name = next().v, keys = null;
                if (eat("[")) { keys = [expr(false)]; while (eat(",")) keys.push(expr(false)); need("]"); }
                return { k: "delete", name: name, keys: keys };
            }
            return { k: "expr", e: expr(false) };
        };
        let rules = [];
        skipSep();
        while (peek().t !== "eof") {
            if (is("function")) fail("user functions are not supported");
            if (eat("BEGIN")) { skipNl(); rules.push({ when: "BEGIN", body: block() }); }
            else if (eat("END")) { skipNl(); rules.push({ when: "END", body: block() }); }
            else if (is("{")) rules.push({ when: "main", pat: null, body: block() });
            else {
                let pat = expr(false), to = null;
                if (eat(",")) { skipNl(); to = expr(false); }
                rules.push({ when: "main", pat: pat, to: to, on: false, body: is("{") ? block() : null });
            }
            skipSep();
        }
        return rules;
    }
    awkFormat(fmt, args, toStr, toNum) {
        let k = 0;
        return fmt.replace(/%(%|([-+ #0]*)(\*|\d+)?(?:\.(\*|\d+))?([diouxXeEfgGsc]))/g, (all, one, flags, width, prec, conv) => {
            if (one === "%") return "%";
            const take = () => k < args.length ? args[k++] : "";
            if (width === "*") width = toNum(take());
            if (prec === "*") prec = toNum(take());
            let v = take(), body = "", sign = "";
            if (conv === "s") { body = toStr(v); if (prec !== undefined) body = body.slice(0, +prec); }
            else if (conv === "c") body = typeof v === "number" ? String.fromCharCode(v) : toStr(v).charAt(0);
            else {
                let n = toNum(v);
                if (n < 0) { sign = "-"; n = -n; }
                else if (flags.indexOf("+") >= 0) sign = "+";
                else if (flags.indexOf(" ") >= 0) sign = " ";
                if (conv === "d" || conv === "i" || conv === "u") body = String(Math.trunc(n));
                else if (conv === "o") body = Math.trunc(n).toString(8);
                else if (conv === "x" || conv === "X") body = Math.trunc(n).toString(16);
                else if (conv === "f") body = n.toFixed(prec !== undefined ? +prec : 6);
                else {
                    let digits = prec !== undefined ? +prec : 6;
                    if (conv === "e" || conv === "E") body = n.toExponential(digits);
                    else {
                        if (digits === 0) digits = 1;
                        let exp = n === 0 ? 0 : +n.toExponential(digits - 1).split("e")[1];
                        body = exp < -4 || exp >= digits ? n.toExponential(digits - 1) : n.toFixed(Math.max(0, digits - 1 - exp));
                        if (flags.indexOf("#") < 0) body = body.replace(/(\.\d*?)0+(?=$|e)/, "$1").replace(/\.(?=$|e)/, "");
                    }
                    body = body.replace(/e([+-])(\d)$/, "e$10$2");
                }
                if (conv === "X" || conv === "E" || conv === "G") body = body.toUpperCase();
            }
            let w = width !== undefined ? +width : 0;
            if (w < 0) { flags += "-"; w = -w; }
            if (flags.indexOf("-") >= 0) return (sign + body).padEnd(w);
            if (flags.indexOf("0") >= 0 && conv !== "s" && conv !== "c") return sign + body.padStart(w - sign.length, "0");
            return (sign + body).padStart(w);
        });
    }
    cmdAwk(parts) {
        let a = parts.slice(1), fsOpt = null, assigns = [];
        while (a.length && a[0].charAt(0) === "-" && a[0].length > 1) {
            let x = a.shift();
            if (x === "--") break;
            if (x.charAt(1) === "F") fsOpt = x.length > 2 ? x.slice(2) : a.shift();
            else if (x.charAt(1) === "v") assigns.push(x.length > 2 ? x.slice(2) : a.shift());
            else { this.err("awk: unsupported option " + x); return; }
        }
        let prog = a.shift(), files = a;
        if (prog === undefined) { this.err("Usage: awk [-F SEP] [-v name=value] 'PROGRAM' [FILE...]"); return; }
        let rules;
        try { rules = this.awkCompile(prog); } catch (e) { ErrLog.note("Terminal.cmdAwk:25831", e); this.err("awk: " + e.message); Shell.rc = 2; return; }
        const strnum = s => ({ s: String(s) });
        const numeric = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?\s*$/;
        const fmtNum = n => {
            if (Number.isInteger(n)) return String(n);
            if (!isFinite(n)) return n > 0 ? "inf" : (n < 0 ? "-inf" : "nan");
            return this.awkFormat("%.6g", [n], String, Number);
        };
        const str = v => typeof v === "number" ? fmtNum(v) : (typeof v === "object" ? v.s : v);
        const num = v => {
            if (typeof v === "number") return v;
            let m = /^\s*[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(str(v));
            return m ? Number(m[0]) : 0;
        };
        const truth = v => typeof v === "number" ? v !== 0 : (typeof v === "object" ? (numeric.test(v.s) ? Number(v.s) !== 0 : v.s !== "") : v !== "");
        const looksNum = v => typeof v === "number" || (typeof v === "object" && numeric.test(v.s));
        const vars = Object.create(null), arrays = Object.create(null);
        vars.FS = " "; vars.OFS = " "; vars.ORS = "\n"; vars.NR = 0; vars.NF = 0; vars.FNR = 0; vars.FILENAME = ""; vars.SUBSEP = "\x1c"; vars.RSTART = 0; vars.RLENGTH = -1;
        const unesc = s => String(s).replace(/\\([nt\\])/g, (m, c) => c === "n" ? "\n" : (c === "t" ? "\t" : "\\"));
        if (fsOpt !== null) vars.FS = unesc(fsOpt);
        for (let x of assigns) {
            let m = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(x || "");
            if (!m) { this.err("awk: bad -v assignment"); return; }
            vars[m[1]] = strnum(unesc(m[2]));
        }
        let record = "", fields = [], output = "", steps = 0, exitCode = null, started = Date.now();
        const regex = (src, g) => new RegExp(Shell.posixRx(src), g ? "g" : "");
        const splitBy = (text, sep) => {
            if (sep === " ") { let t = text.replace(/^[ \t\n]+|[ \t\n]+$/g, ""); return t === "" ? [] : t.split(/[ \t\n]+/); }
            if (text === "") return [];
            if (sep === "") return text.split("");
            return sep.length === 1 ? text.split(sep) : text.split(regex(sep));
        };
        const setRecord = text => { record = text; fields = splitBy(text, str(vars.FS)); vars.NF = fields.length; };
        const rebuild = () => { record = fields.join(str(vars.OFS)); vars.NF = fields.length; };
        const tick = () => {
            if (++steps > 2000000 || ((steps & 1023) === 0 && Date.now() - started > 5000)) throw new Error("stopped: program ran too long");
        };
        const arr = name => {
            if (name in vars) throw new Error(name + " is not an array");
            return arrays[name] || (arrays[name] = new Map());
        };
        const keyOf = keys => keys.map(k => str(ev(k))).join(str(vars.SUBSEP));
        const ref = n => {
            if (n.k === "var") {
                if (n.name in arrays) throw new Error(n.name + " is an array");
                return {
                    get: () => n.name in vars ? vars[n.name] : "",
                    set: v => { vars[n.name] = v; if (n.name === "NF") { let c = Math.max(0, num(v)); while (fields.length < c) fields.push(""); fields.length = c; rebuild(); } }
                };
            }
            if (n.k === "idx") {
                let map = arr(n.name), key = keyOf(n.keys);
                return { get: () => { if (!map.has(key)) map.set(key, ""); return map.get(key); }, set: v => map.set(key, v) };
            }
            let i = Math.trunc(num(ev(n.e)));
            if (i < 0) throw new Error("negative field number");
            return {
                get: () => i === 0 ? strnum(record) : (i <= fields.length ? strnum(fields[i - 1]) : ""),
                set: v => {
                    if (i === 0) { setRecord(str(v)); return; }
                    while (fields.length < i) fields.push("");
                    fields[i - 1] = str(v); rebuild();
                }
            };
        };
        const math = (op, x, y) => {
            if ((op === "/" || op === "%") && y === 0) throw new Error("division by zero");
            return op === "+" ? x + y : op === "-" ? x - y : op === "*" ? x * y : op === "/" ? x / y : op === "%" ? x % y : Math.pow(x, y);
        };
        const reText = n => n.k === "re" ? n.v : str(ev(n));
        const call = n => {
            let x = n.args;
            const val = i => ev(x[i]);
            switch (n.name) {
                case "length":
                    if (!x.length) return record.length;
                    if (x[0].k === "var" && x[0].name in arrays) return arrays[x[0].name].size;
                    return str(val(0)).length;
                case "substr": {
                    let s = str(val(0)), from = Math.trunc(num(val(1))), len = x.length > 2 ? Math.trunc(num(val(2))) : s.length - from + 1;
                    if (from < 1) { len += from - 1; from = 1; }
                    return s.substr(from - 1, Math.max(0, len));
                }
                case "index": return str(val(0)).indexOf(str(val(1))) + 1;
                case "toupper": return str(val(0)).toUpperCase();
                case "tolower": return str(val(0)).toLowerCase();
                case "int": return Math.trunc(num(val(0)));
                case "sqrt": return Math.sqrt(num(val(0)));
                case "log": return Math.log(num(val(0)));
                case "exp": return Math.exp(num(val(0)));
                case "sin": return Math.sin(num(val(0)));
                case "cos": return Math.cos(num(val(0)));
                case "atan2": return Math.atan2(num(val(0)), num(val(1)));
                case "rand": return Math.random();
                case "srand": return 0;
                case "sprintf": return this.awkFormat(str(val(0)), x.slice(1).map(ev), str, num);
                case "split": {
                    if (!x[1] || x[1].k !== "var") throw new Error("split needs an array name");
                    let s = str(val(0)), sep = x.length > 2 ? reText(x[2]) : str(vars.FS), map = arr(x[1].name);
                    map.clear();
                    let items = splitBy(s, sep);
                    items.forEach((v, i) => map.set(String(i + 1), strnum(v)));
                    return items.length;
                }
                case "match": {
                    let m = regex(reText(x[1])).exec(str(val(0)));
                    vars.RSTART = m ? m.index + 1 : 0;
                    vars.RLENGTH = m ? m[0].length : -1;
                    return vars.RSTART;
                }
                default: {
                    let re = regex(reText(x[0]), n.name === "gsub"), rep = str(val(1));
                    let target = ref(x[2] || { k: "field", e: { k: "num", v: 0 } }), count = 0;
                    let out = str(target.get()).replace(re, m => {
                        count++;
                        return rep.replace(/\\\\|\\&|&/g, t => t === "&" ? m : (t === "\\&" ? "&" : "\\"));
                    });
                    if (count) target.set(out);
                    return count;
                }
            }
        };
        const ev = n => {
            switch (n.k) {
                case "num": case "str": return n.v;
                case "re": return regex(n.v).test(record) ? 1 : 0;
                case "paren": return ev(n.e);
                case "var": case "field": case "idx": return ref(n).get();
                case "set": {
                    let r = ref(n.l), v = ev(n.r);
                    if (n.op !== "=") v = math(n.op.charAt(0), num(r.get()), num(v));
                    r.set(v);
                    return v;
                }
                case "tern": return truth(ev(n.c)) ? ev(n.a) : ev(n.b);
                case "or": return truth(ev(n.l)) || truth(ev(n.r)) ? 1 : 0;
                case "and": return truth(ev(n.l)) && truth(ev(n.r)) ? 1 : 0;
                case "not": return truth(ev(n.e)) ? 0 : 1;
                case "neg": return -num(ev(n.e));
                case "pos": return num(ev(n.e));
                case "pre": case "post": {
                    let r = ref(n.e), old = num(r.get()), v = old + (n.op === "++" ? 1 : -1);
                    r.set(v);
                    return n.k === "pre" ? v : old;
                }
                case "bin": return math(n.op, num(ev(n.l)), num(ev(n.r)));
                case "cat": return str(ev(n.l)) + str(ev(n.r));
                case "match": return regex(reText(n.r)).test(str(ev(n.l))) !== n.neg ? 1 : 0;
                case "in": return arr(n.name).has(keyOf(n.keys)) ? 1 : 0;
                case "cmp": {
                    let x = ev(n.l), y = ev(n.r);
                    if (looksNum(x) && looksNum(y)) { x = num(x); y = num(y); } else { x = str(x); y = str(y); }
                    let op = n.op;
                    return (op === "<" ? x < y : op === "<=" ? x <= y : op === "==" ? x === y : op === "!=" ? x !== y : op === ">=" ? x >= y : x > y) ? 1 : 0;
                }
                case "call": return call(n);
                default: throw new Error("syntax error");
            }
        };
        const write = text => {
            output += text;
            if (output.length > 2000000) throw new Error("stopped: too much output");
        };
        const loop = body => {
            let f = run(body);
            if (f === "break") return false;
            if (f === "next" || f === "exit") return f;
            return true;
        };
        const run = s => {
            tick();
            switch (s.k) {
                case "block": for (let x of s.list) { let f = run(x); if (f) return f; } return "";
                case "expr": ev(s.e); return "";
                case "print": write((s.args.length ? s.args.map(x => str(ev(x))).join(str(vars.OFS)) : record) + str(vars.ORS)); return "";
                case "printf": {
                    if (!s.args.length) throw new Error("printf needs a format");
                    let v = s.args.map(ev);
                    write(this.awkFormat(str(v[0]), v.slice(1), str, num));
                    return "";
                }
                case "if": if (truth(ev(s.c))) return run(s.a); return s.b ? run(s.b) : "";
                case "for": {
                    if (s.init) run(s.init);
                    while (!s.c || truth(ev(s.c))) {
                        tick();
                        let f = loop(s.body);
                        if (f === false) break;
                        if (f !== true) return f;
                        if (s.step) run(s.step);
                    }
                    return "";
                }
                case "do": {
                    do {
                        tick();
                        let f = loop(s.body);
                        if (f === false) break;
                        if (f !== true) return f;
                    } while (truth(ev(s.c)));
                    return "";
                }
                case "forin": {
                    for (let key of Array.from(arr(s.name).keys())) {
                        vars[s.v] = strnum(key);
                        let f = loop(s.body);
                        if (f === false) break;
                        if (f !== true) return f;
                    }
                    return "";
                }
                case "delete": if (s.keys) arr(s.name).delete(keyOf(s.keys)); else arr(s.name).clear(); return "";
                case "exit": if (s.e) exitCode = Math.trunc(num(ev(s.e))); else if (exitCode === null) exitCode = 0; return "exit";
                default: return s.k;
            }
        };
        let failed = null, missing = false;
        try {
            let exited = false;
            for (let r of rules) if (!exited && r.when === "BEGIN" && run(r.body) === "exit") exited = true;
            if (!exited && rules.some(r => r.when !== "BEGIN")) {
                let inputs = [];
                if (!files.length) {
                    if (Shell.stdin === null) throw new Error("no input");
                    inputs.push({ name: "", lines: Shell.consumeStdin() });
                } else for (let f of files) {
                    let am = /^([A-Za-z_]\w*)=([\s\S]*)$/.exec(f);
                    if (am) { inputs.push({ assign: am }); continue; }
                    let l = f === "-" && Shell.stdin !== null ? Shell.consumeStdin() : Shell.fileLines(f);
                    if (!l) { this.err("awk: cannot read " + f); missing = true; continue; }
                    inputs.push({ name: f, lines: l });
                }
                feed: for (let input of inputs) {
                    if (input.assign) { vars[input.assign[1]] = strnum(unesc(input.assign[2])); continue; }
                    vars.FILENAME = input.name; vars.FNR = 0;
                    for (let line of input.lines) {
                        setRecord(line);
                        vars.NR = num(vars.NR) + 1; vars.FNR = num(vars.FNR) + 1;
                        for (let r of rules) {
                            if (r.when !== "main") continue;
                            tick();
                            if (r.to) {
                                if (!r.on && !truth(ev(r.pat))) continue;
                                r.on = !truth(ev(r.to));
                            } else if (r.pat && !truth(ev(r.pat))) continue;
                            let f = r.body ? run(r.body) : (write(record + str(vars.ORS)), "");
                            if (f === "next") break;
                            if (f === "exit") break feed;
                        }
                    }
                }
            }
            for (let r of rules) if (r.when === "END" && run(r.body) === "exit") break;
        } catch (e) { ErrLog.note("Terminal.cmdAwk:26085", e); failed = e.message; }
        if (output !== "") {
            let ended = /\n$/.test(output);
            output.replace(/\n$/, "").split("\n").forEach(l => this.out(l));
            if (!ended && Shell.cap) Shell.cap.noNl = true;
        }
        if (failed !== null) { this.err("awk: " + failed); Shell.rc = 2; }
        else if (exitCode !== null) Shell.rc = exitCode;
        else Shell.rc = missing ? 2 : 0;
    }
    cmdPaste(parts) {
        let o = unixArgs(parts.slice(1), ["d"]), dStr = o.opts.d !== undefined ? o.opts.d.replace(/\\t/g, "\t") : "\t";
        if (!dStr) dStr = "\t";
        if (!o.rest.length && Shell.stdin === null) { this.err("Usage: paste [-s] [-d DELIM] FILE..."); return; }
        let specs = o.rest.length ? o.rest : ["-"];
        let cols = [];
        for (let i = 0; i < specs.length; i++) {
            let fl = specs[i] === "-" ? Shell.consumeStdin() : Shell.fileLines(specs[i]);
            if (!fl) { this.err("paste: " + specs[i] + ": No such file or directory"); return; }
            cols.push(fl);
        }
        if (o.flags.s) {
            cols.forEach(c => {
                let line = "";
                for (let k = 0; k < c.length; k++) line += (k > 0 ? dStr.charAt((k - 1) % dStr.length) : "") + c[k];
                this.out(line);
            });
            return;
        }
        let max = cols.reduce((m, c) => Math.max(m, c.length), 0);
        for (let i = 0; i < max; i++) {
            let line = "";
            for (let c = 0; c < cols.length; c++) {
                line += (c > 0 ? dStr.charAt((c - 1) % dStr.length) : "") + (cols[c][i] !== undefined ? cols[c][i] : "");
            }
            this.out(line);
        }
    }
    cmdJoin(parts) {
        const usage = "Usage: join [-i] [-t SEP] [-1 N] [-2 N] [-j N] [-a 1|2] [-v 1|2] FILE1 FILE2";
        let o = this.shortArgs(parts.slice(1), "join", "i", "12tjav", {});
        if (!o) return;
        if (o.rest.length < 2) { this.err(usage); return; }
        let a = Shell.fileLines(o.rest[0]), b = Shell.fileLines(o.rest[1]);
        if (!a || !b) { this.err("join: " + (!a ? o.rest[0] : o.rest[1]) + ": No such file or directory"); return; }
        let sep = o.o.t, k1 = (parseInt(o.o["1"] || o.o.j, 10) || 1) - 1, k2 = (parseInt(o.o["2"] || o.o.j, 10) || 1) - 1;
        let split = l => sep !== undefined ? l.split(sep) : l.trim().split(/\s+/);
        let norm = k => o.f.i ? k.toLowerCase() : k;
        let extra = (o.multi.a || []).concat(o.multi.v || []), only = !!(o.multi.v && o.multi.v.length);
        let map = new Map(), used = new Set(), res = [];
        const put = (key, cells) => res.push({ k: norm(key), line: [key].concat(cells).join(sep !== undefined ? sep : " "), i: res.length });
        const others = (cells, at) => cells.filter((_, i) => i !== at);
        b.forEach(l => { let f = split(l), k = norm(f[k2] || ""); if (!map.has(k)) map.set(k, []); map.get(k).push(f); });
        a.forEach(l => {
            let f = split(l), key = f[k1] || "", hits = map.get(norm(key));
            if (!hits) { if (extra.indexOf("1") >= 0) put(key, others(f, k1)); return; }
            used.add(norm(key));
            if (!only) hits.forEach(h => put(key, others(f, k1).concat(others(h, k2))));
        });
        if (extra.indexOf("2") >= 0) {
            b.forEach(l => { let f = split(l), key = f[k2] || ""; if (!used.has(norm(key))) put(key, others(f, k2)); });
            res.sort((x, y) => x.k < y.k ? -1 : (x.k > y.k ? 1 : x.i - y.i));
        }
        res.forEach(r => this.out(r.line));
    }
    cmdComm(parts) {
        let o = this.shortArgs(parts.slice(1), "comm", "123", "", {});
        if (!o) return;
        let f = o.f;
        if (o.rest.length < 2) { this.err("Usage: comm [-123] FILE1 FILE2"); return; }
        let a = Shell.fileLines(o.rest[0]), b = Shell.fileLines(o.rest[1]);
        if (!a || !b) { this.err("comm: " + (!a ? o.rest[0] : o.rest[1]) + ": No such file or directory"); return; }
        let i = 0, j = 0, two = f["1"] ? "" : "\t", three = two + (f["2"] ? "" : "\t");
        while (i < a.length || j < b.length) {
            if (j >= b.length || (i < a.length && a[i] < b[j])) { if (!f["1"]) this.out(a[i]); i++; }
            else if (i >= a.length || b[j] < a[i]) { if (!f["2"]) this.out(two + b[j]); j++; }
            else { if (!f["3"]) this.out(three + a[i]); i++; j++; }
        }
    }
    cmdDiff(parts) {
        let o = this.shortArgs(parts.slice(1), "diff", "qiwbusr", "U", { brief: "q", "ignore-case": "i", "ignore-all-space": "w", "ignore-space-change": "b", unified: "u", "report-identical-files": "s" });
        if (!o) return;
        let f = o.f;
        if (f.r) { this.err("diff: folder compare (-r) is not supported"); Shell.rc = 2; return; }
        if (o.rest.length < 2) { this.err("Usage: diff [-qiwbsu] [-U N] FILE1 FILE2"); Shell.rc = 2; return; }
        let a = Shell.fileLines(o.rest[0]), b = Shell.fileLines(o.rest[1]);
        if (!a || !b) { this.err("diff: " + (!a ? o.rest[0] : o.rest[1]) + ": No such file or directory"); Shell.rc = 2; return; }
        const key = l => {
            if (f.w) l = l.replace(/\s+/g, "");
            else if (f.b) l = l.replace(/\s+/g, " ").replace(/ $/, "");
            return f.i ? l.toLowerCase() : l;
        };
        let x = a.map(key), y = b.map(key), head = 0, n = x.length, m = y.length;
        while (head < n && head < m && x[head] === y[head]) head++;
        while (n > head && m > head && x[n - 1] === y[m - 1]) { n--; m--; }
        let ops = [], N = n - head, M = m - head;
        for (let i = 0; i < head; i++) ops.push(" ");
        if (N * M <= 2500000) {
            let dp = new Array(N + 1);
            for (let i = 0; i <= N; i++) dp[i] = new Int32Array(M + 1);
            for (let i = N - 1; i >= 0; i--) for (let j = M - 1; j >= 0; j--)
                dp[i][j] = x[head + i] === y[head + j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
            let i = 0, j = 0;
            while (i < N || j < M) {
                if (i < N && j < M && x[head + i] === y[head + j]) { ops.push(" "); i++; j++; }
                else if (i < N && (j === M || dp[i + 1][j] >= dp[i][j + 1])) { ops.push("-"); i++; }
                else { ops.push("+"); j++; }
            }
        } else {
            for (let i = 0; i < N; i++) ops.push("-");
            for (let j = 0; j < M; j++) ops.push("+");
        }
        for (let i = n; i < x.length; i++) ops.push(" ");
        let hunks = [], i = 0, j = 0, cur = null;
        ops.forEach(op => {
            if (op === " ") { cur = null; i++; j++; return; }
            if (!cur) hunks.push(cur = { i1: i, i2: i, j1: j, j2: j });
            if (op === "-") cur.i2 = ++i; else cur.j2 = ++j;
        });
        Shell.rc = hunks.length ? 1 : 0;
        if (!hunks.length) { if (f.s) this.out("Files " + o.rest[0] + " and " + o.rest[1] + " are identical"); return; }
        if (f.q) { this.out("Files " + o.rest[0] + " and " + o.rest[1] + " differ"); return; }
        if (!f.u && o.o.U === undefined) {
            const span = (s, e) => e - s > 1 ? (s + 1) + "," + e : String(e);
            hunks.forEach(h => {
                let dels = h.i2 - h.i1, adds = h.j2 - h.j1;
                this.out((dels ? span(h.i1, h.i2) : String(h.i1)) + (dels && adds ? "c" : (dels ? "d" : "a")) + (adds ? span(h.j1, h.j2) : String(h.j1)));
                for (let k = h.i1; k < h.i2; k++) this.out("< " + a[k]);
                if (dels && adds) this.out("---");
                for (let k = h.j1; k < h.j2; k++) this.out("> " + b[k]);
            });
            return;
        }
        let ctx = o.o.U !== undefined ? parseInt(o.o.U, 10) || 0 : 3;
        const range = (s, len) => (len ? s + 1 : s) + (len === 1 ? "" : "," + len);
        this.out("--- " + o.rest[0]);
        this.out("+++ " + o.rest[1]);
        for (let h = 0; h < hunks.length; h++) {
            let last = h;
            while (last + 1 < hunks.length && hunks[last + 1].i1 - hunks[last].i2 <= ctx * 2) last++;
            let is = Math.max(0, hunks[h].i1 - ctx), js = Math.max(0, hunks[h].j1 - ctx);
            let ie = Math.min(a.length, hunks[last].i2 + ctx), je = Math.min(b.length, hunks[last].j2 + ctx);
            this.out("@@ -" + range(is, ie - is) + " +" + range(js, je - js) + " @@");
            let at = is;
            for (let g = h; g <= last; g++) {
                let c = hunks[g];
                while (at < c.i1) this.out(" " + a[at++]);
                while (at < c.i2) this.out("-" + a[at++]);
                for (let k = c.j1; k < c.j2; k++) this.out("+" + b[k]);
            }
            while (at < ie) this.out(" " + a[at++]);
            h = last;
        }
    }
    cmdFold(parts) {
        let o = this.shortArgs(parts.slice(1), parts[0] || "fold", "sbu", "w", { spaces: "s", width: "w" });
        if (!o) return;
        let w = parseInt(o.o.w || "80", 10) || 80;
        let lines = this.textInput(o.rest, "fold");
        if (!lines) { this.err("Usage: fold [-s] [-w N] [FILE...]"); return; }
        lines.forEach(l => {
            if (!l) { this.out(""); return; }
            while (l.length > w) {
                let cut = w;
                if (o.f.s) { let at = Math.max(l.lastIndexOf(" ", w - 1), l.lastIndexOf("\t", w - 1)); if (at >= 0) cut = at + 1; }
                this.out(l.slice(0, cut));
                l = l.slice(cut);
            }
            if (l) this.out(l);
        });
    }
    cmdHistory(parts) {
        let h = AppState.terminalCmdHistory, a = parts.slice(1), s = String(a[0] || "").toLowerCase();
        if (s === "clear" || s === "-c") { AppState.terminalCmdHistory = []; saveCmdHistory(); this.histIdx = -1; if (s === "clear") this.log("History cleared."); return; }
        if (s === "-d") {
            let spec = a[1];
            if (spec === undefined) { this.err("history: -d: option requires an argument"); return; }
            let rm = /^(-?\d+)(?:-(-?\d+))?$/.exec(spec);
            if (!rm) { this.err("history: " + spec + ": history position out of range"); return; }
            let resolve = v => { let n = parseInt(v, 10); return n < 0 ? h.length + n + 1 : n; };
            let start = resolve(rm[1]), end = rm[2] !== undefined ? resolve(rm[2]) : start;
            if (start < 1 || end < start || end > h.length) {
                this.err("history: " + spec + ": history position out of range");
                return;
            }
            h.splice(start - 1, end - start + 1);
            saveCmdHistory();
            return;
        }
        if (s === "-s") { let t = a.slice(1).join(" "); if (t) { h.push(t); saveCmdHistory(); } return; }
        if (/^\d+$/.test(s)) {
            let n = parseInt(s, 10), rows = n > 0 ? h.slice(-n) : [], base = h.length - rows.length;
            rows.forEach((x, i) => this.out(String(base + i + 1).padStart(5) + "  " + x));
            return;
        }
        if (/^-[a-z]$/i.test(s)) { this.err("history: " + a[0] + ": not supported on this host"); return; }
        this.err("history: " + a[0] + ": numeric argument required");
    }
    cmdUmask(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags;
        if (o.rest.length) { this.err("[!] umask: setting the mask is not supported on this host (Windows has no file-creation mask)"); return; }
        this.out(f.S ? "u=rwx,g=rx,o=rx" : (f.p ? "umask 0022" : "0022"));
    }
    cmdUlimit(parts) {
        let o = unixArgs(parts.slice(1));
        if (o.rest.length) { this.err("[!] ulimit: setting limits is not supported on this host"); return; }
        this.out("unlimited");
    }
    cmdDate(parts) {
        let o = this.shortArgs(parts.slice(1), "date", "uRI", "d", { utc: "u", universal: "u", date: "d" });
        if (!o) return;
        let utc = !!o.f.u, d = new Date(), src = o.o.d;
        if (src !== undefined) {
            let m;
            if ((m = /^@(-?\d+(?:\.\d+)?)$/.exec(src))) d = new Date(parseFloat(m[1]) * 1000);
            else if ((m = /^(\d{4})-(\d\d?)-(\d\d?)(?:[ T](\d\d?):(\d\d)(?::(\d\d))?)?$/.exec(src))) {
                let v = [+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)];
                d = utc ? new Date(Date.UTC(v[0], v[1], v[2], v[3], v[4], v[5])) : new Date(v[0], v[1], v[2], v[3], v[4], v[5]);
            } else if (src === "now" || src === "today") d = new Date();
            else if (src === "yesterday") d = new Date(Date.now() - 86400000);
            else if (src === "tomorrow") d = new Date(Date.now() + 86400000);
            else d = new Date(src);
        }
        if (isNaN(d.getTime())) { this.err("date: invalid date"); return; }
        let fmt = o.rest[0];
        if (o.f.I) fmt = "+%Y-%m-%d";
        else if (o.f.R) fmt = "+%a, %d %b %Y %H:%M:%S %z";
        if (fmt === undefined) { this.out(utc ? d.toUTCString() : d.toString()); return; }
        if (fmt.charAt(0) !== "+") { this.err("date: setting the clock is not supported"); return; }
        const get = n => utc ? d["getUTC" + n]() : d["get" + n]();
        const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
        const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        const format = f => f.replace(/%(-?)([A-Za-z%])/g, (all, dash, c) => {
            const pad = (v, w, ch) => dash ? String(v) : String(v).padStart(w, ch || "0");
            let Y = get("FullYear"), H = get("Hours");
            let doy = Math.round((Date.UTC(Y, get("Month"), get("Date")) - Date.UTC(Y, 0, 1)) / 86400000) + 1;
            let off = utc ? 0 : -d.getTimezoneOffset(), oa = Math.abs(off);
            switch (c) {
                case "Y": return String(Y);
                case "y": return pad(Y % 100, 2);
                case "m": return pad(get("Month") + 1, 2);
                case "d": return pad(get("Date"), 2);
                case "e": return pad(get("Date"), 2, " ");
                case "H": return pad(H, 2);
                case "I": return pad(H % 12 || 12, 2);
                case "p": return H < 12 ? "AM" : "PM";
                case "M": return pad(get("Minutes"), 2);
                case "S": return pad(get("Seconds"), 2);
                case "N": return String(get("Milliseconds") * 1000000).padStart(9, "0");
                case "s": return String(Math.floor(d.getTime() / 1000));
                case "j": return pad(doy, 3);
                case "a": return days[get("Day")].slice(0, 3);
                case "A": return days[get("Day")];
                case "b": case "h": return months[get("Month")].slice(0, 3);
                case "B": return months[get("Month")];
                case "u": return String(get("Day") || 7);
                case "w": return String(get("Day"));
                case "F": return format("%Y-%m-%d");
                case "T": return format("%H:%M:%S");
                case "R": return format("%H:%M");
                case "D": return format("%m/%d/%y");
                case "z": return (off < 0 ? "-" : "+") + String(Math.floor(oa / 60)).padStart(2, "0") + String(oa % 60).padStart(2, "0");
                case "n": return "\n";
                case "t": return "\t";
                case "%": return "%";
            }
            return all;
        });
        format(fmt.slice(1)).split("\n").forEach(l => this.out(l));
    }
    cmdColumn(parts) {
        let o = unixArgs(parts.slice(1), ["s", "o", "c"]), lines = this.textInput(o.rest, "column");
        if (!lines) { this.err("Usage: column [-t] [-s SEP] [-o OUTSEP] [-c WIDTH] [FILE...]"); return; }
        lines = lines.filter(l => l.trim() !== "");
        if (!o.flags.t) {
            if (!lines.length) return;
            let width = parseInt(o.opts.c, 10) || this.termCols();
            let w = lines.reduce((m, l) => Math.max(m, l.length), 0) + 2;
            let cols = Math.max(1, Math.floor(width / w)), rows = Math.ceil(lines.length / cols);
            for (let r = 0; r < rows; r++) {
                let line = "";
                for (let i = r; i < lines.length; i += rows) line += i + rows < lines.length ? lines[i].padEnd(w) : lines[i];
                this.out(line);
            }
            return;
        }
        let sep = o.opts.s ? new RegExp("[" + o.opts.s.replace(/[\\\]\[^-]/g, "\\$&") + "]") : null;
        let join = o.opts.o !== undefined ? o.opts.o : "  ";
        let rows = lines.map(l => sep ? l.split(sep) : l.trim().split(/\s+/)), widths = [];
        rows.forEach(r => r.forEach((c, i) => { widths[i] = Math.max(widths[i] || 0, c.length); }));
        rows.forEach(r => this.out(r.map((c, i) => i === r.length - 1 ? c : c.padEnd(widths[i])).join(join)));
    }
    cmdExpand(parts) {
        let o = unixArgs(parts.slice(1), ["t"]), tw = Math.max(1, parseInt(o.opts.t || "8", 10) || 8);
        let lines = this.textInput(o.rest, "expand");
        if (!lines) { this.err("Usage: expand [-t N] [FILE...]"); return; }
        lines.forEach(l => {
            let out = "";
            for (let i = 0; i < l.length; i++) {
                let ch = l.charAt(i);
                if (ch === "\t") out += " ".repeat(tw - (out.length % tw));
                else out += ch;
            }
            this.out(out);
        });
    }
    cmdHex(parts, xxd) {
        let who = xxd ? "xxd" : "od", a = parts.slice(1), files = [];
        let plain = false, reverse = false, limit = -1, cols = 0, skip = 0, type = "o2", radix = "o", dups = false;
        const num = v => /^0x/i.test(v) ? parseInt(v, 16) : parseInt(v, 10);
        for (let i = 0; i < a.length; i++) {
            let x = a[i], m;
            if (xxd && x === "-p") plain = true;
            else if (xxd && x === "-r") reverse = true;
            else if (xxd && (m = /^-([lcs])(.*)$/.exec(x))) {
                let v = num(m[2] !== "" ? m[2] : a[++i]);
                if (!(v >= 0)) { this.err(who + ": bad number for -" + m[1]); return; }
                if (m[1] === "l") limit = v; else if (m[1] === "c") cols = v; else skip = v;
            } else if (!xxd && (m = /^-([tANj])(.*)$/.exec(x))) {
                let v = m[2] !== "" ? m[2] : a[++i];
                if (m[1] === "t") type = v;
                else if (m[1] === "A") radix = v;
                else if (m[1] === "N") limit = num(v);
                else skip = num(v);
            } else if (!xxd && x === "-c") type = "c";
            else if (!xxd && x === "-x") type = "x2";
            else if (!xxd && x === "-b") type = "o1";
            else if (!xxd && x === "-v") dups = true;
            else if (x.length > 1 && x.charAt(0) === "-") { this.err(who + ": unsupported option " + x); return; }
            else files.push(x);
        }
        let data = this.inputBytes(files, who);
        if (data === null) { if (!files.length) this.err("Usage: " + who + " [options] [FILE...] or pipe into it."); return; }
        const hx = (v, w) => v.toString(16).padStart(w, "0");
        if (reverse) {
            let hex = "";
            if (plain) hex = data.replace(/\s+/g, "");
            else data.split("\n").forEach(l => {
                let m = /^[0-9a-fA-F]+:\s?(.*)$/.exec(l);
                if (m) hex += m[1].split("  ")[0].replace(/\s+/g, "");
            });
            if (/[^0-9a-fA-F]/.test(hex) || hex.length % 2) { this.err("xxd: -r: bad hex input"); return; }
            let raw = "";
            for (let i = 0; i < hex.length; i += 2) raw += String.fromCharCode(parseInt(hex.substr(i, 2), 16));
            if (raw === "") return;
            let text = this.utf8Text(raw);
            if (text === null) { this.err("xxd: -r: result is binary and cannot be written as text here"); return; }
            let ended = /\n$/.test(text);
            text.replace(/\n$/, "").split("\n").forEach(l => this.out(l));
            if (!ended && Shell.cap) Shell.cap.noNl = true;
            return;
        }
        data = data.slice(skip);
        if (limit >= 0) data = data.slice(0, limit);
        if (xxd) {
            let width = cols || (plain ? 30 : 16);
            for (let i = 0; i < data.length; i += width) {
                let chunk = data.slice(i, i + width);
                let bytes = chunk.split("").map(c => hx(c.charCodeAt(0), 2));
                if (plain) { this.out(bytes.join("")); continue; }
                let groups = "";
                for (let j = 0; j < width; j++) {
                    groups += j < bytes.length ? bytes[j] : "  ";
                    if (j % 2 === 1 && j < width - 1) groups += " ";
                }
                this.out(hx(skip + i, 8) + ": " + groups + "  " + chunk.replace(/[^\x20-\x7e]/g, "."));
            }
            return;
        }
        let tm = /^(c|[xodu][124]?)$/.exec(type);
        if (!tm || ["o", "x", "d", "n"].indexOf(radix) < 0) { this.err("od: unsupported -t or -A value"); return; }
        let kind = type.charAt(0), size = kind === "c" ? 1 : parseInt(type.slice(1) || "4", 10);
        const addr = v => radix === "n" ? "" : v.toString(radix === "x" ? 16 : radix === "d" ? 10 : 8).padStart(radix === "x" ? 6 : 7, "0");
        const widths = { o: { 1: 3, 2: 6, 4: 11 }, x: { 1: 2, 2: 4, 4: 8 }, u: { 1: 3, 2: 5, 4: 10 }, d: { 1: 4, 2: 6, 4: 11 } };
        const names = { 0: "\\0", 7: "\\a", 8: "\\b", 9: "\\t", 10: "\\n", 11: "\\v", 12: "\\f", 13: "\\r" };
        let prev = null, starred = false;
        for (let i = 0; i < data.length; i += 16) {
            let chunk = data.slice(i, i + 16);
            if (!dups && chunk.length === 16 && chunk === prev) { if (!starred) this.out("*"); starred = true; continue; }
            prev = chunk; starred = false;
            let cells = [];
            for (let j = 0; j < chunk.length; j += size) {
                if (kind === "c") {
                    let c = chunk.charCodeAt(j);
                    let s = names[c] !== undefined ? names[c] : (c >= 32 && c < 127 ? chunk.charAt(j) : c.toString(8).padStart(3, "0"));
                    cells.push(s.padStart(3));
                    continue;
                }
                let v = 0;
                for (let k = size - 1; k >= 0; k--) v = v * 256 + (j + k < chunk.length ? chunk.charCodeAt(j + k) : 0);
                if (kind === "d" && v >= Math.pow(2, size * 8 - 1)) v -= Math.pow(2, size * 8);
                let w = widths[kind][size];
                if (kind === "o" || kind === "x") cells.push(v.toString(kind === "o" ? 8 : 16).padStart(w, "0"));
                else cells.push(String(v).padStart(w));
            }
            this.out(addr(skip + i) + " " + cells.join(" "));
        }
        if (radix !== "n") this.out(addr(skip + data.length));
    }
    cmdStrings(parts) {
        let o = unixArgs(parts.slice(1), ["n"]), min = parseInt(o.opts.n || "4", 10) || 4;
        let lines = this.textInput(o.rest, "strings");
        if (!lines) { this.err("Usage: strings [-n N] [FILE...]"); return; }
        let re = new RegExp("[\\x20-\\x7E]{" + min + ",}", "g");
        lines.forEach(l => { let m = l.match(re); if (m) m.forEach(s => this.out(s)); });
    }
    cmdSplit(parts) {
        let o = unixArgs(parts.slice(1), ["l"]), n = parseInt(o.opts.l || "1000", 10);
        if (!(n > 0)) { this.err("split: invalid number of lines"); return; }
        let file = o.rest[0], pfx = o.rest[1] || "x";
        let lines = file && file !== "-" ? Shell.fileLines(file) : Shell.consumeStdin();
        if (!lines) { this.err("Usage: split [-l N] [FILE [PREFIX]]"); return; }
        const letters = (v, len) => {
            let s = "";
            for (let i = 0; i < len; i++) { s = String.fromCharCode(97 + (v % 26)) + s; v = Math.floor(v / 26); }
            return s;
        };
        for (let i = 0, k = 0; i < lines.length; i += n, k++) {
            if (k >= 650 + 16900) { this.err("split: output file suffixes exhausted"); return; }
            let suf = k < 650 ? letters(k, 2) : "z" + letters(k - 650, 3);
            let dst = this.fsResolve(pfx + suf);
            if (!this.fsAllow(dst, "w", "split")) return;
            let last = i + n >= lines.length && lines.noNl;
            writeTextFile(dst, lines.slice(i, i + n).join("\r\n") + (last ? "" : "\r\n"), true);
        }
    }
    cmdShuf(parts) {
        let o = unixArgs(parts.slice(1), ["n"]), lines = this.textInput(o.rest, "shuf");
        if (!lines) { this.err("Usage: shuf [-n N] [FILE...]"); return; }
        let a = lines.slice();
        for (let i = a.length - 1; i > 0; i--) { let j = Math.floor(Math.random() * (i + 1)); let t = a[i]; a[i] = a[j]; a[j] = t; }
        let n = parseInt(o.opts.n || "0", 10);
        (n > 0 ? a.slice(0, n) : a).forEach(l => this.out(l));
    }
    cmdYes(parts) {
        let s = parts.slice(1).join(" ") || "y";
        let max = Shell.direct ? 100 : 10000;
        for (let i = 0; i < max; i++) this.out(s);
        if (Shell.direct) this.out("[i] yes: stopped after " + max + " lines");
    }
    cmdMktemp(parts) {
        let o = unixArgs(parts.slice(1), ["p"]), fso = art1Fso(), tmpl = o.rest[0];
        let dir = o.opts.p !== undefined ? this.fsResolve(o.opts.p) : "";
        if (!tmpl) { tmpl = "tmp.XXXXXXXXXX"; if (!dir) dir = stripSlash(F2kEnv.get("TMPDIR")); }
        let m = /^([\s\S]*?)(X{3,})([^X\\\/]*)$/.exec(tmpl);
        if (!m) { this.err("mktemp: too few X's in template '" + tmpl + "'"); return; }
        if (!dir && !o.opts.p) try { fsoMkdirP(fso, stripSlash(F2kEnv.get("TMPDIR"))); } catch (e) { ErrLog.note("Terminal.cmdMktemp:26531", e); }
        const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
        for (let tries = 0; tries < 50; tries++) {
            let rnd = "";
            for (let i = 0; i < m[2].length; i++) rnd += chars.charAt(Math.floor(Math.random() * chars.length));
            let name = m[1] + rnd + m[3], p = this.fsResolve(dir ? stripSlash(dir) + "\\" + name : name);
            if (!this.fsAllow(p, "w", "mktemp")) return;
            try {
                if (fso.FileExists(p) || fso.FolderExists(p)) continue;
                if (o.flags.d) fso.CreateFolder(p); else fso.CreateTextFile(p, false, false).Close();
                this.out(p);
                return;
            } catch (e) { ErrLog.note("Terminal.cmdMktemp:26543", e); this.err("mktemp: " + e.message); return; }
        }
        this.err("mktemp: could not make a unique name");
    }
    cmdReadlink(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, fso = art1Fso();
        if (!o.rest.length) { this.err("Usage: readlink [-f] FILE"); return; }
        o.rest.forEach(x => {
            let p = this.fsResolve(x), link = false;
            if (!this.fsAllow(p, "r", "readlink")) return;
            try {
                let it = fso.FolderExists(p) ? fso.GetFolder(p) : (fso.FileExists(p) ? fso.GetFile(p) : null);
                link = !!(it && (it.Attributes & 1024));
            } catch (e) { ErrLog.note("Terminal.cmdReadlink:26561", e); }
            if (link) { this.err("readlink: " + x + ": reading a link target is not supported on this host"); return; }
            if (f.f || f.e || f.m) {
                if (f.e && !fso.FileExists(p) && !fso.FolderExists(p)) { Shell.rc = 1; return; }
                this.out(p);
            } else Shell.rc = 1;
        });
    }
	cmdTput(parts) {
        let sub = String(parts[1] || "").toLowerCase(), n = parseInt(parts[2], 10);
        const esc = code => { this.out("\x1b[" + code + "m"); if (Shell.cap) Shell.cap.noNl = true; };
        const codes = { sgr0: "0", bold: "1", dim: "2", smul: "4", rmul: "24", rev: "7", smso: "7", rmso: "27", op: "39;49" };
        if (sub === "cols") this.out(String(this.termCols()));
        else if (sub === "lines") this.out(String(this.geom ? this.geom.visible : 24));
        else if (sub === "clear" || sub === "reset") { AppState.terminalLogs = []; Paint.all(); }
        else if (hasOwn(codes, sub)) esc(codes[sub]);
        else if ((sub === "setaf" || sub === "setab") && n >= 0 && n <= 255) {
            let base = sub === "setaf" ? 30 : 40;
            esc(n < 8 ? String(base + n) : n < 16 ? String(base + 60 + n - 8) : (base + 8) + ";5;" + n);
        }
        else this.err("tput: unknown capability '" + sub + "'");
    }
    cmdStty(parts) {
        if (parts[1] === "size") this.out((this.geom ? this.geom.visible : 24) + " " + this.termCols());
        else this.out("speed 38400 baud; rows " + (this.geom ? this.geom.visible : 24) + "; columns " + this.termCols() + ";");
    }
    cmdJobs(core, parts) {
        let j = this._jobs || [];
        if (!j.length) {
            let spec = parts && parts.slice(1).filter(x => x.charAt(0) !== "-")[0];
            if (spec) this.err(core + ": " + spec + ": no such job");
            else if (core !== "jobs") this.err(core + ": no current job");
            return;
        }
        j.forEach((x, i) => this.out("[" + (i + 1) + "]  Running   " + x.cmd));
    }
    cmdKill(parts) {
        if (Shell.killIntercept(parts)) return;
        let o = unixArgs(parts.slice(1)), pid = parseInt(o.rest[0], 10);
        if (!(pid > 0)) { this.err("Usage: kill <PID>"); return; }
        runCmdCaptureAsync("taskkill /F /PID " + pid, t => { this.log(t.trim() || "[OK] Killed " + pid); Paint.all(); }, 10000);
    }
    cmdPs() {
        runCmdCaptureAsync("tasklist /NH", t => {
            String(t || "").split(/\r?\n/).filter(Boolean).slice(0, 40).forEach(l => this.out(l));
            Paint.all();
        }, 10000);
    }
    cmdPasteLimit(parts) {
        let sub = String(parts[1] || "").toLowerCase();
        if (sub === "" || sub === "status") { this.log("paste limit: " + (pasteLimitOn() ? "on (max 572 characters)" : "off (no limit)")); return; }
        if (sub !== "on" && sub !== "off") { this.err("Usage: pastelimit <on|off|status>"); return; }
        window.SetProperty("Terminal.PasteLimit", sub);
        this.log("[OK] paste limit " + sub + (sub === "off" ? " (long pastes allowed)." : " (max 572 characters)."));
    }
    cmdPgrep(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, pat = o.rest[0];
        if (pat === undefined) { this.err("Usage: pgrep [-flixvcno] PATTERN"); return; }
        let re;
        try { re = new RegExp(f.x ? "^(?:" + pat + ")$" : pat, f.i ? "i" : ""); }
        catch (e) { ErrLog.note("Terminal.cmdPgrep", e); this.err("pgrep: invalid pattern: " + pat); return; }
        let ps = [
            "$ErrorActionPreference = 'SilentlyContinue'",
            "$all = @{}",
            "foreach ($p in Get-CimInstance Win32_Process) { $all[[int]$p.ProcessId] = $p }",
            "$skip = @{}",
            "$c = [int]$PID",
            "while ($all.ContainsKey($c) -and @('powershell.exe', 'cmd.exe') -contains $all[$c].Name) { $skip[$c] = 1; $c = [int]$all[$c].ParentProcessId }",
            "foreach ($p in $all.Values) {",
            "    $id = [int]$p.ProcessId",
            "    if ($skip.ContainsKey($id)) { continue }",
            "    $cl = ([string]$p.CommandLine) -replace '[\\r\\n\\t]+', ' '",
            "    Write-Output (@([string]$id, [string]$p.Name, $cl) -join [char]9)",
            "}"
        ].join("\n");
        const pgrepCmd = "powershell.exe -NoProfile -WindowStyle Hidden -EncodedCommand " + psEncode(ps);
        const finishPgrep = t => {
            let rows = String(t || "").split(/\r?\n/)
                .map(l => l.split("\t"))
                .filter(a => a.length >= 2 && /^\d+$/.test(a[0]))
                .map(a => ({ pid: +a[0], name: a[1], cmd: a.slice(2).join("\t") }));
            if (!rows.length) { this.err("pgrep: could not list processes"); Shell.rc = 2; Paint.all(); return; }
            let hits = rows.filter(r => {
                let subject = f.f ? (r.cmd || r.name) : r.name.replace(/\.exe$/i, "");
                return re.test(subject) !== !!f.v;
            });
            hits.sort((a, b) => a.pid - b.pid);
            if (hits.length && f.o) hits = [hits[0]];
            if (hits.length && f.n) hits = [hits[hits.length - 1]];
            if (f.c) this.out(String(hits.length));
            else hits.forEach(r => this.out(f.l ? r.pid + " " + (f.f ? (r.cmd || r.name) : r.name) : String(r.pid)));
            Shell.rc = hits.length ? 0 : 1;
        };
        if (Shell.direct && Shell.depth === 0) runCmdCaptureAsync(pgrepCmd, t => { finishPgrep(t); Paint.all(); }, 15000);
        else finishPgrep(this.runCmdCapture(pgrepCmd));
    }
    baseDigits(bytes, alpha, bits) {
        let out = "", buf = 0, n = 0, mask = (1 << bits) - 1;
        for (let i = 0; i < bytes.length; i++) {
            buf = ((buf << 8) | (bytes.charCodeAt(i) & 255)) & 0xFFFFFF;
            n += 8;
            while (n >= bits) { n -= bits; out += alpha.charAt((buf >> n) & mask); }
        }
        if (n > 0) out += alpha.charAt((buf << (bits - n)) & mask);
        return out;
    }
    baseUndigits(text, alpha, bits) {
        let out = "", buf = 0, n = 0;
        for (let ch of text) {
            let v = alpha.indexOf(ch);
            if (v < 0) return null;
            buf = ((buf << bits) | v) & 0xFFFFFF;
            n += bits;
            if (n >= 8) { n -= 8; out += String.fromCharCode((buf >> n) & 255); }
        }
        return out;
    }
    hexBytes(bytes) {
        let out = "";
        for (let i = 0; i < bytes.length; i++) out += (bytes.charCodeAt(i) & 255).toString(16).toUpperCase().padStart(2, "0");
        return out;
    }
    unhexBytes(text) {
        if (text.length % 2 || !/^[0-9A-Fa-f]*$/.test(text)) return null;
        let out = "";
        for (let i = 0; i < text.length; i += 2) out += String.fromCharCode(parseInt(text.substr(i, 2), 16));
        return out;
    }
    encodeBase(bytes, kind) {
        if (kind === "base16") return this.hexBytes(bytes);
        if (kind === "base64") return b64Bin(bytes);
        if (kind === "base64url") return b64Bin(bytes).replace(/\+/g, "-").replace(/\//g, "_");
        let alpha = kind === "base32hex" ? "0123456789ABCDEFGHIJKLMNOPQRSTUV" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        let s = this.baseDigits(bytes, alpha, 5);
        while (s.length % 8) s += "=";
        return s;
    }
    decodeBase(text, kind) {
        if (kind === "base16") return this.unhexBytes(text);
        if (kind === "base64" || kind === "base64url") {
            let s = text.replace(/=+$/, "");
            if (kind === "base64url") s = s.replace(/-/g, "+").replace(/_/g, "/");
            return this.baseUndigits(s, "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/", 6);
        }
        let alpha = kind === "base32hex" ? "0123456789ABCDEFGHIJKLMNOPQRSTUV" : "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
        return this.baseUndigits(text.replace(/=+$/, ""), alpha, 5);
    }
    emitWrapped(s, wrap) {
        if (!(wrap > 0)) { this.out(s); return; }
        for (let i = 0; i < s.length; i += wrap) this.out(s.slice(i, i + wrap));
    }
    baseRun(o, kind, who) {
        let data = this.inputBytes(o.rest.filter(x => x !== "-"), who);
        if (data === null) { if (!o.rest.length) this.err("Usage: " + who + " [-d] [-w N] [FILE]  or pipe into it"); return; }
        if (o.f.d) {
            let s = data.replace(/\s+/g, "");
            if (o.f.i) s = s.replace(/[^A-Za-z0-9+\/=\-_]/g, "");
            let raw = this.decodeBase(s, kind);
            if (raw === null) { this.err(who + ": invalid input"); return; }
            if (!raw.length) return;
            let text = this.utf8Text(raw);
            if (text === null) { this.err(who + ": result is binary and cannot be written as text here"); return; }
            let ended = /\n$/.test(text);
            text.replace(/\n$/, "").split("\n").forEach(l => this.out(l));
            if (!ended && Shell.cap) Shell.cap.noNl = true;
            return;
        }
        let wrap = o.o.w !== undefined ? parseInt(o.o.w, 10) : 76;
        this.emitWrapped(this.encodeBase(data, kind), wrap);
    }
    cmdBase32(parts) {
        let o = this.shortArgs(parts.slice(1), "base32", "di", "w", { decode: "d", wrap: "w", "ignore-garbage": "i" });
        if (o) this.baseRun(o, "base32", "base32");
    }
    cmdBasenc(parts) {
        let o = this.shortArgs(parts.slice(1), "basenc", "dibuBHx", "w", { decode: "d", wrap: "w", "ignore-garbage": "i", base64: "b", base64url: "u", base32: "B", base32hex: "H", base16: "x" });
        if (!o) return;
        let kind = o.f.b ? "base64" : o.f.u ? "base64url" : o.f.B ? "base32" : o.f.H ? "base32hex" : o.f.x ? "base16" : "";
        if (!kind) { this.err("basenc: missing encoding type (use --base64, --base64url, --base32, --base32hex or --base16)"); return; }
        this.baseRun(o, kind, "basenc");
    }
    checksumEach(names, who, fmt) {
        let items = names.length ? names : ["-"];
        items.forEach(spec => {
            let data = spec === "-" ? this.inputBytes([], who) : this.readBytes(spec, who);
            if (data === null) { if (spec === "-") this.err("Usage: " + who + " [FILE...] or pipe into it"); return; }
            this.out(fmt(data) + (spec === "-" ? "" : " " + spec));
        });
    }
    sumOf(data, sysv) {
        if (sysv) {
            let s = 0;
            for (let i = 0; i < data.length; i++) s += data.charCodeAt(i) & 255;
            let r = (s & 0xFFFF) + (s >>> 16);
            return String((r & 0xFFFF) + (r >>> 16));
        }
        let c = 0;
        for (let i = 0; i < data.length; i++) { c = ((c >>> 1) | ((c & 1) << 15)) + (data.charCodeAt(i) & 255); c &= 0xFFFF; }
        return String(c);
    }
    cksumOf(data) {
        let t = [];
        for (let i = 0; i < 256; i++) {
            let c = i << 24;
            for (let k = 0; k < 8; k++) c = (c & 0x80000000) ? ((c << 1) ^ 0x04C11DB7) : (c << 1);
            t.push(c >>> 0);
        }
        let crc = 0;
        const step = b => { crc = ((crc << 8) ^ t[((crc >>> 24) ^ b) & 255]) >>> 0; };
        for (let i = 0; i < data.length; i++) step(data.charCodeAt(i) & 255);
        for (let n = data.length; n > 0; n = Math.floor(n / 256)) step(n & 255);
        return String((~crc) >>> 0);
    }
    cmdSum(parts) {
        let o = unixArgs(parts.slice(1)), sysv = !!o.flags.s;
        this.checksumEach(o.rest, "sum", d => sysv ? this.sumOf(d, true) + " " + String(Math.ceil(d.length / 512)) : this.sumOf(d, false).padStart(5, "0") + " " + String(Math.ceil(d.length / 1024)).padStart(5));
    }
    cmdCksum(parts) {
        this.checksumEach(unixArgs(parts.slice(1)).rest, "cksum", d => this.cksumOf(d) + " " + d.length);
    }
    numfmtOne(tok, from, to, fromUnit, toUnit, pad) {
        let m = /^(-?\d+(?:\.\d+)?)([KMGTPEZYkmgtpezy]?)(i?)$/.exec(tok);
        if (!m) return null;
        let base = from === "iec" || from === "iec-i" ? 1024 : 1000;
        let v = parseFloat(m[1]);
        if (m[2]) {
            if (from === "none") return null;
            v *= Math.pow(base, "KMGTPEZY".indexOf(m[2].toUpperCase()) + 1);
        }
        v = v * fromUnit / toUnit;
        if (to === "none") return String(v).padStart(pad);
        let sfx = to === "iec" || to === "iec-i" ? 1024 : 1000;
        let letters = "KMGTPEZY";
        let i = 0;
        while (i < 8 && Math.abs(v) >= Math.pow(sfx, i + 1)) i++;
        let body, unit = "";
        if (i === 0) body = String(Math.sign(v) * Math.ceil(Math.abs(v) - 1e-9));
        else {
            let n = v / Math.pow(sfx, i);
            body = Math.abs(n) < 10 ? (Math.sign(n) * Math.ceil(Math.abs(n) * 10 - 1e-9) / 10).toFixed(1) : String(Math.sign(n) * Math.ceil(Math.abs(n) - 1e-9));
            unit = letters.charAt(i - 1) + (to === "iec-i" ? "i" : "");
        }
        return (body + unit).padStart(pad);
    }
    cmdNumfmt(parts) {
        let o = unixArgs(parts.slice(1)), from = o.opts.from || "none", to = o.opts.to || "none";
        let fromUnit = parseFloat(o.opts["from-unit"] || "1") || 1, toUnit = parseFloat(o.opts["to-unit"] || "1") || 1;
        let pad = parseInt(o.opts.padding || "0", 10) || 0;
        if (!o.rest.length && Shell.stdin === null) { this.err("Usage: numfmt [--from=UNIT] [--to=UNIT] [--padding=N] [NUMBER...] or pipe into it"); return; }
        let items = o.rest.length ? o.rest : Shell.consumeStdin().join("\n").split(/\s+/).filter(Boolean);
        items.forEach(tok => {
            let r = this.numfmtOne(tok, from, to, fromUnit, toUnit, pad);
            if (r === null) { this.err("numfmt: invalid number: '" + tok + "'"); Shell.rc = 2; }
            else this.out(r);
        });
    }
    cmdFactor(parts) {
        let args = parts.slice(1);
        if (!args.length) {
            if (Shell.stdin === null) { this.err("Usage: factor NUMBER... or pipe numbers into it"); return; }
            args = Shell.consumeStdin().join(" ").split(/\s+/).filter(Boolean);
        }
        args.forEach(tok => {
            if (!/^\d+$/.test(tok)) { this.err("factor: '" + tok + "' is not a valid positive integer"); Shell.rc = 1; return; }
            let n = Number(tok);
            if (n > 9007199254740991) { this.err("factor: '" + tok + "' is too large"); Shell.rc = 1; return; }
            let label = String(n), f = [], d = 2, rest = n;
            while (rest > 1 && d * d <= rest) {
                while (rest % d === 0) { f.push(d); rest /= d; }
                d += d === 2 ? 1 : 2;
            }
            if (rest > 1) f.push(rest);
            this.out(label + ":" + f.map(x => " " + x).join(""));
        });
    }
    cmdTsort(parts) {
        let o = unixArgs(parts.slice(1));
        let lines = this.textInput(o.rest, "tsort");
        if (!lines) { this.err("Usage: tsort [FILE] or pipe into it"); return; }
        let toks = lines.join(" ").split(/\s+/).filter(Boolean);
        if (toks.length % 2) { this.err("tsort: input contains an odd number of tokens"); Shell.rc = 1; return; }
        let order = [], indeg = new Map(), adj = new Map();
        const node = n => { if (!indeg.has(n)) { indeg.set(n, 0); adj.set(n, []); order.push(n); } };
        for (let i = 0; i < toks.length; i += 2) {
            let a = toks[i], b = toks[i + 1];
            node(a); node(b);
            if (a !== b) { adj.get(a).push(b); indeg.set(b, indeg.get(b) + 1); }
        }
        let queue = order.filter(n => indeg.get(n) === 0), done = new Set(), res = [];
        for (let qi = 0; qi < queue.length; qi++) {
            let n = queue[qi];
            res.push(n); done.add(n);
            for (let m of adj.get(n)) { indeg.set(m, indeg.get(m) - 1); if (indeg.get(m) === 0) queue.push(m); }
        }
        if (res.length < order.length) {
            this.err("tsort: input contains a loop:");
            Shell.rc = 1;
            res = res.concat(order.filter(n => !done.has(n)));
        }
        res.forEach(n => this.out(n));
    }
    blanksToTabs(from, to, t) {
        let out = "", pos = from, total = to - from;
        while (pos < to) {
            let stop = (Math.floor(pos / t) + 1) * t;
            if (stop <= to && total >= 2) { out += "\t"; pos = stop; }
            else { out += " "; pos++; }
        }
        return out;
    }
    cmdUnexpand(parts) {
        let o = unixArgs(parts.slice(1), ["t"]), all = !!o.flags.a;
        let t = parseInt(o.opts.t || "8", 10);
        if (!(t > 0)) { this.err("unexpand: tab size must be a positive number"); return; }
        let lines = this.textInput(o.rest, "unexpand");
        if (!lines) { this.err("Usage: unexpand [-a] [-t N] [FILE...] or pipe into it"); return; }
        lines.forEach(line => {
            let res = "", col = 0, i = 0, leading = true;
            while (i < line.length) {
                let ch = line.charAt(i);
                if (ch !== " " && ch !== "\t") { res += ch; col++; leading = false; i++; continue; }
                let j = i, c = col;
                while (j < line.length && (line.charAt(j) === " " || line.charAt(j) === "\t")) {
                    c = line.charAt(j) === "\t" ? (Math.floor(c / t) + 1) * t : c + 1;
                    j++;
                }
                if (!leading && !all) res += line.slice(i, j);
                else res += this.blanksToTabs(col, c, t);
                col = c; i = j;
            }
            this.out(res);
        });
    }
    cmdPr(parts) {
        let o = unixArgs(parts.slice(1), ["h", "l", "w"]), f = o.flags;
        let lines = this.textInput(o.rest, "pr");
        if (!lines) { this.err("Usage: pr [-t] [-h HEADER] [-l PAGELEN] [-w WIDTH] [FILE...] or pipe into it"); return; }
        if (!lines.length) return;
        let len = parseInt(o.opts.l || "66", 10) || 66;
        let width = o.opts.w !== undefined ? parseInt(o.opts.w, 10) : 0;
        let title = o.opts.h !== undefined ? o.opts.h : (o.rest.length ? o.rest[0] : "");
        let plain = !!f.t;
        let body = plain ? len : Math.max(1, len - 10);
        let d = new Date();
        let stamp = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + " " + String(d.getHours()).padStart(2, "0") + ":" + String(d.getMinutes()).padStart(2, "0");
        let page = 0;
        for (let i = 0; i < lines.length; i += body) {
            page++;
            if (!plain) { this.out(""); this.out(stamp + "  " + title + "  Page " + page); this.out(""); this.out(""); }
            lines.slice(i, i + body).forEach(l => this.out(width > 0 ? l.slice(0, width) : l));
            if (!plain) for (let k = 0; k < 6; k++) this.out("");
        }
    }
    cmdPtx(parts) {
        let o = unixArgs(parts.slice(1), ["w", "i"]);
        let width = parseInt(o.opts.w || "72", 10) || 72;
        let skip = new Set(["a", "an", "and", "as", "at", "but", "by", "for", "from", "in", "is", "it", "of", "on", "or", "the", "to", "with"]);
        if (o.opts.i !== undefined) {
            let ig = Shell.fileLines(o.opts.i);
            if (!ig) { this.err("ptx: " + o.opts.i + ": No such file or directory"); return; }
            ig.forEach(w => skip.add(w.trim().toLowerCase()));
        }
        let lines = this.textInput(o.rest, "ptx");
        if (!lines) { this.err("Usage: ptx [-w N] [-i IGNORE_FILE] [FILE...] or pipe into it"); return; }
        let entries = [];
        lines.forEach((line, li) => {
            let re = /[A-Za-z0-9]+/g, m;
            while ((m = re.exec(line)) !== null) {
                let w = m[0];
                if (skip.has(w.toLowerCase())) continue;
                entries.push({ key: w.toLowerCase(), word: w, left: line.slice(0, m.index), right: line.slice(m.index + w.length), li: li, pos: m.index });
            }
        });
        entries.sort((a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : ((a.li - b.li) || (a.pos - b.pos)));
        const col = Math.max(10, Math.floor(width / 2) - 10);
        entries.forEach(e => {
            let lft = e.left.replace(/\s+/g, " ").slice(-col).padStart(col);
            let rgt = e.right.replace(/\s+/g, " ").trim().slice(0, Math.max(0, width - col - e.word.length));
            this.out(lft + e.word + " " + rgt);
        });
    }
    writeBytesFile(path, bytes) {
        try {
            let st = new ActiveXObject("ADODB.Stream");
            st.Type = 2;
            st.Charset = "iso-8859-1";
            st.Open();
            st.WriteText(bytes, 0);
            st.SaveToFile(path, 2);
            st.Close();
            return true;
        } catch (e) { ErrLog.note("Terminal.writeBytesFile", e); this.err("cannot write " + path + ": " + e.message); return false; }
    }
    cmdDd(parts) {
        let o = {};
        for (let a of parts.slice(1)) {
            let m = /^([a-z]+)=(.*)$/.exec(a);
            if (!m) { this.err("dd: unrecognized operand '" + a + "'"); return; }
            o[m[1]] = m[2];
        }
        const size = v => {
            let m = /^(\d+)([cwbkKMG]?)$/.exec(v || "");
            return m ? +m[1] * ({ "": 1, c: 1, w: 2, b: 512, k: 1024, K: 1024, M: 1048576, G: 1073741824 })[m[2]] : null;
        };
        let bs = o.bs !== undefined ? size(o.bs) : 512;
        if (bs === null || !(bs > 0)) { this.err("dd: invalid number: '" + o.bs + "'"); return; }
        let count = o.count !== undefined ? parseInt(o.count, 10) : null;
        let skip = o.skip !== undefined ? parseInt(o.skip, 10) : 0;
        let seek = o.seek !== undefined ? parseInt(o.seek, 10) : 0;
        let input = o.if !== undefined ? this.readBytes(o.if, "dd") : this.inputBytes([], "dd");
        if (input === null) { if (o.if === undefined) this.err("dd: no input (use if=FILE or pipe into it)"); return; }
        let start = Math.min(input.length, skip * bs);
        let end = count === null ? input.length : Math.min(input.length, start + count * bs);
        let data = input.slice(start, end);
        let inFull = Math.floor(data.length / bs), inPart = data.length % bs ? 1 : 0;
        if (o.of !== undefined) {
            let dst = this.fsResolve(o.of);
            if (!this.fsAllow(dst, "w", "dd")) return;
            let off = seek * bs, notrunc = (o.conv || "").split(",").indexOf("notrunc") >= 0;
            let result;
            if (notrunc) {
                let old = "";
                if (art1Fso().FileExists(dst)) { old = this.readBytes(o.of, "dd"); if (old === null) return; }
                if (old.length < off) old += "\0".repeat(off - old.length);
                result = old.slice(0, off) + data + old.slice(off + data.length);
            } else result = "\0".repeat(off) + data;
            if (!this.writeBytesFile(dst, result)) return;
        } else {
            let t = this.utf8Text(data);
            if (t === null) { this.err("dd: binary output requires of=FILE"); return; }
            if (t.length) {
                let ended = /\n$/.test(t);
                t.replace(/\n$/, "").split("\n").forEach(l => this.out(l));
                if (!ended && Shell.cap) Shell.cap.noNl = true;
            }
        }
        if (o.status !== "none") {
            this.err(inFull + "+" + inPart + " records in");
            this.err(inFull + "+" + inPart + " records out");
            this.err(data.length + " bytes copied");
        }
    }
    cmdInstall(parts) {
        let o = unixArgs(parts.slice(1), ["m", "o", "g", "S"]), f = o.flags;
        if (f.d) {
            if (!o.rest.length) { this.err("install: missing operand"); return; }
            this.fsMkdir(o.rest);
            return;
        }
        if (o.rest.length < 2) { this.err("install: missing destination file operand after '" + (o.rest[0] || "") + "'"); return; }
        let dest = o.rest[o.rest.length - 1], srcs = o.rest.slice(0, -1);
        if (f.D) {
            let parent = dest.replace(/[\\\/][^\\\/]*$/, "");
            if (parent && parent !== dest && !art1Fso().FolderExists(this.fsResolve(parent))) this.fsMkdir([parent]);
        }
        this.fsCp(srcs.concat([dest]), false);
    }
    cmdUnlink(parts) {
        let args = parts.slice(1);
        if (args.length !== 1) { this.err(args.length ? "unlink: extra operand '" + args[1] + "'" : "unlink: missing operand"); return; }
        let p = this.fsResolve(args[0]), fso = art1Fso();
        if (!this.fsAllow(p, "w", "unlink")) return;
        if (fso.FolderExists(p)) { this.err("unlink: cannot unlink '" + args[0] + "': Is a directory"); return; }
        if (!fso.FileExists(p)) { this.err("unlink: cannot unlink '" + args[0] + "': No such file or directory"); return; }
        try { fso.DeleteFile(p, true); } catch (e) { ErrLog.note("Terminal.cmdUnlink", e); this.err("unlink: cannot unlink '" + args[0] + "': " + e.message); }
    }
    cmdTruncate(parts) {
        let o = unixArgs(parts.slice(1), ["s"]), f = o.flags;
        if (o.opts.s === undefined || !o.rest.length) { this.err("Usage: truncate -s SIZE [-c] FILE..."); return; }
        let sm = /^([+-]?)(\d+)([KkMG]?)$/.exec(o.opts.s);
        if (!sm) { this.err("truncate: invalid number: '" + o.opts.s + "'"); return; }
        let amount = +sm[2] * ({ "": 1, K: 1024, k: 1024, M: 1048576, G: 1073741824 })[sm[3]];
        o.rest.forEach(spec => {
            let p = this.fsResolve(spec), exists = art1Fso().FileExists(p);
            if (!this.fsAllow(p, "w", "truncate")) return;
            if (!exists && f.c) return;
            let cur = exists ? this.readBytes(spec, "truncate") : "";
            if (cur === null) return;
            let size = sm[1] === "+" ? cur.length + amount : sm[1] === "-" ? Math.max(0, cur.length - amount) : amount;
            if (size > 67108864) { this.err("truncate: " + spec + ": size is over 64 MB"); return; }
            let data = size <= cur.length ? cur.slice(0, size) : cur + "\0".repeat(size - cur.length);
            this.writeBytesFile(p, data);
        });
    }
    cmdShred(parts) {
        let o = unixArgs(parts.slice(1), ["n"]), f = o.flags;
        let passes = o.opts.n !== undefined ? parseInt(o.opts.n, 10) : 3;
        if (!(passes >= 0) || !o.rest.length) { this.err("Usage: shred [-n N] [-z] [-u] FILE..."); return; }
        o.rest.forEach(spec => {
            let p = this.fsResolve(spec), fso = art1Fso();
            if (!this.fsAllow(p, "w", "shred")) return;
            if (!fso.FileExists(p)) { this.err("shred: " + spec + ": No such file or directory"); return; }
            let size = fso.GetFile(p).Size;
            if (size > 16777216) { this.err("shred: " + spec + ": file is over 16 MB"); return; }
            const rnd = n => { let s = ""; for (let i = 0; i < n; i++) s += String.fromCharCode(Math.floor(Math.random() * 256)); return s; };
            for (let k = 0; k < passes; k++) if (!this.writeBytesFile(p, rnd(size))) return;
            if (f.z && !this.writeBytesFile(p, "\0".repeat(size))) return;
            if (f.u) { try { fso.DeleteFile(p, true); } catch (e) { ErrLog.note("Terminal.cmdShred", e); this.err("shred: " + spec + ": " + e.message); } }
        });
    }
    cmdVdir(parts) {
        this.handleFsCommand(["fs", "ls", "-l"].concat(parts.slice(1)));
    }
    cmdPathchk(parts) {
        let o = unixArgs(parts.slice(1)), portable = !!o.flags.p, strict = !!o.flags.P;
        if (!o.rest.length) { this.err("Usage: pathchk [-p] [-P] NAME..."); return; }
        let ok = true;
        const bad = msg => { this.err("pathchk: " + msg); ok = false; };
        o.rest.forEach(name => {
            if (name === "") { bad("'': No such file or directory"); return; }
            if (name.length > 4096) { bad("'" + name + "': File name too long"); return; }
            let comps = name.split("/");
            if (comps.some(c => c.length > 255)) { bad("'" + name + "': File name too long"); return; }
            if (portable && /[^A-Za-z0-9._\/-]/.test(name)) { bad("'" + name + "': nonportable character"); return; }
            if (strict && comps.some(c => c.charAt(0) === "-")) { bad("'" + name + "': leading '-' in a component of file name"); return; }
        });
        Shell.rc = ok ? 0 : 1;
    }
    cmdCsplit(parts) {
        let o = unixArgs(parts.slice(1), ["f", "n"]), f = o.flags;
        let file = o.rest[0];
        if (!file || o.rest.length < 2) { this.err("Usage: csplit [-f PREFIX] [-n DIGITS] [-s] FILE PATTERN..."); return; }
        let lines = file === "-" ? Shell.consumeStdin() : Shell.fileLines(file);
        if (!lines) { this.err("csplit: " + file + ": No such file or directory"); return; }
        let prefix = o.opts.f !== undefined ? o.opts.f : "xx";
        let digits = parseInt(o.opts.n || "2", 10) || 2;
        let pats = [];
        for (let tok of o.rest.slice(1)) {
            if (/^\{(\d+|\*)\}$/.test(tok) && pats.length) pats[pats.length - 1].rep = tok.slice(1, -1);
            else pats.push({ p: tok, rep: undefined });
        }
        let plan = [], start = 0;
        for (let { p, rep } of pats) {
            if (/^\d+$/.test(p)) {
                let target = parseInt(p, 10) - 1;
                if (target <= start || target > lines.length) { this.err("csplit: " + p + ": line number out of range"); return; }
                plan.push({ from: start, to: target }); start = target;
                continue;
            }
            let m = /^\/(.+)\/([+-]\d+)?(?:\{(\d+|\*)\})?$/.exec(p);
            if (!m) { this.err("csplit: unsupported pattern: " + p); return; }
            let re;
            try { re = new RegExp(m[1]); } catch (e) { ErrLog.note("Terminal.cmdCsplit", e); this.err("csplit: invalid regex: " + m[1]); return; }
            let off = m[2] ? parseInt(m[2], 10) : 0;
            let times = (rep !== undefined ? rep : m[3]) === undefined ? 1 : (rep !== undefined ? rep : m[3]) === "*" ? Infinity : parseInt(rep !== undefined ? rep : m[3], 10) + 1;
            for (let r = 0; r < times; r++) {
                let idx = -1;
                for (let k = start + 1; k < lines.length; k++) if (re.test(lines[k])) { idx = k; break; }
                if (idx < 0) { if (r > 0 && times === Infinity) break; this.err("csplit: " + p + ": match not found"); return; }
                let target = Math.min(lines.length, Math.max(start + 1, idx + off));
                plan.push({ from: start, to: target }); start = target;
            }
        }
        plan.push({ from: start, to: lines.length });
        let sizes = [];
        for (let idx = 0; idx < plan.length; idx++) {
            let s = plan[idx], spec = prefix + String(idx).padStart(digits, "0"), dst = this.fsResolve(spec);
            if (!this.fsAllow(dst, "w", "csplit")) return;
            let text = lines.slice(s.from, s.to).join("\r\n");
            if (s.to > s.from && !(s.to === lines.length && lines.noNl)) text += "\r\n";
            if (!this.writeBytesFile(dst, this.utf8Bytes(text))) return;
            sizes.push(this.utf8Bytes(text).length);
        }
        if (!f.s) sizes.forEach(n => this.out(String(n)));
    }
    lnOne(spec, linkSpec, force, symbolic, verbose) {
        let tp = this.fsResolve(spec), lp = this.fsResolve(linkSpec), fso = art1Fso();
        if (!this.fsAllow(lp, "w", "ln")) return;
        if (!symbolic && !this.fsAllow(tp, "r", "ln")) return;
        let kind = symbolic ? "symbolic link" : "hard link";
        let isDir = fso.FolderExists(tp), isFile = fso.FileExists(tp);
        if (!symbolic && !isFile) {
            this.err(isDir ? "ln: " + spec + ": hard link not allowed for a directory" : "ln: failed to access '" + spec + "': No such file or directory");
            Shell.rc = 1;
            return;
        }
        if (!cmdSafe(tp) || !cmdSafe(lp)) { this.err("ln: refusing: a path contains characters that are unsafe for cmd.exe"); Shell.rc = 1; return; }
        if (fso.FolderExists(lp)) { this.err("ln: cannot overwrite directory '" + linkSpec + "'"); Shell.rc = 1; return; }
        if (fso.FileExists(lp)) {
            if (!force) { this.err("ln: failed to create " + kind + " '" + linkSpec + "': File exists"); Shell.rc = 1; return; }
            if (tp.toLowerCase() === lp.toLowerCase()) { this.err("ln: '" + linkSpec + "' and '" + spec + "' are the same file"); Shell.rc = 1; return; }
            try { fso.DeleteFile(lp, true); } catch (e) { ErrLog.note("Terminal.lnOne", e); this.err("ln: cannot remove '" + linkSpec + "': " + e.message); Shell.rc = 1; return; }
        }
        let flag = symbolic ? (isDir ? "/D " : "") : "/H ";
        runCmdCaptureAsync("mklink " + flag + '"' + lp + '" "' + tp + '"', t => {
            let text = String(t || "").trim();
            if (/created/i.test(text)) {
                Shell.rc = 0;
                if (verbose) this.out("'" + linkSpec + "' -> '" + spec + "'");
            } else {
                this.err("ln: failed to create " + kind + " '" + linkSpec + "': " + (/privilege/i.test(text) ? "needs admin rights or Developer Mode" : (text || "mklink gave no output")));
                Shell.rc = 1;
            }
            Paint.all();
        }, 15000);
    }
    cmdLn(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, rest = o.rest;
        if (rest.length < 2) { this.err("Usage: ln [-sfv] TARGET LINK  or  ln [-sfv] TARGET... DIRECTORY"); Shell.rc = 1; return; }
        let fso = art1Fso(), dest = rest[rest.length - 1];
        let pairs;
        if (rest.length > 2 || fso.FolderExists(this.fsResolve(dest))) {
            if (!fso.FolderExists(this.fsResolve(dest))) { this.err("ln: target '" + dest + "' is not a directory"); Shell.rc = 1; return; }
            pairs = rest.slice(0, -1).map(t => ({ target: t, link: stripSlash(dest) + "\\" + t.split(/[\\\/]/).filter(Boolean).pop() }));
        } else pairs = [{ target: rest[0], link: dest }];
        pairs.forEach(pr => this.lnOne(pr.target, pr.link, !!f.f, !!f.s, !!f.v));
    }
    cmdLink(parts) {
        if (parts.length !== 3) { this.err("Usage: link FILE1 FILE2"); Shell.rc = 1; return; }
        this.lnOne(parts[1], parts[2], false, false, false);
    }
    cmdChown(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags, owner = o.rest[0], files = o.rest.slice(1);
        if (!owner || !files.length) { this.err("Usage: chown [-Rvy] OWNER FILE..."); Shell.rc = 1; return; }
        if (owner.indexOf(":") >= 0) { this.err("chown: group changes (OWNER:GROUP) are not supported on this host"); Shell.rc = 1; return; }
        if (!cmdSafe(owner)) { this.err("chown: refusing: owner name contains characters unsafe for cmd.exe"); Shell.rc = 1; return; }
        let fso = art1Fso(), targets = [];
        for (let spec of files) {
            let p = this.fsResolve(spec);
            if (!this.fsAllow(p, "w", "chown")) return;
            if (!fso.FileExists(p) && !fso.FolderExists(p)) { this.err("chown: cannot access '" + spec + "': No such file or directory"); Shell.rc = 1; return; }
            if (!cmdSafe(p)) { this.err("chown: refusing: '" + spec + "' contains characters unsafe for cmd.exe"); Shell.rc = 1; return; }
            targets.push({ spec: spec, path: p });
        }
        let recurse = !!f.R, verbose = !!f.v;
        this.ask(!!(f.y || f.yes), "Set owner of " + targets.length + " item(s) to " + owner + (recurse ? " (recursively)" : "") + "?", () => {
            targets.forEach(tg => {
                let cmd = 'icacls "' + tg.path + '" /setowner "' + owner + '"' + (recurse ? " /T /C" : "");
                runCmdCaptureAsync(cmd, t => {
                    let text = String(t || "").replace(/\s+/g, " ").trim();
                    if (/Successfully processed/i.test(text)) { Shell.rc = 0; if (verbose) this.out("changed owner of '" + tg.spec + "' to '" + owner + "'"); }
                    else { this.err("chown: '" + tg.spec + "': " + (text || "no response from icacls").slice(0, 200)); Shell.rc = 1; }
                    Paint.all();
                }, 60000);
            });
        });
    }
    cmdUnsupported(core) {
        const why = { chcon: "SELinux labels", runcon: "SELinux contexts", chroot: "change of root directory", mknod: "device nodes", mkfifo: "named pipes", stdbuf: "stdio buffering", pinky: "finger-style user info", dircolors: "ls colour settings", chgrp: "Windows uses ACL entries, not groups; see chown" };
        this.err(core + ": not supported on this host (" + why[core] + ")");
        Shell.rc = 1;
    }
    identMasked() { return !!window.GetProperty("Ident.Mask", true); }
    identUser() { return this.identMasked() ? "guest" : (winEnv("USERNAME") || "user"); }
    csvFields(line) { return (String(line).match(/"[^"]*"/g) || []).map(s => s.slice(1, -1)); }
    nowStamp() {
        let d = new Date(), p = n => String(n).padStart(2, "0");
        return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + " " + p(d.getHours()) + ":" + p(d.getMinutes());
    }
    runCmdMaybeSync(cmd, cb, timeoutMs) { // XD
        if (Shell.direct && Shell.depth === 0) runCmdCaptureAsync(cmd, cb, timeoutMs);
        else cb(this.runCmdCapture(cmd));
    }
    queryUsers(cb) {
        this.runCmdMaybeSync("query user", t => {
            let text = String(t || "");
            let rows = /USERNAME/i.test(text) ? text.split(/\r?\n/).filter(l => l.trim() && !/USERNAME/i.test(l)).map(l => {
                let tok = l.replace(/^\s*>?\s*/, "").trim().split(/\s+/);
                let idx = tok.findIndex(x => /^(Active|Disc|Running|Down)$/i.test(x));
                return { name: tok[0], session: /^\d+$/.test(tok[1] || "") ? "" : (tok[1] || ""), logon: idx >= 0 ? tok.slice(idx + 2).join(" ") : "" };
            }).filter(r => r.name) : [];
            cb(rows.length ? rows : [{ name: this.identUser(), session: "", logon: "" }]);
            Paint.all();
        }, 15000);
    }
    cmdWhoami(parts) {
        if (this.identMasked()) this.log("guest@yae-shrine (probably being watched)");
        else this.out(this.identUser());
    }
    cmdLogname(parts) { this.out(this.identUser()); }
    cmdId(parts) {
        if (this.identMasked()) { this.out("uid=1000(guest) gid=1000(guest) groups=1000(guest)"); return; }
        this.runCmdMaybeSync("whoami /user /fo csv /nh", u => {
            let uf = this.csvFields(String(u || "").split(/\r?\n/)[0] || "");
            if (uf.length < 2) { this.err("id: could not read the current user"); Shell.rc = 1; Paint.all(); return; }
			this.runCmdMaybeSync("whoami /groups /fo csv /nh", g => {
                let groups = String(g || "").split(/\r?\n/).filter(Boolean).map(l => this.csvFields(l)).filter(f => f.length >= 3).map(f => f[0] + "(" + f[2] + ")");
                this.out("uid=" + uf[1] + "(" + uf[0] + ") groups=" + groups.join(","));
                Paint.all();
            }, 15000);
        }, 15000);
    }
    cmdGroups(parts) {
        if (this.identMasked()) { this.out("guest"); return; }
        this.runCmdMaybeSync("whoami /groups /fo csv /nh", g => {
            let names = String(g || "").split(/\r?\n/).filter(Boolean).map(l => this.csvFields(l)[0]).filter(Boolean);
            this.out(names.length ? names.join(" ") : this.identUser());
            Paint.all();
        }, 15000);
    }
    cmdUsers(parts) {
        if (this.identMasked()) { this.out("guest"); return; }
        this.queryUsers(rows => this.out([...new Set(rows.map(r => r.name))].sort().join(" ")));
    }
    cmdWho(parts) {
        if (this.identMasked()) { this.out("guest".padEnd(12) + "console".padEnd(12) + this.nowStamp()); return; }
        this.queryUsers(rows => rows.forEach(r => this.out(r.name.padEnd(12) + (r.session || "-").padEnd(12) + r.logon)));
    }
    cmdNproc(parts) {
        let o = unixArgs(parts.slice(1)), total = parseInt(winEnv("NUMBER_OF_PROCESSORS") || "1", 10) || 1;
        let ignore = parseInt(o.opts.ignore || "0", 10) || 0;
        this.out(String(Math.max(1, total - ignore)));
    }
    cmdHostid(parts) {
        if (this.identMasked()) { this.out("007f0100"); return; }
        this.runCmdMaybeSync('reg query "HKLM\\SOFTWARE\\Microsoft\\Cryptography" /v MachineGuid', t => {
            let m = /MachineGuid\s+REG_SZ\s+([0-9A-Fa-f-]{36})/.exec(String(t || ""));
            if (m) this.out(m[1].replace(/-/g, "").slice(0, 8).toLowerCase());
            else { this.err("hostid: could not read the machine id"); Shell.rc = 1; }
            Paint.all();
        }, 15000);
    }
    cmdIdent(parts) {
        let a = (parts[1] || "").toLowerCase();
        if (a === "on" || a === "off") { window.SetProperty("Ident.Mask", a === "on"); this.log("[OK] identity masking is " + a); Paint.all(); return; }
        if (a) { this.err("Usage: ident [on|off]"); Shell.rc = 1; return; }
        this.log("[ident] masking is " + (this.identMasked() ? "on" : "off") + " (on: whoami, id and users show guest)");
    }
    cmdFile(parts) {
        let o = unixArgs(parts.slice(1)), fso = art1Fso();
        o.rest.forEach(sp => {
            let p = this.fsResolve(sp);
            if (!this.fsAllow(p, "r", "file")) return;
            try {
                if (fso.FolderExists(p)) this.out(sp + ": directory");
                else if (fso.FileExists(p)) this.out(sp + ": " + (art1Ext(p) || "data") + " (" + fso.GetFile(p).Size + " bytes)");
                else this.out(sp + ": cannot open");
            } catch (e) { ErrLog.note("Terminal.cmdFile:26618", e); this.err("file: " + e.message); }
        });
    }
    cmdCut(parts) {
        const usage = "Usage: cut [-s] -d SEP -f 1,3   |   cut -c 1-10   [FILE...]";
        let o = this.shortArgs(parts.slice(1), "cut", "sn", "dfcbO", { complement: "C", "output-delimiter": "O", delimiter: "d", fields: "f", characters: "c", bytes: "b", "only-delimited": "s" });
        if (!o) return;
        let chars = o.o.f === undefined, spec = chars ? (o.o.c !== undefined ? o.o.c : o.o.b) : o.o.f;
        if (spec === undefined || !/^[0-9,\-]+$/.test(spec)) { this.err(usage); return; }
        let lines = this.textInput(o.rest, "cut");
        if (!lines && !o.rest.length) { this.err(usage); return; }
        if (!lines) return;
        let want = [];
        spec.split(",").forEach(p => {
            let m = /^(\d*)-(\d*)$/.exec(p);
            if (m) want.push([m[1] ? +m[1] : 1, m[2] ? +m[2] : 1e9]);
            else if (/^\d+$/.test(p)) want.push([+p, +p]);
        });
        let pick = i => want.some(w => i >= w[0] && i <= w[1]) !== !!o.f.C;
        let d = o.o.d !== undefined ? o.o.d : "\t";
        let shown = 0, cap = Shell.direct ? 2000 : Infinity;
        lines.forEach(l => {
            if (shown++ >= cap) return;
            if (chars) {
                let items = o.o.c === undefined ? this.utf8Bytes(l).split("") : Array.from(l);
                let groups = [], on = false;
                items.forEach((c, i) => {
                    if (!pick(i + 1)) { on = false; return; }
                    if (!on) groups.push("");
                    groups[groups.length - 1] += c;
                    on = true;
                });
                let text = groups.join(o.o.O !== undefined ? o.o.O : "");
                if (o.o.c === undefined) { let dec = this.utf8Text(text); if (dec !== null) text = dec; }
                this.out(text);
                return;
            }
            if (l.indexOf(d) < 0) { if (!o.f.s) this.out(l); return; }
            this.out(l.split(d).filter((c, i) => pick(i + 1)).join(o.o.O !== undefined ? o.o.O : d));
        });
        if (shown > cap) this.log("... " + (shown - cap) + " more lines not shown");
    }
    cmdAnnihilate(parts) {
        if (Shell.depth > 0 || Shell.stdin !== null || !Shell.direct) { this.err("[!] annihilate can only be typed by hand."); return; }
        let fso; try { fso = art1Fso(); } catch (e) { ErrLog.note("Terminal.cmdAnnihilate:26662", e); this.err("[!] File access is unavailable here."); return; }
        let roots = [];
        [F2kEnv.get("HOME"), F2kEnv.get("PREFIX")].forEach(p => {
            p = stripSlash(p || "");
            if (p && !roots.some(r => r.toLowerCase() === p.toLowerCase())) roots.push(p);
        });
        let risky = roots.filter(r => this.fsProtected(r, true));
        roots = roots.filter(r => risky.indexOf(r) < 0);
        let isAudio = n => AUDIO_EXTS.indexOf(art1Ext(n)) >= 0;
        let songDirs = [];
        let scan = (d, depth) => {
            if (depth > 12 || songDirs.length >= 200) return;
            try {
                let f = fso.GetFolder(d), has = false;
                for (let e = new Enumerator(f.Files); !e.atEnd(); e.moveNext()) { if (isAudio(e.item().Name)) { has = true; break; } }
                if (has) songDirs.push(d);
                for (let s = new Enumerator(f.SubFolders); !s.atEnd(); s.moveNext()) { if (!(s.item().Attributes & 1024)) scan(s.item().Path, depth + 1); }
            } catch (e) { ErrLog.note("Terminal.scan:26679", e); }
        };
        roots.forEach(r => { try { if (fso.FolderExists(r)) scan(r, 0); } catch (e) { ErrLog.note("Terminal.cmdAnnihilate:26681", e); } });

        this.log({ text: "annihilate: remove Project Guuji completely", color: COL_TERM_GOLD },
                 "  - stops serve / ftpd / tunnel",
                 "  - deletes the files inside: " + (roots.join("   ") || "(nothing)"),
                 "  - erases every saved skin setting and profile",
                 "  - then opens the panel's Configure window so you can blank the code");
        risky.forEach(r => this.log("[!] Skipping " + r + " (too risky to delete, it holds your profile or system files)."));
        if (songDirs.length) {
            this.log("[!] SONGS FOUND. These folders will NOT be touched (" + songDirs.length + "):");
            songDirs.slice(0, 10).forEach(d => this.log("      " + d));
            if (songDirs.length > 10) this.log("      ... " + (songDirs.length - 10) + " more");
        }
        if (!Root.on) this.log("[i] Tip: save things first. profile export    playlist export <name>    (your foobar2000 playlists and songs are not deleted)");

        this.askTyped("This cannot be undone. Wipe the skin now?", "annihilate", () => {
            try {
                let sh2 = getShell(), vdir = stripSlash(F2kEnv.get("PREFIX")) + "\\var\\";
                [["serve.pid", "powershell.exe"], ["ftpd.pid", "powershell.exe"], ["api.pid", "powershell.exe"], ["honeypot.pid", "powershell.exe"], ["tunnel.pid", "cloudflared.exe"]].forEach(x => {
                    try {
                        let pf = vdir + x[0];
                        if (!fso.FileExists(pf)) return;
                        let pid = parseInt(art1ReadText(pf), 10);
                        if (pid > 0) sh2.Run('taskkill /F /T /FI "PID eq ' + pid + '" /FI "IMAGENAME eq ' + x[1] + '"', 0, true);
                        fso.DeleteFile(pf, true);
                    } catch (e1) { ErrLog.note("Terminal.cmdAnnihilate:26706", e1); }
                });
            } catch (e0) { ErrLog.note("Terminal.cmdAnnihilate:26708", e0); }
            try { YemkApi.stop(); Bridge.haltAll(); } catch (e) { ErrLog.note("Terminal.cmdAnnihilate:26709", e); }
            LogCfg.fileOn = false; LogFile.queue = [];
            let gone = 0, kept = 0;
            let wipe = d => {
                let keep = false, f;
                try { f = fso.GetFolder(d); } catch (e) { ErrLog.note("Terminal.wipe:26714", e); return true; }
                try { for (let s = new Enumerator(f.SubFolders); !s.atEnd(); s.moveNext()) { let sf = s.item(); if ((sf.Attributes & 1024) || wipe(sf.Path)) keep = true; } } catch (e) { ErrLog.note("Terminal.wipe:26715", e); keep = true; }
                let direct = false;
                try { for (let e = new Enumerator(f.Files); !e.atEnd(); e.moveNext()) { if (isAudio(e.item().Name)) { direct = true; break; } } } catch (e) { ErrLog.note("Terminal.wipe:26717", e); direct = true; }
                if (direct) keep = true;
                else {
                    try {
                        let fl = []; for (let e2 = new Enumerator(f.Files); !e2.atEnd(); e2.moveNext()) fl.push(e2.item().Path);
                        fl.forEach(p => { try { fso.DeleteFile(p, true); gone++; } catch (e3) { ErrLog.note("Terminal.wipe:26722", e3); keep = true; } });
                    } catch (e) { ErrLog.note("Terminal.wipe:26723", e); keep = true; }
                }
                if (!keep) { try { fso.DeleteFolder(d, true); } catch (e) { ErrLog.note("Terminal.wipe:26725", e); keep = true; } } else kept++;
                return keep;
            };
            roots.forEach(r => { try { if (fso.FolderExists(r)) wipe(r); } catch (e) { ErrLog.note("Terminal.cmdAnnihilate:26728", e); } });
            _wiped = true;
            SKIN_PROPS.forEach(k => { try { window.SetProperty(k, null); } catch (e) { ErrLog.note("Terminal.cmdAnnihilate:26730", e); } });
            try { window.SetProperty = function () {}; } catch (e) { ErrLog.note("Terminal.cmdAnnihilate:26731", e); }
            this.log("[OK] Removed " + gone + " file(s). " + kept + " folder(s) kept because they hold songs or could not be deleted.",
                     "[OK] All saved skin settings erased.",
                     "[*] Last step: in the Configure window, press Ctrl+A, Delete, then Apply. Do not click anything else first.");
            Paint.all();
            if (typeof setTimeout === "function") setTimeout(() => { try { window.ShowConfigure(); } catch (e) { ErrLog.note("Terminal.cmdAnnihilate:26736", e); } }, 400);
        });
    }
    askRoot(t, w, y) { if (Root.on) { y(); return; } this.askTyped(t, w, y); }
	cmdLayout(parts) {
        let sub = String(parts[1] || "").toLowerCase(), a = parts.slice(2);
        if (!sub || sub === "ui" || sub === "popup") { mainApp.layoutPopup.toggle(); this.log("[OK] Layout window toggled (shortcut: Ctrl+L)."); return; }
        if (sub === "edit") {
            let v = String(a[0] || "").toLowerCase();
            LayoutMgr.editMode = v === "on" ? true : (v === "off" ? false : !LayoutMgr.editMode);
            LayoutMgr.compute(); mainApp.center.updateList(); Paint.all();
            this.log("[OK] Edit layout mode: " + (LayoutMgr.editMode ? "ON (drag/snap panels)" : "OFF")); return;
        }
        if (sub === "list" || sub === "ls") {
            PANEL_IDS.forEach(id => {
                let p = LayoutMgr.panels[id], b = LayoutMgr.box(id);
                this.out(id.padEnd(12) + (p.visible ? "on  " : "off ") + (p.float ? "float" : "col" + (p.col + 1)).padEnd(7) + "mode=" + p.mode.padEnd(10) + b.x + "," + b.y + " " + b.w + "x" + b.h);
            });
            return;
        }
        if (sub === "preset") {
            let n = String(a[0] || "").toLowerCase();
            if (!LAYOUT_PRESETS.some(p => p[0] === n)) { this.err("Usage: layout preset <" + LAYOUT_PRESETS.map(p => p[0]).join("|") + ">"); return; }
            LayoutMgr.applyPreset(n); this.log("[OK] Preset applied: " + n); return;
        }
        if (sub === "show" || sub === "hide") {
            let id = String(a[0] || "").toLowerCase();
            if (!hasOwn(PANEL_DEFS, id)) { this.err("Unknown panel. Panels: " + PANEL_IDS.join(", ")); return; }
            LayoutMgr.setVisible(id, sub === "show"); this.log("[OK] " + id + " -> " + (sub === "show" ? "visible" : "hidden")); return;
        }
        if (sub === "mode") {
            let id = String(a[0] || "").toLowerCase(), m = String(a[1] || "").toLowerCase();
            if (!hasOwn(PANEL_DEFS, id)) { this.err("Unknown panel."); return; }
            if (!m) { this.log(id + " modes: " + PANEL_DEFS[id].modes.join(", ") + " (current: " + LayoutMgr.getMode(id) + ")"); return; }
            if (PANEL_DEFS[id].modes.indexOf(m) < 0) { this.err("Valid modes for " + id + ": " + PANEL_DEFS[id].modes.join(", ")); return; }
            LayoutMgr.setMode(id, m); this.log("[OK] " + id + " mode = " + m); return;
        }
        if (sub === "float" || sub === "dock") {
            let id = String(a[0] || "").toLowerCase();
            if (!hasOwn(PANEL_DEFS, id)) { this.err("Unknown panel."); return; }
            LayoutMgr.panels[id].float = (sub === "float");
            if (sub === "dock" && a[1] !== undefined) { let c = parseInt(a[1], 10) - 1; if (c >= 0 && c <= 2) { LayoutMgr.panels[id].col = c; LayoutMgr.normalizeColOrder(c); } }
            LayoutMgr.save(); LayoutMgr.compute(); mainApp.center.updateList(); Paint.all();
            this.log("[OK] " + id + " -> " + (sub === "float" ? "floating" : "docked")); return;
        }
        if (sub === "reset") { LayoutMgr.reset(); this.log("[OK] Layout reset to Classic."); return; }
        this.log("Usage: layout [ui|edit|list|preset <" + LAYOUT_PRESETS.map(p => p[0]).join("|") + ">|show <id>|hide <id>|mode <id> [m]|float <id>|dock <id> [1-3]|reset]");
    }
	cmdRoot(parts) {
		let sub = String(parts[1] || "").toLowerCase();
		let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
		if (UiHint.m(parts[1])) {
			if (!byHand) { this.err("[!] " + parts[0] + ": invalid argument(s)."); return; }
			let v = String(parts[2] || "");
			if (/^(?=[\x6f\x4f])(?=.{2}$)\u006f[\x6e\x4e]$/i.test(v)) {
				this.askTyped("Proceed?", "iknow", () => {
					UiHint.set(true);
					Root.enter();
					this.log("[OK] ui.hint updated.");
					runCmdCaptureAsync("whoami /groups", (t) => { Root.admin = /S-1-16-12288/.test(t); Paint.all(); }, 15000);
					Paint.all();
				});
			} else if (/^(?=[\x6f\x4f])(?=.{3}$)\u006f([\x66])\1$/i.test(v)) {
				UiHint.set(false);
				this.log("[OK] ui.hint cleared.");
			} else {
				this.err("[!] " + parts[0] + ": invalid argument(s).");
			}
			return;
		}
		if (sub === "protected" || sub === "prot") {
			let v = String(parts[2] || "").toLowerCase();
			if (v === "on" || v === "off") {
				if (!byHand) { this.err("[!] root protected: can only be typed by hand."); return; }
				SuTools.setProtEdit(v === "on"); Paint.all();
			} else if (v) { this.err("Usage: root protected <on|off>"); return; }
			this.log("[*] su may edit the protected playlist (" + PROTECTED_NAMES.join(" / ") + "): " + (SuTools.protEdit ? "on" : "off") + (Root.on ? "" : "   (applies while in su mode)"));
			return;
		}
		if (sub === "admin" || sub === "restart") {
			if (!byHand) { this.err("[!] root admin: can only be typed by hand."); return; }
			this.suAdminPrompt();
			return;
		}
		if (sub === "status") {
			this.log("[*] su mode: " + (Root.on ? "ON" : "off") + "   administrator: " + (Root.on ? (Root.admin ? "yes" : "no") : "unknown (enter su first)") + "   protected-playlist editing: " + (SuTools.protEdit ? "on" : "off"));
			return;
		}
		if (Root.on) { this.log("[*] Already root. Type exit to leave.   (root admin | root protected <on|off> | root status)"); return; }
		if (!byHand) { this.err("[!] root mode can only be started by typing it yourself."); return; }
		this.askTyped("Become root? No folder limits, no warnings, any password length on serve/ftpd.", "iknow", () => {
			Root.enter();
			this.log("[OK] root mode ON. The prompt is now ~ #. Type exit to go back.");
			if (SuTools.protEdit) this.log("[~] su can edit the protected playlist and delete song files (right-click > su tools, or Shift+Delete).");
			this.suAdminPrompt();
			Paint.all();
		});
	}
	suAdminPrompt() {
		runCmdCaptureAsync("whoami /groups", (t) => {
			Root.admin = /S-1-16-12288/.test(t);
			if (Root.admin) this.log("[OK] Running as Administrator: system folders unlocked.");
			else {
				this.log("[~] Not Administrator: system folders stay blocked.",
						 "    Restarting closes foobar2000 and shows a Windows UAC prompt. Say No at UAC and foobar2000 stays closed (just start it normally).",
						 "    Elevated apps can't take drag-and-drop from a normal Explorer, and mapped network drives may be missing.");
				this.ask(false, "Restart foobar2000 as Administrator now?", () => this.restartAsAdmin());
			}
			Paint.all();
		}, 15000);
	}
	restartAsAdmin() {
		let exe = "", fso;
		try { fso = art1Fso(); exe = cleanPath(fb.FoobarPath) + "foobar2000.exe"; } catch (e) { ErrLog.note("Terminal.restartAsAdmin:26849", e); }
		if (!exe || !pathVarSafe(exe) || !fso.FileExists(exe)) { this.err("[!] Could not find foobar2000.exe next to fb.FoobarPath."); return; }
		let ps = [
			"$exe = " + psq(exe),
			"$end = (Get-Date).AddSeconds(40)",
			"while ((Get-Date) -lt $end) {",
			"  $p = @(Get-Process -Name foobar2000 -ErrorAction SilentlyContinue | Where-Object { $_.Path -ieq $exe })",
			"  if ($p.Count -eq 0) { break }",
			"  Start-Sleep -Milliseconds 300",
			"}",
			"Start-Process -FilePath $exe -WorkingDirectory (Split-Path $exe) -Verb RunAs"
		].join("\r\n");
		try {
			window.SetProperty("Su.Resume", Date.now());   // see startup block below
			getShell().Run('cmd /c start "" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand ' + psEncode(ps), 0, false);
		} catch (e) { ErrLog.note("Terminal.restartAsAdmin:26864", e); this.err("[!] Could not start the restart helper: " + e.message); return; }
		this.log("[*] Closing foobar2000. Accept the UAC prompt to come back as Administrator + root.");
		LogFile.flush();
		if (typeof setTimeout === "function") setTimeout(() => { try { fb.Exit(); } catch (e) { ErrLog.note("Terminal.restartAsAdmin:26867", e); try { fb.RunMainMenuCommand("File/Exit"); } catch (e2) { ErrLog.note("Terminal.restartAsAdmin:26867", e2); } } }, 700);
		else { try { fb.Exit(); } catch (e) { ErrLog.note("Terminal.restartAsAdmin:26868", e); } }
	}
    cmdReset(parts) {
        let o = unixArgs(parts.slice(1)), f = o.flags;
        let skip = !!(f.y || f.yes);
        if (f.h || f.help) { this.printHelp("reset"); return; }
        let want = [], bad = [], isAll = false;
        let add = k => {
            if (k === "all") {
                isAll = true;
                Object.keys(RESET_ACTIONS).forEach(n => { if (n !== "favourites" && want.indexOf(n) < 0) want.push(n); });
            } else if (want.indexOf(k) < 0) want.push(k);
        };
        Object.keys(f).forEach(k => {
            if (k === "y" || k === "yes" || k === "h" || k === "help") return;
            if (hasOwn(RESET_FLAGS, k)) add(RESET_FLAGS[k]); else bad.push("-" + (k.length > 1 ? "-" : "") + k);
        });
        o.rest.forEach(w => {
            let k = String(w).toLowerCase();
            if (k.length > 1 && hasOwn(RESET_FLAGS, k)) add(RESET_FLAGS[k]); else bad.push(w);
        });
        if (bad.length) { this.err("[!] reset: don't know: " + bad.join(" "), "    Try: reset --help"); return; }
        if (!want.length) {
            this.log({ text: "Usage: reset <what> [-y]     (reset --help for the flag list)", color: COL_TERM_PINK });
            Object.keys(RESET_ACTIONS).forEach(k => this.log("  " + k.padEnd(12) + RESET_ACTIONS[k].info));
            this.log("  all         everything except favourites");
            return;
        }
        let run = () => {
            want.forEach(k => {
                try { RESET_ACTIONS[k].run(); this.log("[OK] reset " + k + "."); }
                catch (e) { ErrLog.note("Terminal.run:26899", e); this.err("[!] reset " + k + ": " + e.message); }
            });
            try { mainApp.center.updateList(); } catch (e) { ErrLog.note("Terminal.run:26901", e); }
            Paint.all();
        };
        let what = want.join(", ");
        if (isAll) {
            if (Shell.depth > 0 || Shell.stdin !== null || !Shell.direct) {
                this.err("[!] reset --all can only be typed by hand (not from scripts, pipes or $(...)). Use the single flags in scripts.");
                return;
            }
            this.askTyped("Reset EVERYTHING (" + what + ") to defaults? Favourites are kept.", "reset", run);
            return;
        }
        this.ask(skip, "Reset " + what + " to defaults?" + (want.indexOf("favourites") >= 0 ? " (this empties your <3 list)" : ""), run);
    }
    cmdTls(parts) {
        let sub = String(parts[1] || "").toLowerCase();
        if (sub === "reset") {
            this.serverRunningAsync("serve", (servePid) => {
                if (servePid) { this.err("[!] tls: stop serve / yemk-api first (serve stop, yemk-api stop)."); return; }
                this.serverRunningAsync("api", (apiPid) => {
                    if (apiPid) { this.err("[!] tls: stop serve / yemk-api first (serve stop, yemk-api stop)."); return; }
                    runCmdCaptureAsync("powershell.exe -NoProfile -ExecutionPolicy Bypass -EncodedCommand " + psEncode(TLS_RESET_PS), () => {
                        try { let fso = art1Fso(); ["fingerprint.txt", "f2k-shrine.cer"].forEach(n => { let p = TlsCert.file(n); if (fso.FileExists(p)) fso.DeleteFile(p, true); }); } catch (e) { ErrLog.note("Terminal.cmdTls:26923", e); }
                        this.log("[OK] TLS certificate and key removed. A new one is made next time you start serve / yemk-api with --tls.");
                    });
                });
            });
            return;
        }
        let fp = TlsCert.fp();
        this.log("[*] TLS certificate: self-signed, in your Windows user certificate store, key not exportable",
            "    SHA-256 : " + (fp || "none yet - start  serve --tls  or  yemk-api serve --tls  once"),
            "    public cert file: " + TlsCert.file("f2k-shrine.cer"),
            "    tls reset  deletes it so a fresh one is issued (needed if your LAN IP changed)");
    }
    cmdMem(parts) {
        let sub = String(parts[1] || "").toLowerCase(), a = String(parts[2] || "").toLowerCase();
        let show = () => {
            this.log("[*] Memory / dispose settings   level: " + MemCfg.level);
            MEM_FLAGS.forEach(k => this.log("    " + k.padEnd(22) + (MemCfg[k] ? "on " : "off") + "  " + MEM_INFO[k]));
            this.log("    " + "idleMinutes".padEnd(22) + (MemCfg.idleMinutes > 0 ? MemCfg.idleMinutes : "off") + "  full purge after N minutes of no mouse/keyboard");
            this.log("Cache: " + formatBytes(AppState.artCacheBytes) + " / " + formatBytes(AppState.artCacheMax) + " (" + AppState.artCache.size + " covers)");
        };
        if (!sub) { show(); this.log("Usage: mem level <off|gentle|normal|aggressive> | mem set <flag> <on|off> | mem idle <minutes|off> | mem now [full] | mem reset"); return; }
        if (sub === "level") {
            if (!hasOwn(MEM_LEVELS, a)) { this.log("Usage: mem level <off|gentle|normal|aggressive>"); return; }
            MemCfg.apply(a); MemCfg.save(); MemCfg.sync(); this.log("[OK] Level " + a + "."); show(); return;
        }
        if (sub === "set") {
            let k = MEM_FLAGS.filter(f => f.toLowerCase() === a)[0], v = String(parts[3] || "").toLowerCase();
            if (!k || (v !== "on" && v !== "off")) { this.log("Usage: mem set <" + MEM_FLAGS.join("|") + "> <on|off>"); return; }
            MemCfg[k] = v === "on"; MemCfg.save(); this.log("[OK] " + k + " " + v + "."); return;
        }
        if (sub === "idle") {
            let n = a === "off" ? 0 : parseInt(a, 10);
            if (isNaN(n) || n < 0 || n > 120) { this.log("Usage: mem idle <1-120|off>"); return; }
            MemCfg.idleMinutes = n; MemCfg.save(); MemCfg.sync(); this.log("[OK] Idle purge " + (n ? "after " + n + " min." : "off.")); return;
        }
        if (sub === "now") {
            if (a === "full") { MemCfg.full(); this.log("[OK] Full purge done (covers reload from the disk cache)."); }
            else { MemCfg.light(); this.log("[OK] Light purge done."); }
            return;
        }
        if (sub === "reset") { MemCfg.apply("normal"); MemCfg.save(); MemCfg.sync(); this.log("[OK] Back to level normal."); return; }
        this.log("Usage: mem [level|set|idle|now|reset]");
    }
    cmdGameMode(parts) {
        let sub = String(parts[1] || "").toLowerCase(), a = String(parts[2] || "").toLowerCase(), G = GameMode;
        let show = () => {
            let state = G.manual ? "ON (you turned it on)" : (G.on ? "ON (a game was detected)" : "off");
            this.log("[*] Game mode: " + state + "    auto-detect: " + (G.auto ? "on" : "off") + (G.ignore ? " (paused until the game closes)" : ""));
            let row = (k, v) => this.log("    " + k.padEnd(20) + v);
            row("frame rate", G.on ? "capped at " + G.fpsCap + " fps (your setting: " + UiFps.fps + ")" : UiFps.fps + " fps");
            row("spectrum", G.on ? "paused, feeder stopped" : "normal");
            row("art blur, scrolling text", G.on ? "off" : "normal");
            row("preload, online lyrics", G.on ? "held back" : "normal");
            row("cover cache", formatBytes(AppState.artCacheBytes) + " / " + formatBytes(G.cacheLimit(AppState.artCacheMax)));
            row("paint cost", Paint.costPart.toFixed(1) + " ms per update, " + Paint.costFull.toFixed(1) + " ms per full repaint (measured)");
            if (Paint.costPart > 8) this.log("[i] Updates are slow on this layout, so the spectrum and animations slow themselves down to match.");
        };
        if (!sub || sub === "status") { show(); if (!sub) this.log("Usage: gamemode [on|off|toggle|auto on|auto off|games]"); return; }
        if (sub === "on" || sub === "off" || sub === "toggle") {
            G.setManual(sub === "toggle" ? !G.on : sub === "on");
            this.log("[OK] Game mode " + (G.on ? "on." : "off.") + (!G.on && G.auto && G.autoHit ? " (auto-detect stays quiet until the game closes)" : ""));
            return;
        }
        if (sub === "auto") {
            if (a !== "on" && a !== "off") { this.log("Usage: gamemode auto <on|off>"); return; }
            G.setAuto(a === "on");
            this.log("[OK] Auto-detect " + a + (a === "on" ? ". Looking for: " + GameMode.games.join(", ") : "."));
            return;
        }
        if (sub === "games") { this.log("[*] Auto-detect looks for: " + GameMode.games.join(", "), "    Add yours in GAME_EXES near the top of the script."); return; }
        this.log("Usage: gamemode [on|off|toggle|auto on|auto off|games]");
    }
    cmdXsh(parts) {
        let gate = String(parts[1] || "").toLowerCase();
        if (HelperCfg.needsSetup() && ["", "help", "-h", "--help"].indexOf(gate) < 0) {
            this.helperSetup();
            return;
        }
        let o = unixArgs(parts.slice(1), ["port", "exe", "timeout"]);
        let sub = (o.rest[0] || "").toLowerCase(), a = o.rest.slice(1), skip = !!(o.flags.y || o.flags.yes);
        let hosts = XshHosts.get();
        let byHand = Shell.depth === 0 && Shell.stdin === null && Shell.direct;

        if (!sub || sub === "help" || o.flags.h || o.flags.help) { this.printHelp("xsh"); return; }

        if (sub === "list" || sub === "ls") {
            let names = Object.keys(hosts);
            if (!names.length) { this.log("[*] No hosts. Add one: xsh add <name> local   |   xsh add <name> ssh user@host [--port=N | --termux]"); return; }
            names.forEach(n => {
                let h = hosts[n];
                this.out(n.padEnd(12) + (h.kind === "local" ? "local  " + h.exe : "ssh    " + h.target + ":" + h.port));
            });
            return;
        }

        if (sub === "rm" || sub === "remove" || sub === "delete") {
            let n = a[0];
            if (!n || !hasOwn(hosts, n)) { this.err("[!] xsh: no host named '" + (n || "") + "'."); return; }
            delete hosts[n];
            XshHosts.save(hosts);
            this.log("[OK] Removed " + n + ".");
            return;
        }

        if (sub === "add") {
            if (!byHand) { this.err("[!] xsh add: can only be typed by hand (not from scripts, pipes or $(...))."); return; }
            let n = a[0], kind = String(a[1] || "").toLowerCase();
            if (!n || !/^[A-Za-z0-9_\-]{1,24}$/.test(n)) { this.err("Usage: xsh add <name> local [--exe=PATH]   |   xsh add <name> ssh user@host [--port=N | --termux]"); return; }
            if (kind === "local") {
                let exe = o.opts.exe ? this.fsResolve(String(o.opts.exe)) : "";
                if (!exe) {
                    let c = [];
                    ["ProgramFiles", "ProgramW6432", "ProgramFiles(x86)"].forEach(v => { let b = winEnv(v); if (b) c.push(b + "\\Git\\bin\\bash.exe"); });
                    let la = winEnv("LOCALAPPDATA");
                    if (la) c.push(la + "\\Programs\\Git\\bin\\bash.exe");
                    let fso = art1Fso();
                    for (let i = 0; i < c.length; i++) { try { if (fso.FileExists(c[i])) { exe = c[i]; break; } } catch (e) { ErrLog.note("Terminal.cmdXsh:27040", e); } }
                }
                let ok = false;
                try { ok = !!exe && /\.exe$/i.test(exe) && pathVarSafe(exe) && art1Fso().FileExists(exe); } catch (e) { ErrLog.note("Terminal.cmdXsh:27043", e); }
                if (!ok) { this.err("[!] xsh: bash.exe not found. Give it: xsh add " + n + " local --exe=\"C:\\Program Files\\Git\\bin\\bash.exe\""); return; }
                hosts[n] = { kind: "local", exe: exe };
                XshHosts.save(hosts);
                this.log("[OK] Added " + n + " (local): " + exe);
                return;
            }
            if (kind === "ssh") {
                let target = String(a[2] || "");
                let port = o.flags.termux ? 8022 : parseInt(o.opts.port || "22", 10);
                if (!/^[A-Za-z0-9_.\-]{1,32}@[A-Za-z0-9.\-]{1,253}$/.test(target) || isNaN(port) || port < 1 || port > 65535) {
                    this.err("Usage: xsh add <name> ssh user@host [--port=N | --termux]"); return;
                }
                hosts[n] = { kind: "ssh", target: target, port: port };
                XshHosts.save(hosts);
                this.log("[OK] Added " + n + " (ssh): " + target + ":" + port);
                this.log("     attach works with password. run / put / get need an ssh key: xsh keyhelp");
                return;
            }
            this.err("Usage: xsh add <name> local   |   xsh add <name> ssh user@host [--port=N | --termux]");
            return;
        }

		if (sub === "keyhelp") {
            this.log("[*] One-time SSH key setup (needed for xsh run / put / get):",
                "",
                "  1. On your phone (e.g. Termux):",
                "       pkg install openssh",
                "       passwd            (set a temp pwd)",
                "       sshd              (port 8022 SSH)",
                "       whoami            (note your username, e.g. u0_a123)",
                "       ifconfig          (note your Wi-Fi IP, e.g. 192.168.1.50)",
                "",
                "  2. PC (cmd/ps):",
                "       ssh-keygen -t ed25519    (press Enter at every prompt)",
                "",
                "  3. Copy your PC's key to the phone (enter the password from step 1):",
                "     In Command Prompt (cmd):",
                "       type %USERPROFILE%\\.ssh\\id_ed25519.pub | ssh -p 8022 USER@IP \"mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys\"",
                "     In PowerShell:",
                "       Get-Content $env:USERPROFILE\\.ssh\\id_ed25519.pub | ssh -p 8022 USER@IP \"mkdir -p ~/.ssh && cat >> ~/.ssh/authorized_keys\"",
                "",
                "  4. Test:",
                "       ssh -p 8022 USER@IP echo ok",
                "",
                "  5. Back to Project Guuji's terminal:",
                "       xsh add phone ssh USER@IP --termux");
            return;
        }

        if (sub === "bridge") {
            let act = (a[0] || "").toLowerCase(), exe = Bridge.exe();
            if (act === "pin") {
                if (!byHand) { this.err("[!] xsh bridge pin: can only be typed by hand."); return; }
                const sess = TermSessions.active;
                Bridge.hash((h) => {
                    if (!h) this.errTo(sess, "[!] xsh: cannot hash " + exe + " (missing?).");
                    else { window.SetProperty("Xsh.BridgePin", h); this.logTo(sess, "[OK] Pinned SHA-256: " + h); }
                    Paint.all();
                });
                return;
            }
            if (act === "unpin") {
                if (!byHand) { this.err("[!] xsh bridge unpin: can only be typed by hand."); return; }
                window.SetProperty("Xsh.BridgePin", "");
                this.log("[OK] Pin removed. attach will refuse until you pin again.");
                return;
            }
            let have = false;
            try { have = art1Fso().FileExists(exe); } catch (e) { ErrLog.note("Terminal.cmdXsh:27112", e); }
            let pin = String(window.GetProperty("Xsh.BridgePin", ""));
            let tot = TermSessions.list.filter(s => s.bridge && s.bridge.active).length;
            this.log("[*] bridge exe : " + exe, "    present    : " + (have ? "yes" : "NO"),
                     "    pinned     : " + (pin ? pin : "no (xsh bridge pin)"),
                     "    session    : " + (Bridge.active ? "attached to " + Bridge.name : "none") + "   (" + tot + " active across all sessions)");
            return;
        }

        if (sub === "attachmode") {
            let v = String(a[0] || "").toLowerCase();
            if (v === "inline" || v === "tab") { XshAttachCfg.setInline(v === "inline"); Paint.all(); }
            else if (v) { this.err("Usage: xsh attachmode [inline|tab]"); return; }
            this.log("xsh attach opens: " + (XshAttachCfg.inline ? "inline in the current tab" : "a new tab") + "   (change: xsh attachmode inline|tab)");
            return;
        }
        if (sub === "attach" || sub === "connect") {
            if (!byHand) { this.err("[!] xsh attach: can only be typed by hand."); return; }
            let n = a[0];
            if (!n || !hasOwn(hosts, n)) { this.err("Usage: xsh attach <name>   (see: xsh list)"); return; }
            let inl = (o.flags.inline || o.flags.i) ? true : ((o.flags.tab || o.flags.t) ? false : XshAttachCfg.inline); 
            if (typeof setTimeout === "function") setTimeout(() => this.attachHostToSession(n, !inl), 0); else this.attachHostToSession(n, !inl);
            return;
        }

        if (sub === "put" || sub === "get") {
            if (!byHand) { this.err("[!] xsh " + sub + ": can only be typed by hand."); return; }
            let n = a[0], first = a[1], second = a[2];
            if (!n || !first || !second) { this.err("Usage: xsh put <name> <local> <remote> [-r]   |   xsh get <name> <remote> <local> [-r]"); return; }
            if (!hasOwn(hosts, n) || hosts[n].kind !== "ssh") { this.err("[!] xsh " + sub + ": needs an ssh host. See: xsh list"); return; }
            let loc = sub === "put" ? first : second, rem = sub === "put" ? second : first;
            if (!/^[A-Za-z0-9_.\/~\-]{1,200}$/.test(rem)) { this.err("[!] xsh: remote path may only use letters, digits, and . _ - / ~ (no spaces)."); return; }
            let lp = this.fsResolve(loc);
            if (!this.fsAllow(lp, sub === "put" ? "r" : "w", "xsh " + sub)) return;
            if (!cmdSafe(lp) || !pathVarSafe(lp)) { this.err("[!] xsh: unsafe characters in the local path."); return; }
            try {
                if (sub === "put" && !art1Fso().FileExists(lp) && !art1Fso().FolderExists(lp)) { this.err("[!] xsh: not found: " + lp); return; }
            } catch (e) { ErrLog.note("Terminal.cmdXsh:27141", e); this.err("[!] xsh: " + e.message); return; }
            let h = hosts[n], rec = (o.flags.r || o.flags.R) ? "-r " : "";
            let remote = h.target + ":" + rem, localQ = '"' + lp + '"';
            let line = "scp -o BatchMode=yes -o ConnectTimeout=8 " + rec + "-P " + h.port + " " + (sub === "put" ? localQ + " " + remote : remote + " " + localQ);
            this.ask(skip, (sub === "put" ? "Send " + lp + " to " + remote : "Fetch " + remote + " into " + lp) + " ?", () => {
                const sess = TermSessions.active;
                this.logTo(sess, "[*] copying ...");
                runCmdCaptureAsync(line, (t) => {
                    let msg = stripAnsi(t || "").trim();
                    if (!msg) this.logTo(sess, "[OK] done (no error output).");
                    else msg.split(/\r?\n/).slice(0, 12).forEach(l => this.outTo(sess, l.slice(0, 300)));
                    if (/Permission denied|Connection refused|timed out|No route/i.test(msg)) this.logTo(sess, "[~] scp failed. Key set up? sshd running? Try: xsh keyhelp");
                    if (sess === TermSessions.active) this._userScrolled = false; else sess.userScrolled = false;
                    Paint.all();
                }, 120000);
            });
            return;
        }

        if (sub === "run" || sub === "exec") {
            if (!byHand) { this.err("[!] xsh run: runs in the background, so it can't be piped, redirected or used in scripts."); return; }
            let n = a[0], cmd = a.slice(1).join(" ").trim();
            if (!n || !cmd) { this.err("Usage: xsh run <name> <command...> [--timeout=S] [-y]"); return; }
            if (!hasOwn(hosts, n)) { this.err("[!] xsh: no host named '" + n + "'. See: xsh list"); return; }
            if (cmd.length > 4000 || /\x00/.test(cmd)) { this.err("[!] xsh: command is too long or has bad characters."); return; }
            let h = hosts[n], secs = Math.round(ART1_clampNum(o.opts.timeout, 1, 300, 60));
            let shown = cmd.length > 70 ? cmd.slice(0, 67) + "..." : cmd;
            this.ask(skip, "Run on " + n + (h.kind === "ssh" ? " (" + h.target + ")" : " (local bash)") + ":  " + shown + " ?", () => {
                const sess = TermSessions.active;
                let fso, dir;
                try { fso = art1Fso(); dir = stripSlash(F2kEnv.get("TMPDIR")); fsoMkdirP(fso, dir); } catch (e) { ErrLog.note("Terminal.cmdXsh:27171", e); this.errTo(sess, "[!] xsh: " + e.message); return; }
                let file = dir + "\\xsh-" + Date.now() + ".sh";
                if (!pathVarSafe(file)) { this.errTo(sess, "[!] xsh: unsafe temp path."); return; }
                try { writeTextFile(file, cmd.replace(/\r\n?/g, "\n") + "\n", true); } catch (e) { ErrLog.note("Terminal.cmdXsh:27174", e); this.errTo(sess, "[!] xsh: " + e.message); return; }
                let line;
                if (h.kind === "local") line = '"' + h.exe + '" --login "' + file + '"';
                else line = 'ssh -o BatchMode=yes -o ConnectTimeout=8 -o ServerAliveInterval=5 -o ServerAliveCountMax=3 -o StrictHostKeyChecking=accept-new -p ' + h.port + ' ' + h.target + ' "bash -s" < "' + file + '"';
                this.logTo(sess, "[*] running on " + n + " ...");
                runCmdCaptureAsync(line, (t) => {
                    try { fso.DeleteFile(file, true); } catch (e) { ErrLog.note("Terminal.cmdXsh:27180", e); }
                    let lines = stripAnsi(t || "").replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, "").split(/\r?\n/);
                    while (lines.length && lines[lines.length - 1] === "") lines.pop();
                    if (!lines.length) this.logTo(sess, "[*] xsh: no output (command may have failed, or timed out).");
                    lines.slice(0, 300).forEach(l => this.outTo(sess, l.slice(0, 400)));
                    if (lines.length > 300) this.logTo(sess, "... " + (lines.length - 300) + " more lines cut");
                    if (/Permission denied|Connection refused|timed out|No route/i.test(t || "")) this.logTo(sess, "[~] ssh failed. Key set up? sshd running? Try: xsh keyhelp");
                    if (sess === TermSessions.active) this._userScrolled = false; else sess.userScrolled = false;
                    Paint.all();
                }, secs * 1000);
            });
            return;
        }

        this.err("Usage: xsh <list|add|rm|attach|attachmode|run|put|get|bridge|keyhelp> ...   (help xsh)");
    }
    cmdAA(parts) {
        let a = String(parts[1] || "").toLowerCase();
        if (a === "on" || a === "off") { UI.aa = a === "on"; try { window.SetProperty("Ui.AA", UI.aa); } catch (e) { ErrLog.note("Terminal.cmdAA:27198", e); } Paint.all(); }
        else if (a) { this.err("Usage: aa [on|off]"); return; }
        this.log("Antialiased rounded shapes: " + (UI.sm() === 4 ? "on" : "off") + (UI.aa === null ? " (default)" : "") + (R.isD2D ? " (Direct2D is always smooth)" : ""));
    }
    cmdGuuji(parts) {
        let o = unixArgs(parts.slice(1)), sub = String(o.rest[0] || "status").toLowerCase(), a = o.rest.slice(1);
        let byHand = (Shell.depth === 0 && Shell.stdin === null && !!Shell.direct) || !!this._chainByHand;
        let done = () => { this._userScrolled = false; Paint.all(); };
        if (sub === "help" || o.flags.h || o.flags.help) { this.printHelp("guuji"); return; }

        if (sub === "status") {
            this.log("[*] guuji " + GUUJI_VERSION + "   repo: " + Guuji.manifest(),
                     "    install file: " + (Guuji.get().target || "not set (guuji target <file>)"));
            let st = Guuji.readStaged();
            if (st) this.log("    staged update: " + st.release + " (run guuji apply)");
            return;
        }

        if (sub === "source") {
            let u = a[0];
            if (!u) { this.log("[*] guuji manifest: " + Guuji.manifest(), "    Set yours: guuji source https://link.com/guuji.json"); return; }
            if (!byHand) { this.err("[!] guuji source: can only be typed by hand."); return; }
            if (u === "reset") { Guuji.get().manifest = ""; Guuji.save(); this.log("[OK] Manifest back to the main repo."); return; }
            if (!Pkg.urlOk(u)) { this.err("[!] guuji: https only, no spaces, no user@ in the address."); return; }
            Guuji.get().manifest = u; Guuji.save();
            this.log("[OK] Manifest: " + u);
            return;
        }

        if (sub === "target") {
            let t = a.join(" ");
            if (!t) { this.log("[*] install file: " + (Guuji.get().target || "not set"), "    Set it: guuji target C:\\path\\to\\one-paste.js"); return; }
            if (!byHand) { this.err("[!] guuji target: can only be typed by hand."); return; }
            if (!/\.js$/i.test(t) || t.length > 260 || !pathVarSafe(t)) { this.err("[!] guuji target: needs the full path to a .js file."); return; }
            if (!art1Fso().FileExists(t)) { this.err("[!] guuji target: file not found."); return; }
            Guuji.get().target = t; Guuji.save();
            this.log("[OK] Install file: " + t);
            return;
        }

        if (sub === "check" || sub === "update") {
            if (!byHand) { this.err("[!] guuji " + sub + ": reads from the internet in the background, so it can't be piped, redirected or used in scripts."); return; }
            this.log("[*] checking " + Pkg.hostOf(Guuji.manifest()) + " ...");
            Guuji.fetchManifest((err, m) => {
                if (err) { this.err("[!] guuji: " + err); done(); return; }
                if (Pkg.verCmp(m.release, GUUJI_VERSION) <= 0) { this.log("[OK] Up to date (" + GUUJI_VERSION + ")."); done(); return; }
                this.log("[*] Update available: " + GUUJI_VERSION + " -> " + m.release);
                if (m.notes) this.log("    " + m.notes);
                if (sub === "check") { this.log("    Run guuji update to download it."); done(); return; }
                this.log("[*] downloading " + m.files.length + " file(s) ...");
                Guuji.stage(m, (err2) => {
                    if (err2) this.err("[!] guuji: " + err2);
                    else this.log("[OK] Staged " + m.release + " in " + Guuji.stageDir(), "     Run guuji apply to install it.");
                    done();
                });
            });
            return;
        }

        if (sub === "apply") {
            if (!byHand) { this.err("[!] guuji apply: can only be typed by hand."); return; }
            let st = Guuji.readStaged();
            if (!st) { this.err("[!] Nothing staged. Run guuji update first."); return; }
            if (!Guuji.get().target) { this.err("[!] Set the install file first: guuji target <path to one-paste.js>"); return; }
            this.askTyped("Replace " + Guuji.get().target + " with " + st.release + "? A .bak copy is kept.", "update", () => {
                let r = Guuji.apply(st);
                if (r.err) this.err("[!] guuji: " + r.err);
                else this.log("[OK] Installed " + st.release + ". Reload the panel or restart foobar2000 to run it.");
                done();
            });
            return;
        }

        this.err("[!] guuji: unknown subcommand '" + sub + "'.", "    Usage: guuji [status|check|update|apply|source|target|help]");
    }
    cmdPkg(parts) {
        let o = unixArgs(parts.slice(1)), sub = String(o.rest[0] || "").toLowerCase(), a = o.rest.slice(1);
        let byHand = (Shell.depth === 0 && Shell.stdin === null && !!Shell.direct) || !!this._chainByHand;
        let done = () => { this._userScrolled = false; Paint.all(); };
        if (!sub || sub === "help" || o.flags.h || o.flags.help) { this.printHelp("yemk-pkg"); return; }
        let skip = !!(o.flags.y || o.flags.yes);

        if (sub === "source") {
            let u = a[0];
            if (!u) {
                this.log("[*] package source: " + Pkg.source(),
                        "    Set yours: yemk-pkg source https://link.com/");
                return;
            }
            if (!byHand) { this.err("[!] yemk-pkg source: can only be typed by hand."); return; }
            if (u === "reset") { Pkg.get().source = ""; Pkg.index = null; Pkg.save(); this.log("[OK] Source back to the default."); return; }
            if (!Pkg.urlOk(u)) { this.err("[!] yemk-pkg: https only, no spaces, no user@ in the address."); return; }
            Pkg.get().source = u; Pkg.index = null; Pkg.save();
            this.log("[OK] Package source: " + u, "     Packages may only be downloaded from " + Pkg.hostOf(u) + " or github.com.");
            return;
        }

        if (sub === "expert") {
            let v = String(a[0] || "").toLowerCase();
            if (v !== "on" && v !== "off") {
                this.log("expert mode: " + (Pkg.get().expert ? "ON" : "off"), "Usage: yemk-pkg expert <on|off>   (for people who know what they are doing)");
                return;
            }
            if (!byHand) { this.err("[!] yemk-pkg expert: can only be typed by hand."); return; }
            if (v === "off") { Pkg.get().expert = false; Pkg.save(); this.log("[OK] Expert mode off."); return; }
            this.log("[!] EXPERT MODE: later, -y will skip the typed confirm for exe / ps1 packages too.",
                     "    You must still type the command yourself (never from scripts). Hash pin checks stay on.",
                     "    You are the only one checking the source now. Scan with https://www.virustotal.com first.");
            this.askTyped("Turn on expert mode?", "iknow", () => { Pkg.get().expert = true; Pkg.save(); this.log("[OK] Expert mode ON."); });
            return;
        }

        if (sub === "list" || sub === "list-all" || sub === "search" || sub === "info" || sub === "show") {
            if (!byHand) { this.err("[!] yemk-pkg " + sub + ": reads from the internet in the background, so it can't be piped, redirected or used in scripts."); return; }
            if ((sub === "info" || sub === "show") && !a[0]) { this.err("Usage: yemk-pkg " + sub + " <name>"); return; }
            if (sub === "search" && !a[0]) { this.err("Usage: yemk-pkg search <word>"); return; }
            this.log("[*] reading the package index from " + Pkg.hostOf(Pkg.source()) + " ...");
            Pkg.fetchIndex((err, list) => {
                if (err) { this.err("[!] yemk-pkg: " + err); done(); return; }
                if (sub === "info" || sub === "show") { this.pkgShow(a[0], done); return; }
                let w = String(a[0] || "").toLowerCase();
                let rows = list.filter(p => !w || (p.name + " " + p.description).toLowerCase().indexOf(w) >= 0);
                if (!rows.length) { this.log("[*] No packages" + (w ? " match '" + w + "'." : " in the index.")); done(); return; }
                rows.forEach(p => {
                    let rec = Pkg.record(p.name), st = rec ? (rec.version ? "installed " + rec.version : "installed (unknown)") : "";
                    this.log((PKG_SUSSY.indexOf(p.type) >= 0 ? "[!] " : "    ") + p.name.padEnd(18) + p.version.padEnd(9) + p.type.padEnd(8) + st.padEnd(20) + p.description);
                });
                this.log("", rows.length + " package(s).  [!] = has a program or script, check it first.   Details: yemk-pkg show <name>");
                done();
            }, (m) => this.log(m));
            return;
        }

        if (sub === "list-installed") {
            let names = Pkg.installedNames();
            if (!names.length) { this.log("[*] Nothing installed yet. Browse with: yemk-pkg list"); return; }
            names.forEach(n => { let rec = Pkg.record(n) || {}; this.log("    " + n.padEnd(18) + String(rec.version || "unknown").padEnd(12) + (rec.type || "")); });
            this.log("", names.length + " installed package(s).");
            return;
        }

        if (sub === "files") {
            let n = String(a[0] || "");
            if (!n) { this.err("Usage: yemk-pkg files <name>"); return; }
            let rec = Pkg.record(n);
            if (rec === null) { this.err("[!] yemk-pkg: '" + n + "' is not installed."); return; }
            if (!rec.files) { this.log("[*] No file list for " + n + " (installed before version tracking). Reinstall it to record one."); return; }
            rec.files.forEach(f => this.log("    " + pkgShowPath(Pkg.dir() + "\\" + n + "\\" + f)));
            this.log("", rec.files.length + " file(s).");
            return;
        }

        if (sub === "install" || sub === "reinstall" || sub === "upgrade" || sub === "uninstall" || sub === "remove" || sub === "autoclean" || sub === "update") {
            if (!byHand) { this.err("[!] yemk-pkg " + sub + ": can only be typed by hand."); return; }
            if (sub === "update") { this.pkgRefresh(); return; }
            if (sub === "upgrade") { this.pkgUpgrade(a, skip); return; }
            if (sub === "autoclean") { this.pkgAutoclean(skip); return; }
            if (!a.length) { this.err("Usage: yemk-pkg " + sub + " <name> [name ...] [-y]"); return; }
            if (sub === "install") this.pkgInstall(a, false, skip);
            else if (sub === "reinstall") this.pkgInstall(a, true, skip);
            else this.pkgUninstall(a, skip);
            return;
        }
        this.err("Usage: yemk-pkg <source|list|list-all|list-installed|search|show|files|expert|install|reinstall|upgrade|uninstall|remove|autoclean|update> ...   (help yemk-pkg)");
    }
    pkgChainTry(cmd) {
        if (!/&&|\|\|/.test(cmd)) return false;
        let segs = null;
        try { segs = Shell.split(cmd, ["&&", "||"]); } catch (e) { ErrLog.note("Terminal.pkgChainTry", e); return false; }
        if (!segs || segs.length < 2) return false;
        if (!segs.every(s => /^yemk-pkg(\s|$)/i.test(String(s.t).trim()) && !/[|<>]/.test(s.t))) return false;
        this.pkgChainStep(segs, 0, 0);
        return true;
    }
    pkgChainStep(segs, i, rc) {
        if (i >= segs.length) return;
        let seg = segs[i];
        if (i > 0 && seg.op === "&&" && rc !== 0) return this.pkgChainStep(segs, i + 1, rc);
        if (i > 0 && seg.op === "||" && rc === 0) return this.pkgChainStep(segs, i + 1, rc);
        let errs = 0, origErr = this.err, self = this;
        this.err = function () { errs++; return origErr.apply(self, arguments); };
        this._chainByHand = true;
        try { this.cmdPkg(tokenizeCommand(String(seg.t).trim())); }
        catch (e) { ErrLog.note("Terminal.pkgChainStep", e); this.err("[!] yemk-pkg: " + e.message); errs++; }
        finally { this._chainByHand = false; }
        this.pkgWaitIdle(() => {
            this.err = origErr;
            this.pkgChainStep(segs, i + 1, errs ? 1 : 0);
        });
    }
    pkgWaitIdle(cb) {
        let t0 = Date.now();
        let tick = () => {
            if ((Pkg.jobs === 0 && !this.pending) || Date.now() - t0 > 600000) { cb(); return; }
            setTimeout(tick, 150);
        };
        if (typeof setTimeout === "function") setTimeout(tick, 0); else cb();
    }
    pkgShow(name, done) {
        let p = Pkg.find(name);
        if (!p) { this.err("[!] yemk-pkg: no package named '" + name + "'."); done(); return; }
        this.log({ text: p.name + "  " + p.version + "   [" + p.type + "]", color: COL_TERM_GOLD }, "  " + (p.description || "(no description)"));
        if (p.source) this.log("  source   : " + p.source);
        this.log("  depends  : " + (p.depends && p.depends.length ? p.depends.join(", ") : "none"));
        let rec = Pkg.record(p.name);
        this.log("  status   : " + (rec ? "installed " + (rec.version || "(version unknown)") + " at " + pkgShowPath(Pkg.dir() + "\\" + p.name) : "not installed"));
        p.files.forEach(f => this.log("  file     : " + f.path + "   sha256 " + f.sha256 + (f.mirrors && f.mirrors.length ? "   (" + (f.mirrors.length + 1) + " links)" : "")));
        if (PKG_SUSSY.indexOf(p.type) >= 0) this.log("", "[!] Program / script package: read the source and scan it before installing.");
        done();
    }
    pkgRefresh() {
        let done = () => { this._userScrolled = false; Paint.all(); };
        this.log("[*] reading the package index ...");
        Pkg.fetchIndex((err, list) => {
            if (err) { this.err("[!] yemk-pkg: " + err); done(); return; }
            this.log("Reading package lists... Done");
            this.log("[OK] " + list.length + " package(s) in the index.");
            done();
        }, (m) => this.log(m));
    }
    pkgInstall(names, force, skip) {
        let done = () => { this._userScrolled = false; Paint.all(); };
        this.log("[*] reading the package index ...");
        Pkg.fetchIndex((err) => {
            if (err) { this.err("[!] yemk-pkg: " + err); done(); return; }
            this.log("Reading package lists... Done");
            this.pkgRun(names, force, skip, done);
        }, (m) => this.log(m));
    }
    pkgUpgrade(names, skip) {
        let done = () => { this._userScrolled = false; Paint.all(); };
        this.log("[*] reading the package index ...");
        Pkg.fetchIndex((err) => {
            if (err) { this.err("[!] yemk-pkg: " + err); done(); return; }
            this.log("Reading package lists... Done");
            let want = names.length ? names : Pkg.installedNames(), outdated = [], notIn = [];
            want.forEach(n => {
                let p = Pkg.find(n), rec = Pkg.record(n);
                if (!p) { notIn.push(n); return; }
                if (rec === null) { this.log("[*] " + n + " is not installed. Use: yemk-pkg install " + n); return; }
                if (rec.version && Pkg.verCmp(rec.version, p.version) >= 0) return;
                outdated.push(p.name);
            });
            if (notIn.length) this.log("[*] Not in the index, left alone: " + notIn.join(", ") + ".  Remove one with: yemk-pkg uninstall <name>");
            if (!outdated.length) { this.log("[OK] Everything in the index is up to date."); done(); return; }
            this.pkgRun(outdated, false, skip, done);
        }, (m) => this.log(m));
    }
    pkgPlan(names, force) {
        let plan = [], tops = {}, skipped = [], finished = {}, busy = {}, err = "";
        let visit = (name, top) => {
            if (err) return;
            let key = String(name).toLowerCase();
            if (finished[key]) return;
            if (busy[key]) { err = "dependency loop at '" + name + "'."; return; }
            let p = Pkg.find(name);
            if (!p) { err = "no package named '" + name + "'."; return; }
            busy[key] = true;
            (p.depends || []).forEach(d => visit(d, false));
            busy[key] = false; finished[key] = true;
            let rec = Pkg.record(p.name), outdated = !rec || rec.version !== p.version;
            if (top) tops[p.name] = 1;
            if (top ? (force || outdated) : outdated) plan.push(p);
            else if (top) skipped.push(p);
        };
        names.forEach(n => visit(n, true));
        return { err: err, plan: plan, skipped: skipped, tops: tops };
    }
    pkgRun(names, force, skip, done) {
        let r = this.pkgPlan(names, force);
        if (r.err) { this.err("[!] yemk-pkg: " + r.err); done(); return; }
        r.skipped.forEach(p => this.log("[OK] " + p.name + " " + p.version + " is already the newest version."));
        if (!r.plan.length) { done(); return; }
        let bad = r.plan.filter(p => p.type === "script");
        if (bad.length) { this.err("[!] yemk-pkg: 'script' packages are not installable yet: " + bad.map(p => p.name).join(", ")); done(); return; }
        this.log("", "Packages to install (" + r.plan.length + "):");
        r.plan.forEach(p => {
            let rec = Pkg.record(p.name), was = rec ? "  (was " + (rec.version || "unknown") + ")" : "";
            this.log("    " + p.name.padEnd(18) + String(p.version).padEnd(9) + p.type.padEnd(8) + (r.tops[p.name] ? "" : "dependency") + was);
        });
        let risky = r.plan.filter(p => PKG_SUSSY.indexOf(p.type) >= 0);
        if (risky.length) {
            let lines = ["", "[!] This plan has " + risky.length + " program / script package(s). Before installing:",
                "    1. Read the source link for each package below.",
                "    2. Scan each file on https://www.virustotal.com  (upload it, or look up its hash).",
                "    3. 'not found' on VirusTotal does NOT mean safe. Upload it.",
                "    The index hashes only prove each file matches the index. They do not prove the files are safe."];
            risky.forEach(p => { lines.push("    " + p.name + ": " + p.source); p.files.forEach(f => lines.push("       https://www.virustotal.com/gui/file/" + f.sha256)); });
            this.log.apply(this, lines);
        }
        if (!AppState.terminalOpen) return;
        this.ask(skip, "Do you want to continue?", () => {
            let i = 0;
            let nextPkg = () => {
                if (i >= r.plan.length) { done(); return; }
                let p = r.plan[i++];
                this.pkgInstallOne(p, nextPkg, done);
            };
            nextPkg();
        });
    }
    pkgPickMirror(f, cb) {
        let cands = [f.url].concat(f.mirrors || []).filter((u, i, a) => a.indexOf(u) === i);
        if (cands.length < 2) { cb(f.url); return; }
        this.log("[*] Checking mirrors for " + f.path + " ...");
        Pkg.probe(cands, (res) => {
            if (!res) { cb(f.url); return; }
            res.forEach(r => this.log("    " + Pkg.hostOf(r.url) + ": " + (r.ok ? "ok (" + r.ms + " ms)" : "unreachable")));
            let good = res.filter(r => r.ok).sort((a, b) => a.ms - b.ms);
            cb(good.length ? good[0].url : f.url);
        });
    }
    pkgInstallOne(p, onOk, onFail) {
        let rec = Pkg.record(p.name), fresh = rec === null, old = rec && rec.version ? rec.version : null;
        let i = 0, n = p.files.length, saved = [];
        let next = () => {
            if (i >= n) {
                if (fresh) this.log("Selecting previously unselected package " + p.name + ".");
                this.log("Preparing to unpack .../" + p.name + "_" + p.version + " ...");
                this.log(old && old !== p.version ? "Unpacking " + p.name + " (" + p.version + ") over (" + old + ") ..." : "Unpacking " + p.name + " (" + p.version + ") ...");
                this.log("Setting up " + p.name + " (" + p.version + ") ...");
                try { Pkg.writeRecord(p); } catch (e) { ErrLog.note("Terminal.pkgInstallOne:record", e); this.err("[!] could not save the version record for " + p.name); }
                this.log("[OK] Installed " + p.name + " " + p.version + ".");
                if (p.type === "theme") this.log("     Apply a theme file with:  profile import \"" + pkgShowPath(saved[0]) + "\"");
                onOk();
                return;
            }
            let f = p.files[i], k = ++i, shown = -1, cols = this.wrapMax();
            this.pkgPickMirror(f, (url) => {
                this.log("[*] Get:" + k + "/" + n + " " + url);
                this.log(pkgBar(0, cols));
                let bar = AppState.terminalLogs[AppState.terminalLogs.length - 1];
                let setBar = pct => { let e = pkgBar(pct, cols); bar.text = e.text; bar.runs = e.runs; this.touch(); };
                let dropBar = () => { let L = AppState.terminalLogs, at = L.indexOf(bar); if (at >= 0) L.splice(at, 1); this.touch(); };
                Pkg.jobs++;
                Pkg.getFile(p.name, Object.assign({}, f, { url: url }), (e2, outPath) => { Pkg.jobs--;
                    if (e2) { let busy = /being used by another process|Access to the path|denied/i.test(String(e2)); this.err("[!] " + f.path + ": " + pkgShowPath(e2) + (busy ? "  (in use: is the program still running? stop it, then try again)" : "")); onFail(); return; }
                    setBar(100); if (typeof setTimeout === "function") setTimeout(dropBar, 700); else dropBar();
                    saved.push(outPath);
                    this.log("[OK] " + pkgShowPath(outPath) + "  (sha256 verified)");
                    next();
                }, (got, total) => {
                    let pct = total > 0 ? Math.min(100, Math.floor(got * 100 / total)) : null;
                    if (pct !== shown) { shown = pct; setBar(pct); }
                });
            });
        };
        next();
    }
    pkgUninstall(names, skip) {
        let done = () => { this._userScrolled = false; Paint.all(); };
        let fso = art1Fso(), targets = [];
        names.forEach(n => {
            let name = String(n);
            if (!/^[A-Za-z0-9_\-]{1,32}$/.test(name)) { this.err("[!] yemk-pkg: bad name '" + name + "'"); return; }
            if (Pkg.record(name) === null) { this.log("[*] '" + name + "' is not installed."); return; }
            targets.push(name);
        });
        if (!targets.length) { done(); return; }
        this.ask(skip, "Delete " + targets.map(n => pkgShowPath(Pkg.dir() + "\\" + n)).join(", ") + " ?", () => {
            targets.forEach(n => {
                try { fso.DeleteFolder(Pkg.dir() + "\\" + n, true); this.log("[OK] Removed " + n + "."); }
                catch (e) { ErrLog.note("Terminal.pkgUninstall", e); this.err("[!] " + n + ": " + pkgShowPath(e.message)); }
            });
            done();
        });
    }
    pkgAutoclean(skip) {
        let done = () => { this._userScrolled = false; Paint.all(); };
        this.log("[*] reading the package index ...");
        Pkg.fetchIndex((err, list) => {
            if (err) { this.err("[!] yemk-pkg: " + err); done(); return; }
            let fso = art1Fso(), removed = 0;
            list.forEach(p => {
                if (!Pkg.exists(p.name)) return;
                p.files.forEach(f => {
                    let part = Pkg.dir() + "\\" + p.name + "\\" + f.path + ".part";
                    try { if (fso.FileExists(part)) { fso.DeleteFile(part, true); removed++; } } catch (e) { ErrLog.note("Terminal.pkgAutoclean:part", e); }
                });
            });
            this.log("[OK] Removed " + removed + " leftover partial download(s).");
            let orphans = Pkg.installedNames().filter(n => Pkg.find(n) === null && Pkg.record(n) && Pkg.record(n).files);
            if (!orphans.length) { this.log("[OK] No installed packages are missing from the index."); done(); return; }
            this.ask(skip, "Delete " + orphans.map(n => pkgShowPath(Pkg.dir() + "\\" + n)).join(", ") + " (no longer in the index) ?", () => {
                orphans.forEach(n => { try { fso.DeleteFolder(Pkg.dir() + "\\" + n, true); this.log("[OK] Removed " + n + "."); } catch (e) { ErrLog.note("Terminal.pkgAutoclean:dir", e); this.err("[!] " + n + ": " + pkgShowPath(e.message)); } });
                done();
            });
        }, (m) => this.log(m));
    }
    cmdAlias(parts) {
        let inScript = Shell.depth > 0 || Shell.inSub > 0;
        let M = inScript ? (Shell.sessionAliases || (Shell.sessionAliases = Object.assign({}, AliasCfg.map))) : AliasCfg.map;
        let byHand = !inScript && Shell.stdin === null && !!Shell.direct;
        if (String(parts[0]).toLowerCase() === "unalias") {
            let args = parts.slice(1), bad = false;
            if (!args.length) { this.err("Usage: unalias [-a] name [name ...]"); Shell.rc = 2; return; }
            if (args[0] === "-a") {
                if (inScript) { Shell.sessionAliases = {}; }
                else if (byHand) { AliasCfg.map = {}; AliasCfg.save(); this.log("[OK] All aliases removed."); }
                else { this.err("[!] unalias: can only be typed by hand."); Shell.rc = 1; }
                return;
            }
            if (!inScript && !byHand) { this.err("[!] unalias: can only be typed by hand."); Shell.rc = 1; return; }
            args.forEach(n => {
                if (!hasOwn(M, n)) { this.err("unalias: " + n + ": not found"); bad = true; return; }
                delete M[n];
                if (!inScript) this.log("[OK] Removed alias " + n + ".");
            });
            if (!inScript) AliasCfg.save();
            if (bad) Shell.rc = 1;
            return;
        }
        let args = parts.slice(1);
        if (args[0] === "-p") args.shift();
        if (!args.length) {
            let names = Object.keys(M).sort();
            if (!names.length && byHand) { this.log("[*] No aliases yet. Make one:  alias ll=\"ls -l\""); return; }
            names.forEach(n => this.out("alias " + n + "='" + M[n].replace(/'/g, "'\\''") + "'"));
            return;
        }
        let bad = false;
        args.forEach(arg => {
            let i = arg.indexOf("=");
            if (i < 0) {
                if (hasOwn(M, arg)) this.out("alias " + arg + "='" + M[arg].replace(/'/g, "'\\''") + "'");
                else { this.err("alias: " + arg + ": not found"); bad = true; }
                return;
            }
            if (!inScript && !byHand) { this.err("[!] alias: can only be typed by hand."); bad = true; return; }
            let name = arg.slice(0, i).trim(), val = arg.slice(i + 1);
            if (!/^[A-Za-z0-9_.\-]{1,24}$/.test(name)) { this.err("[!] alias: name must be 1-24 letters, digits, . _ -"); bad = true; return; }
            if (name === "alias" || name === "unalias") { this.err("[!] alias: you cannot change alias or unalias."); bad = true; return; }
            M[name] = val;
            if (!inScript) { AliasCfg.save(); this.log("[OK] alias " + name + "='" + val + "'"); }
        });
        if (bad) Shell.rc = 1;
    }
	spellMatch(target, list) {
        let tl = target.toLowerCase(), hits = [];
        const dist1 = (a, b) => {
            if (Math.abs(a.length - b.length) > 1) return false;
            if (a.length === b.length) {
                let diff = [];
                for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
                return diff.length === 1 || (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]);
            }
            let s = a.length < b.length ? a : b, l = a.length < b.length ? b : a, i = 0, j = 0, sk = 0;
            while (i < s.length && j < l.length) {
                if (s[i] !== l[j]) { if (++sk > 1) return false; j++; }
                else { i++; j++; }
            }
            return true;
        };
        list.forEach(x => { if (dist1(tl, x.toLowerCase())) hits.push(x); });
        return hits;
    }
    spellMatch(target, list) {
        let tl = target.toLowerCase(), hits = [];
        const dist1 = (a, b) => {
            if (Math.abs(a.length - b.length) > 1) return false;
            if (a.length === b.length) {
                let diff = [];
                for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) diff.push(i);
                return diff.length === 1 || (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]);
            }
            let s = a.length < b.length ? a : b, l = a.length < b.length ? b : a, i = 0, j = 0, sk = 0;
            while (i < s.length && j < l.length) {
                if (s[i] !== l[j]) { if (++sk > 1) return false; j++; }
                else { i++; j++; }
            }
            return true;
        };
        list.forEach(x => { if (dist1(tl, x.toLowerCase())) hits.push(x); });
        return hits;
    }
    tabComplete() {
        if (this.pending) return;
        let buf = AppState.terminalBuffer, cur = Math.max(0, Math.min(buf.length, AppState.terminalCursor));
        if (Shell.shopt.no_empty_cmd_completion && buf.trim() === "") return;
        this.clearSelection(); this.inAnchor = null;
        let left = buf.slice(0, cur);
        let qChar = (function (s) { let q = ""; for (let i = 0; i < s.length; i++) { let c = s.charAt(i); if (q) { if (c === q) q = ""; } else if (c === '"' || c === "'") q = c; } return q; })(left);
        let quoted = !!qChar;
        let start = quoted ? left.lastIndexOf(qChar) + 1 : left.search(/\S*$/);
        let word = left.slice(start);
        let before = left.slice(0, quoted ? start - 1 : start);
        let atCmd = /(^|\|\||&&|[|;]|\b(?:then|do|else|elif))\s*$/.test(before);
        let seg = (function (b) { let q = "", last = 0; for (let i = 0; i < b.length; i++) { let ch = b.charAt(i); if (q) { if (ch === q) q = ""; continue; } if (ch === '"' || ch === "'") { q = ch; continue; } if (ch === "&" && b.charAt(i + 1) === "&") { i++; last = i + 1; } else if (ch === "|" || ch === ";") last = i + 1; } return b.slice(last); })(before).trim();
        let toks = tokenizeCommand(seg);
        let cmd = String(toks[0] || "").toLowerCase();
        let aliasNames = [];
        try { let am = Shell.getAliases(); aliasNames = Object.keys(am); if (hasOwn(am, toks[0])) cmd = String(tokenizeCommand(am[toks[0]])[0] || "").toLowerCase(); } catch (e) { ErrLog.note("Terminal.tabComplete:27424", e); }
        let lw = word.toLowerCase(), full = [], show = [], activeSpec = null;

        if (atCmd) {
            let k = buf.trim() === "" ? "\0E" : "\0I";
            activeSpec = hasOwn(Shell.compSpecs, k) ? Shell.compSpecs[k] : null;
            let cspec = activeSpec ? Shell.compFor(activeSpec, toks, word, buf, cur) : null;
            if (cspec !== null) {
                cspec.forEach(n => { if (n.toLowerCase().indexOf(lw) === 0 && full.indexOf(n) < 0) full.push(n); });
            } else {
                TAB_CMDS.concat(aliasNames).forEach(n => { if (n.toLowerCase().indexOf(lw) === 0 && full.indexOf(n) < 0) full.push(n); });
            }
            show = full.slice();
        } else {
            let nArgs = toks.length - 1, subs = null;
            activeSpec = hasOwn(Shell.compSpecs, String(toks[0])) ? Shell.compSpecs[String(toks[0])] : (hasOwn(Shell.compSpecs, "\0D") ? Shell.compSpecs["\0D"] : null);
            let cspec = activeSpec ? Shell.compFor(activeSpec, toks, word, buf, cur) : null;
            if (cmd === "playlist" && nArgs === 1 && ["delete", "remove", "rm", "rename", "lock", "unlock", "export", "reload"].indexOf(String(toks[1]).toLowerCase()) >= 0) subs = visiblePlaylists().map(i => plman.GetPlaylistName(i));
            if (nArgs === 0) {
                if (cmd === "help" || cmd === "?") subs = Object.keys(HELP_DETAILS).concat(HELP_EXTRA_TOPICS);
                else if (cmd === "textsize" || cmd === "font") subs = Object.keys(TEXT_GROUPS).concat(["all", "reset"]);
                else if (cmd === "unalias") subs = aliasNames.concat(["-a"]);
                else if (hasOwn(TAB_SUBS, cmd)) subs = TAB_SUBS[cmd];
            }
            if (cspec !== null) subs = cspec;
            if (subs) {
                subs.forEach(n => { if (n.toLowerCase().indexOf(lw) === 0 && full.indexOf(n) < 0) full.push(n); });
                show = full.slice();
            } else if (word.charAt(0) !== "-") {
                let slash = Math.max(word.lastIndexOf("/"), word.lastIndexOf("\\"));
                let dirPart = word.slice(0, slash + 1), base = word.slice(slash + 1), lb = base.toLowerCase();
                let dirOnly = TAB_DIRS_ONLY.indexOf(cmd) >= 0;
                try {
                    let dirAbs = dirPart ? this.fsResolve(dirPart) : this.shellCwd();
                    if (Perm.check(dirAbs, "r").ok && art1Fso().FolderExists(dirAbs)) {
                        let folder = art1Fso().GetFolder(dirAbs), items = [], cnt = 0;
                        for (let e = new Enumerator(folder.SubFolders); !e.atEnd() && cnt < 500; e.moveNext(), cnt++) items.push({ n: e.item().Name, d: true });
                        if (!dirOnly) for (let e2 = new Enumerator(folder.Files); !e2.atEnd() && cnt < 1000; e2.moveNext(), cnt++) items.push({ n: e2.item().Name, d: false });
                        items.sort((x, y) => x.n.toLowerCase() < y.n.toLowerCase() ? -1 : 1);
                        items.forEach(it => {
                            if (it.n.toLowerCase().indexOf(lb) !== 0) return;
                            if (it.n.charAt(0) === "." && base.charAt(0) !== ".") return;
                            full.push(dirPart + it.n + (it.d ? "/" : ""));
                            show.push(it.n + (it.d ? "/" : ""));
                        });
                        if (Shell.shopt.dirspell && !full.length && base) {
                            this.spellMatch(base, items.filter(it => it.d).map(it => it.n)).forEach(n => {
                                full.push(dirPart + n + "/");
                                show.push(n + "/");
                            });
                        }
                    }
                } catch (e) { ErrLog.note("Terminal.tabComplete:27476", e); }
            }
        }

        let again = this._tabKey === buf + "|" + cur;
        if (!full.length) { this._tabKey = buf + "|" + cur; Paint.all(); return; }

        let one = full.length === 1, text = full[0];
        if (!one) {
            full.forEach(s => {
                let i = 0;
                while (i < text.length && i < s.length && text.charAt(i).toLowerCase() === s.charAt(i).toLowerCase()) i++;
                text = text.slice(0, i);
            });
        }
        let isDir = /\/$/.test(text);
        let q = quoted || /\s/.test(text);
        let qc = qChar || '"';
        let noSp = activeSpec && activeSpec.opts && activeSpec.opts.nospace;
        let rep = (q ? qc : "") + text + (one && !isDir ? (q ? qc + (noSp ? "" : " ") : (noSp ? "" : " ")) : "");
        let repStart = quoted ? start - 1 : start;
        AppState.terminalBuffer = buf.slice(0, repStart) + rep + buf.slice(cur);
        AppState.terminalCursor = repStart + rep.length;
        this._tabKey = AppState.terminalBuffer + "|" + AppState.terminalCursor;

        if (!one && again) {
            this.out({ prompt: true, text: buf, ps: this.promptStr() });
            let w = show.reduce((m, s) => Math.max(m, s.length), 0) + 2;
            let perLine = Math.max(1, Math.floor(this.termCols() / w)), line = "", shown = Math.min(show.length, 120);
            for (let i = 0; i < shown; i++) {
                line += show[i].padEnd(w);
                if ((i + 1) % perLine === 0) { this.out(line.replace(/\s+$/, "")); line = ""; }
            }
            if (line) this.out(line.replace(/\s+$/, ""));
            if (show.length > shown) this.out("... " + (show.length - shown) + " more");
            this._userScrolled = false;
        }
        Paint.all();
    }
    askChoice(text, defYes, onAnswer) {
        if (this.pending) { this.err("[!] Another question is still waiting. Answer it first."); return false; }
        this.log(text + (defYes ? "  [Y/n]" : "  [y/N]"));
        this.pending = { kind: "choice", def: !!defYes, onAnswer: onAnswer };
        Paint.all();
        return true;
    }
    helperSetup() {
        if (this.pending) { this.err("[!] Answer the question waiting above first."); return; }
        this.log({ text: "Helpers: one-time setup", color: COL_TERM_GOLD });
        HelperCfg.check().forEach(l => this.log("  " + l));
        this.log("A helper is a hidden background shell (cmd, PowerShell or Git Bash).",
                 "It runs in its own session: one per shell type per tab, killed when the tab closes.",
                 "Scripts and pipes cannot start helpers or change these settings.");
        const finish = () => this.log("[*] Setup saved. Now run your xsh command again.");
        this.askChoice("Enable helpers?", false, (yes) => {
            HelperCfg.setEnabled(yes);
            if (!yes) {
                HelperCfg.markSetup();
                this.log("[*] Helpers off. Turn on later: helper on");
                finish();
                return;
            }
            let rootNow = !!Root.on;
            this.askChoice("Start helpers hidden" + (rootNow ? " (root default: yes)" : "") + "?", rootNow, (h) => {
                HelperCfg.setHidden(h);
                HelperCfg.markSetup();
                this.log("[OK] Helpers on, " + (h ? "hidden" : "visible") + ", default " + HELPER_LABEL[HelperCfg.defaultShell()] +
                         ", sessions max " + HelperCfg.sessionMax() + ".",
                         "     Change later: helper hidden <on|off>  |  helper default <cmd|powershell|gb>  |  session max <4-32>");
                finish();
            });
        });
    }
    interruptAttached() {
        let owner = TermSessions.active;
        if (!owner) return false;
        let h = owner.attachId ? TermSessions.byId(owner.attachId) : null;
        if (!h) h = HelperMgr.forOwner(owner.id).find(x => x.mirror && x.mirror.busy) || null;
        if (!h || !h.bridge || !h.bridge.active) return false;
        HelperCapture.interrupt(h);
        this.log("[*] Stopped. The helper is still running.");
        return true;
    }
    useHelper(h, action) {
        let owner = TermSessions.byId(h.ownerId) || TermSessions.active;
        let label = HELPER_LABEL[h.helper];
        if (action.attach) {
            owner.attachId = h.id;
            this.logTo(owner, "[" + label + "] Your lines now go to the " + label + " helper. Type exit to come back to ~ $ (the helper keeps running).");
            Paint.all();
            return;
        }
        if (!HelperCapture.send(h, action.once, owner, { once: true })) this.logTo(owner, "[!] " + label + " is not ready. Try again.");
        Paint.all();
    }
    attachedPrompt() {
        let owner = TermSessions.active;
        if (!owner || !owner.attachId) return "";
        let h = TermSessions.byId(owner.attachId);
        if (!h) return "";
        return { cmd: "cmd> ", powershell: "PS> ", gb: "gb$ " }[h.helper] || "";
    }
    attachRoute(line) {
        let owner = TermSessions.active;
        if (!owner || !owner.attachId) return false;
        let h = TermSessions.byId(owner.attachId), label = h ? HELPER_LABEL[h.helper] : "helper";
        if (!h || !h.bridge || !h.bridge.active) { owner.attachId = null; this.log("[!] The helper has stopped. Back to ~ $. Type the line again."); return true; }
        if (/^\s*(cmd|gb|powershell)(\s|$)/i.test(String(line))) return false;
        if (String(line).trim() === "exit") { owner.attachId = null; this.log("[*] Back to ~ $. The " + label + " helper keeps running."); return true; }
        HelperCapture.send(h, line, owner, {});
        return true;
    }
    summonHelper(kind, args, action) {
        let owner = TermSessions.active;
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        if (!byHand) { this.err("[!] " + HELPER_LABEL[kind] + ": helpers can only be started by typing it yourself (not from scripts, pipes or $(...))."); return; }
        if (xshOnly()) { this.err("[!] This tab is only for xsh."); return; }
        if (owner.helper) { this.err("[!] Start helpers from a tab, not from another helper."); return; }
        if (args && args.length) { this.err("[!] Helpers take no arguments yet: type inside the helper's panel."); return; }
        if (!HelperCfg.enabled()) { this.err("[!] Helpers are off. Turn them on: helper on"); return; }
        let hidden = HelperCfg.hidden(), existing = HelperMgr.find(owner, kind);
        if (existing && action) { this.useHelper(existing, action); return; }
        if (existing) {
            this.log("[*] " + HELPER_LABEL[kind] + " is already running for this tab: " + existing.name + ".");
            if (!hidden) HelperMgr.focusLater(existing.id);
            return;
        }
        let exe = helperExe(kind);
        if (!exe) { this.err("[!] " + HELPER_LABEL[kind] + " was not found on this PC."); return; }
        if (TermSessions.list.length >= HelperCfg.sessionMax()) { this.err("[!] Session limit reached (" + HelperCfg.sessionMax() + "). Close one, or: session max <4-32>"); return; }
        let cwd = this.shellCwd();
        if (action) { this.ask(!HelperCfg.asks(), action.attach ? "Open a " + HELPER_LABEL[kind] + " prompt here? (starts a hidden helper)" : "Run it in a " + HELPER_LABEL[kind] + " helper for this tab? (starts a hidden helper)", () => HelperMgr.start(owner, kind, exe, cwd, true, (h) => this.useHelper(h, action))); return; }
        this.ask(!HelperCfg.asks(), "Start a " + HELPER_LABEL[kind] + " helper for this tab (" + (hidden ? "hidden" : "visible") + ")?",
                 () => HelperMgr.start(owner, kind, exe, cwd, hidden));
    }
    cmdHelper(parts) {
        let sub = String(parts[1] || "").toLowerCase(), a = parts.slice(2);
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        let refuse = () => this.err("[!] helper " + sub + ": can only be typed by hand (not from scripts, pipes or $(...)).");
        if (sub === "") { this.summonHelper(HelperCfg.defaultShell(), []); return; }
        if (HELPER_SHELLS.indexOf(sub) >= 0) { this.summonHelper(sub, a); return; }
        if (sub === "status") {
            const row = (k, v, note) => this.log("  " + k.padEnd(10) + String(v).padEnd(8) + (note ? "(" + note + ")" : ""));
            this.log({ text: "Helpers", color: COL_TERM_GOLD });
            row("enabled", HelperCfg.enabled() ? "yes" : "no", HelperCfg.enabled() ? "" : "helper on");
            row("hidden", HelperCfg.hidden() ? "yes" : "no", HelperCfg.hiddenExplicit() ? "" : "follows root");
            row("ask y/N", HelperCfg.asks() ? "on" : "off", "helper ask <on|off>");
            row("default", HelperCfg.defaultShell(), "helper default <cmd|powershell|gb>");
            row("sessions", "max " + HelperCfg.sessionMax(), "session max <4-32>");
            row("setup", HelperCfg.setupDone() ? "done" : "pending", HelperCfg.setupDone() ? "" : "asked on first xsh");
            this.log("");
            HelperCfg.check().forEach(l => this.log(l));
            return;
        }
        if (sub === "setup") { if (!byHand) return refuse(); this.helperSetup(); return; }
        if (sub === "on" || sub === "off") {
            if (!byHand) return refuse();
            HelperCfg.setEnabled(sub === "on");
            HelperCfg.markSetup();
            this.log("[OK] Helpers " + (sub === "on" ? "on." : "off."));
            return;
        }
        if (sub === "hidden") {
            let v = String(a[0] || "").toLowerCase();
            if (v !== "on" && v !== "off") { this.log("Usage: helper hidden <on|off>"); return; }
            if (!byHand) return refuse();
            HelperCfg.setHidden(v === "on");
            this.log("[OK] Helpers start " + (v === "on" ? "hidden." : "visible."));
            return;
        }
        if (sub === "ask") {
            let v = String(a[0] || "").toLowerCase();
            if (v !== "on" && v !== "off") { this.log("Usage: helper ask <on|off>   (now: " + (HelperCfg.asks() ? "on" : "off") + ")"); return; }
            if (!byHand) return refuse();
            HelperCfg.setAsks(v === "on");
            this.log("[OK] " + (v === "on" ? "Helpers ask [y/N] before starting." : "Helpers start without asking. Typed by hand only, still."));
            return;
        }
        if (sub === "default") {
            let v = String(a[0] || "").toLowerCase();
            if (HELPER_SHELLS.indexOf(v) < 0) { this.log("Usage: helper default <cmd|powershell|gb>"); return; }
            if (!byHand) return refuse();
            HelperCfg.setDefaultShell(v);
            this.log("[OK] Default helper: " + HELPER_LABEL[v] + ".");
            return;
        }
        this.err("Usage: helper [cmd | powershell | gb | status | setup | on | off | hidden <on|off> | ask <on|off> | default <cmd|powershell|gb>]");
    }
    cmdSession(parts) {
        let sub = String(parts[1] || "").toLowerCase(), v = parts[2];
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        if (sub === "" || sub === "status") { this.log("Sessions max: " + HelperCfg.sessionMax() + "   (4-32, default 12)"); return; }
        if (sub !== "max") { this.err("Usage: session max <4-32>"); return; }
        if (v === undefined) { this.log("Sessions max: " + HelperCfg.sessionMax() + "   Usage: session max <4-32>"); return; }
        if (!byHand) { this.err("[!] session max: can only be typed by hand."); return; }
        if (!/^\d+$/.test(v)) { this.err("Usage: session max <4-32>"); return; }
        let want = parseInt(v, 10), got = HelperCfg.setSessionMax(want);
        this.log("[OK] Sessions max " + got + (got !== want ? "  (clamped to 4-32)" : "") + ".");
        if (TermSessions.list.length > got) this.log("[~] " + TermSessions.list.length + " sessions are open. They stay; new ones wait until you close some.");
        Paint.all();
    }
    cmdSharedir(parts) {
        let sub = String(parts[1] || "").toLowerCase(), cur = ShareDir.get();
        if (!sub || sub === "show" || sub === "status") {
            this.log("[*] Default share folder: " + (cur || "(none, serve/ftpd use your Music folder)"),
                     "    Saved in: " + ShareDir.file(),
                     "    Set it: sharedir set <folder>     Remove it: sharedir clear");
            return;
        }
        if (Shell.depth > 0 || Shell.stdin !== null || !Shell.direct) { this.err("[!] sharedir: can only be typed by hand (not from scripts, pipes or $(...))."); return; }
        if (sub === "clear" || sub === "reset") { ShareDir.clear(); this.log("[OK] Default share folder removed."); return; }
        if (sub === "set") {
            let spec = parts.slice(2).join(" ").trim();
            if (!spec) { this.err("Usage: sharedir set <folder>   (sharedir set . = the folder you are in)"); return; }
            let p = this.fsResolve(spec);
            try { if (!art1Fso().FolderExists(p)) { this.err("[!] Not a folder: " + p); return; } } catch (e) { ErrLog.note("Terminal.cmdSharedir:27691", e); this.err("[!] " + e.message); return; }
            if (!this.fsAllow(p, "r", "sharedir")) return;
            try { ShareDir.set(p); } catch (e) { ErrLog.note("Terminal.cmdSharedir:27693", e); this.err("[!] sharedir: could not save: " + e.message); return; }
            this.log("[OK] Default share folder: " + p, "     serve / ftpd with no folder will now use it.");
            return;
        }
        this.err("Usage: sharedir [show | set <folder> | clear]");
    }
    cmdTunnel(parts) {
        let o = unixArgs(parts.slice(1)), sub = String(o.rest[0] || "").toLowerCase(), a = o.rest.slice(1);
        let byHand = Shell.depth === 0 && Shell.stdin === null && !!Shell.direct;
        let done = () => { this._userScrolled = false; Paint.all(); };
        let fail = m => { this.err("[!] tunnel: " + m); done(); };
        if (!sub || sub === "help") { this.printHelp("tunnel"); return; }

        if (sub === "logs") {
            try {
                let p = Tunnel.logFile();
                if (!art1Fso().FileExists(p)) { this.log("[*] No tunnel log yet."); return; }
                (readTextUtf8(p) || "").split(/\r?\n/).filter(Boolean).slice(-20).forEach(l => this.out(l.slice(0, 300)));
            } catch (e) { ErrLog.note("Terminal.cmdTunnel:27711", e); this.err("[!] " + e.message); }
            return;
        }

        if (sub === "status") {
            Tunnel.running(pid => {
                let c = Tunnel.load();
                this.log(pid ? "[*] tunnel: RUNNING (pid " + pid + ")  " + (AppState.tunnelUrl || (c.host ? "https://" + c.host + "/" : "")) : "[*] tunnel: not running.");
                done();
            });
            return;
        }

        if (sub === "stop") {
            Tunnel.running(pid => {
                if (!pid) { AppState.tunnelUrl = ""; this.log("[*] No tunnel running."); done(); return; }
                runCmdCaptureAsync("taskkill /F /T /PID " + pid, () => {
                    try { art1Fso().DeleteFile(Tunnel.pidFile(), true); } catch (e) { ErrLog.note("Terminal.cmdTunnel:27728", e); }
                    AppState.tunnelUrl = "";
                    this.log("[OK] Tunnel stopped. Internet can no longer reach your server.");
                    done();
                }, 15000);
            });
            return;
        }

        if (sub === "install") {
            if (!byHand) { this.err("[!] tunnel install: can only be typed by hand."); return; }
            Tunnel.findExe(exe => {
                if (exe) { this.log("[OK] cloudflared already installed: " + exe); done(); return; }
                this.ask(false, "Install cloudflared with winget (official Cloudflare package)?", () => {
                    this.log("[*] Installing... (can take a minute)");
                    runCmdCaptureAsync("winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements", () => {
                        Tunnel.findExe(e2 => {
                            if (e2) this.log("[OK] Installed: " + e2);
                            else this.err("[!] install failed. Get it from https://github.com/cloudflare/cloudflared/releases");
                            done();
                        });
                    }, 300000);
                });
            });
            return;
        }

        if (sub === "quick") {
            if (!byHand) { this.err("[!] tunnel quick: can only be typed by hand."); return; }
            Tunnel.running(pid => {
                if (pid) { fail("already running. tunnel stop first."); return; }
                this.liveServer("serve", srv => {
                    if (!srv) { fail("start serve first:  serve --pass=<12+ letters> --root=<music folder>"); return; }
                    if (!Root.on && (srv.auth === "none" || !srv.pass || srv.pass.length < 12)) {
                        fail("serve needs a password of 12+ letters. Restart it:  serve stop   then   serve --pass=<long password> --root=<music folder>"); return;
                    }
                    if (srv.tls) { fail("serve is using TLS. Restart:  serve stop   then   serve --pass=... --no-tls"); return; }
					if (!srv.tunnel) this.warn("[~] serve was started without --tunnel; all tunnel visitors will share 127.0.0.1 for rate-limits/bans. Restart with: serve --tunnel --pass=...");
                    if (!this.fsAllow(srv.root, "n", "tunnel")) return;
                    Tunnel.findExe(exe => {
                        if (!exe) { fail("cloudflared is not installed. Type once:  tunnel install"); return; }
                        this.log("[!] WARNING: this opens your music folder to the INTERNET (random link).",
                                 "    Only the password protects it. Do NOT port-forward your router.");
                        this.askRoot("Expose " + srv.root + " to the internet?", "expose", () => {
                            let fso = art1Fso(), sh = getShell(), prefix = stripSlash(F2kEnv.get("PREFIX"));
                            let port = parseInt(srv.port, 10);
                            if (![Tunnel.pidFile(), Tunnel.logFile(), exe].every(pathVarSafe) || !(port >= 1 && port <= 65535)) { fail("unsafe path or port."); return; }
                            try {
                                fsoMkdirP(fso, prefix + "\\var\\log");
                                try { if (fso.FileExists(Tunnel.pidFile())) fso.DeleteFile(Tunnel.pidFile(), true); } catch (e) { ErrLog.note("Terminal.cmdTunnel:27777", e); }
                                try { if (fso.FileExists(Tunnel.logFile())) fso.DeleteFile(Tunnel.logFile(), true); } catch (e) { ErrLog.note("Terminal.cmdTunnel:27778", e); }
                                let wrap = "$p = Start-Process -FilePath " + psq(exe) + " -PassThru -WindowStyle Hidden -RedirectStandardError " + psq(Tunnel.logFile()) +
                                    " -ArgumentList @('tunnel','--no-autoupdate','--url','http://127.0.0.1:" + port + "');\n" +
                                    "Set-Content -Path " + psq(Tunnel.pidFile()) + " -Value $p.Id";
                                sh.Run('cmd /c start "" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand ' + psEncode(wrap), 0, true);
                            } catch (e) { ErrLog.note("Terminal.cmdTunnel:27783", e); fail(e.message); return; }
                            this.log("[*] Starting quick tunnel, waiting for the link (up to 30 s)...");
                            let t0 = Date.now();
                            let poll = () => {
                                let url = "";
                                try {
                                    let txt = readTextUtf8(Tunnel.logFile()) || "";
                                    let m = /https:\/\/[a-z0-9\-]+\.trycloudflare\.com/.exec(txt);
                                    if (m) url = m[0];
                                } catch (e) { ErrLog.note("Terminal.poll:27792", e); }
                                if (url) {
                                    AppState.tunnelUrl = url + "/";
                                    this.log("[OK] Tunnel up. Send friends this link:", "     " + url + "/",
                                             "     Login: user = " + srv.auth + "   password = the one you gave serve",
                                             "     Link changes every start. Stop it: tunnel stop");
                                    done(); return;
                                }
                                if (Date.now() - t0 > 30000) { fail("no link after 30 s. See: tunnel logs"); return; }
                                if (typeof setTimeout === "function") setTimeout(poll, 1000);
                            };
                            if (typeof setTimeout === "function") setTimeout(poll, 2000); else poll();
                        });
                    });
                });
            });
            return;
        }

        if (sub === "setup") {
            if (!byHand) { this.err("[!] tunnel setup: can only be typed by hand."); return; }
            let host = String(a[0] || "").toLowerCase(), name = String(a[1] || "f2k-music");
            if (!/^[a-z0-9]([a-z0-9\-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9\-]{0,61}[a-z0-9])?)+$/.test(host) || !/^[A-Za-z0-9\-]{1,32}$/.test(name)) {
                this.err("Usage: tunnel setup <music.yourdomain.com> [tunnel-name]"); return;
            }
            let run = (exe, args, ms, cb) => runCmdCaptureAsync('"' + exe + '" ' + args, t => cb(stripAnsi(t || "")), ms);
            let uuidRe = /\b([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\b/i;
            let step4 = (exe, uuid) => {
                let cred = Tunnel.credDir() + "\\" + uuid + ".json";
                try { if (!art1Fso().FileExists(cred)) { fail("credentials file missing: " + cred + ". Delete the tunnel in Cloudflare dashboard and run setup again."); return; } } catch (e) { ErrLog.note("Terminal.step4:27821", e); fail(e.message); return; }
                this.log("[*] Making DNS name " + host + " point to the tunnel...");
                run(exe, "tunnel route dns " + name + " " + host, 60000, t => {
                    t.trim().split(/\r?\n/).slice(0, 6).forEach(l => this.out(l.slice(0, 300)));
                    Tunnel.save({ host: host, name: name, uuid: uuid.toLowerCase(), exe: exe });
                    this.log("[OK] Setup saved. If you see an ERROR above, fix the DNS record in Cloudflare dashboard.",
                             "     Next: serve --pass=<12+ letters> --root=<music folder>    then:   tunnel start");
                    done();
                });
            };
            let step3 = exe => {
                this.log("[*] Creating tunnel '" + name + "'...");
                run(exe, "tunnel create " + name, 60000, t => {
                    let m = uuidRe.exec(t);
                    if (m) { step4(exe, m[1]); return; }
                    if (/already exists/i.test(t)) {
                        run(exe, "tunnel list --name " + name, 60000, t2 => {
                            let m2 = uuidRe.exec(t2);
                            if (m2) step4(exe, m2[1]); else fail("tunnel exists but id not found. Try another name: tunnel setup " + host + " other-name");
                        });
                        return;
                    }
                    fail("create failed: " + t.trim().slice(0, 200));
                });
            };
            let step2 = exe => {
                let cert = Tunnel.credDir() + "\\cert.pem";
                try { if (art1Fso().FileExists(cert)) { step3(exe); return; } } catch (e) { ErrLog.note("Terminal.step2:27848", e); }
                this.log("[*] Browser opens now. Log in to Cloudflare, pick your domain, click Authorize.", "    Waiting up to 5 minutes...");
                run(exe, "tunnel login", 300000, () => {
                    let ok = false; try { ok = art1Fso().FileExists(cert); } catch (e) { ErrLog.note("Terminal.step2:27851", e); }
                    if (ok) step3(exe); else fail("login not finished. Run tunnel setup again.");
                });
            };
            let step1 = () => Tunnel.findExe(exe => {
                if (exe) { step2(exe); return; }
                if (!AppState.terminalOpen) return;
                this.ask(false, "cloudflared is not installed. Install it with winget (official Cloudflare package)?", () => {
                    this.log("[*] Installing... (can take a minute)");
                    runCmdCaptureAsync("winget install --id Cloudflare.cloudflared -e --accept-source-agreements --accept-package-agreements", () => {
                        Tunnel.findExe(e2 => {
                            if (e2) { this.log("[OK] cloudflared installed."); step2(e2); }
                            else fail("install failed. Get it from https://github.com/cloudflare/cloudflared/releases then run setup again.");
                        });
                    }, 300000);
                });
            });
            this.ask(false, "Set up a Cloudflare tunnel for " + host + "? (needs your domain already Active in Cloudflare)", step1);
            return;
        }

        if (sub === "start") {
            if (!byHand) { this.err("[!] tunnel start: can only be typed by hand."); return; }
            let c = Tunnel.load();
            if (!Tunnel.valid(c)) { this.err("[!] tunnel: run  tunnel setup <host>  first."); return; }
            Tunnel.running(pid => {
                if (pid) { fail("already running. tunnel stop first."); return; }
                this.liveServer("serve", srv => {
                    if (!srv) { fail("start serve first:  serve --pass=<12+ letters> --root=<music folder>"); return; }
                    if (!Root.on && (srv.auth === "none" || !srv.pass || srv.pass.length < 12)) {
                        fail("serve needs a password of 12+ letters. Restart it:  serve stop   then   serve --pass=<long password> --root=<music folder>"); return;
                    }
                    if (srv.tls) { fail("serve is using TLS. Restart without it:  serve stop   then   serve --pass=... --no-tls"); return; }
					if (!srv.tunnel) this.warn("[~] serve was started without --tunnel; all tunnel visitors will share 127.0.0.1 for rate-limits/bans. Restart with: serve --tunnel --pass=...");
                    if (!this.fsAllow(srv.root, "n", "tunnel")) return;
                    this.log("[!] WARNING: this opens your music folder to the INTERNET at https://" + c.host + "/",
                             "    Only password protects it (use Cloudflare Access too!). Share only a music folder.");
                    this.askRoot("Expose " + srv.root + " to the internet?", "expose", () => {
                        let fso = art1Fso(), sh = getShell(), prefix = stripSlash(F2kEnv.get("PREFIX"));
                        let cred = Tunnel.credDir() + "\\" + c.uuid + ".json";
                        if (![Tunnel.cfgFile(), cred, c.exe, Tunnel.pidFile(), Tunnel.logFile()].every(pathVarSafe)) { fail("unsafe characters in a path."); return; }
                        try {
                            fsoMkdirP(fso, prefix + "\\etc"); fsoMkdirP(fso, prefix + "\\var\\log");
                            let yml = ["tunnel: " + c.uuid, "credentials-file: '" + cred.replace(/'/g, "''") + "'", "ingress:", "  - hostname: " + c.host,
                                       "    service: http://127.0.0.1:" + parseInt(srv.port, 10), "  - service: http_status:404", ""].join("\r\n");
                            writeTextFile(Tunnel.cfgFile(), yml, true);
                            try { if (fso.FileExists(Tunnel.pidFile())) fso.DeleteFile(Tunnel.pidFile(), true); } catch (e) { ErrLog.note("Terminal.cmdTunnel:27897", e); }
                            let wrap = "$p = Start-Process -FilePath " + psq(c.exe) + " -PassThru -WindowStyle Hidden -RedirectStandardError " + psq(Tunnel.logFile()) +
                                " -ArgumentList @('tunnel','--config'," + psq('"' + Tunnel.cfgFile() + '"') + ",'run'," + psq(c.name) + ");\n" +
                                "Set-Content -Path " + psq(Tunnel.pidFile()) + " -Value $p.Id";
                            sh.Run('cmd /c start "" /min powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -EncodedCommand ' + psEncode(wrap), 0, true);
                        } catch (e) { ErrLog.note("Terminal.cmdTunnel:27902", e); fail(e.message); return; }
                        this.log("[*] Starting tunnel...");
                        let check = () => Tunnel.running(p2 => {
                            if (p2) { this.log("[OK] Tunnel up: https://" + c.host + "/   (log: tunnel logs)", "     Stop it: tunnel stop"); }
                            else this.err("[!] tunnel: did not start. See: tunnel logs");
                            done();
                        });
                        if (typeof setTimeout === "function") setTimeout(check, 4000); else check();
                    });
                });
            });
            return;
        }
        this.err("Usage: tunnel <install|quick|setup|start|stop|status|logs>   (help tunnel)");
    }
}
