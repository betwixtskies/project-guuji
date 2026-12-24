
class RadioPanel {
    constructor() {
        this.buffering = null; // { kind: "wait" | "warn", name }
        this._statusT = 0;
        this._fetched = false;
        this.scroll = new PopupScroll();
        this.scroll.repaintFn = () => this.repaint();
        this.searchBox = new SearchBox(0, 0, 0, 0);
        this.searchBox.noSuggest = true;
        this.mode = "stations"; // le reminder "stations" | "countries"
        this.pills = []; this.rows = [];
        this.sel = -1; this.visN = 1;
        this.status = "";
        this._q = "";
        this._vKey = ""; this._vList = [];
    }
    repaint() { if (LayoutMgr.isVisible("radio")) { let b = LayoutMgr.box("radio"); Paint.rect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); } }
    flash(msg) { this.status = msg || ""; this.repaint(); }
    visible() {
        let q = sortKey(this.searchBox.text || "").trim();
        let key = this.mode + "|" + q + "|" + RadioNet.ver + "|" + Radio.all().length;
        if (key === this._vKey) return this._vList;
        let out;
        if (this.mode === "countries") out = RadioNet.countries.filter(c => radioMatch(c.name + " " + c.cc, q));
        else out = RadioNet.all().filter(s => radioMatch(s.name + " " + (s.codec || ""), q));
        this._vKey = key; this._vList = out;
        return out;
    }
    setBuffering(kind, name) {
        this.buffering = kind ? { kind: kind, name: name || "" } : null;
        this.repaint();
    }
    flash(msg) {
        this.status = msg || "";
        this._statusT = Date.now();
        this.repaint();
        if (msg && typeof setTimeout === "function") {
            setTimeout(() => {
                if (this.status === msg && Date.now() - this._statusT >= 3900) { this.status = ""; this.repaint(); }
            }, 4000);
        }
    }
    draw(gr) {
        let b = LayoutMgr.box("radio"), c = AppState.colors;
        if (!b || b.w < 120 || b.h < 60) return;
        if (!this._fetched) { this._fetched = true; this.fetchOnLoad(); }
        let flt = LayoutMgr.isFloating("radio");
        roundBox(gr, b.x, b.y, b.w, b.h, 12, flt ? withAlpha(c.bg, 236) : UI.panel(), c.border, flt ? 1.5 : 1);
        this.drawIn(gr, { x: b.x + 8, y: b.y + 6, w: b.w - 16, h: b.h - 12 });
    }

    drawIn(gr, R) {
        let c = AppState.colors, cc = RadioNet.country();
        let found = RadioNet.countries.filter(x => x.cc === cc)[0];
        let cname = found ? found.name : (cc || "no country");
        this.pills = []; this.rows = [];

        // header: bigger title row, bigger buttons, bigger problems
        let headH = Math.max(30, textHeight(gr, FONTS.Bold) + 12);
        let pillH = headH - 8, pillY = R.y + 4, rx = R.x + R.w;
        const pill = (k, lbl, w, hot) => {
            rx -= w;
            roundBox(gr, rx, pillY, w, pillH, 7, hot ? COL_ACTIVE : COL_HEADER, c.accent);
            gr.GdiDrawText(lbl, FONTS.Main, c.accent, rx, pillY, w, pillH, DT_CENTRE_ELLIPSIS);
            this.pills.push({ k: k, x: rx, y: pillY, w: w, h: pillH });
            rx -= 6;
        };
        pill("fetch", "Fetch", 62, false);
        let pw = Math.round(Math.min(230, Math.max(120, R.w * 0.5)));
        pill("country", "\u25BE " + cname, pw, this.mode === "countries");
        gr.GdiDrawText("Radio", FONTS.Bold, c.gold, R.x, R.y, Math.max(40, rx - R.x - 6), headH, DT_ELLIPSIS_VCENTER);

        // le status
        let y = R.y + headH, subH = 18;
        let sub;
        if (this.buffering) {
            sub = this.buffering.kind === "warn"
                ? "Still buffering " + this.buffering.name + " (stream is slow, playback will start when ready)"
                : "Buffering " + this.buffering.name + " ...";
        } else sub = this.status || (RadioNet.countries.length
            ? RadioNet.countries.length + " countries \u2022 " + RadioNet.stations.length + " in " + (RadioNet.country() || "no country")
            : "Starting...");
        gr.GdiDrawText(sub, FONTS.Small, this.buffering && this.buffering.kind === "warn" ? AppState.colors.gold : c.textSub, R.x, y, R.w, subH, DT_ELLIPSIS_VCENTER);
        y += subH + 4;

        let sbH = fitH("SearchF", 30, 8), sb = this.searchBox;
        sb.x = R.x; sb.y = y; sb.w = R.w - 12; sb.h = sbH;
        sb.placeholder = this.mode === "countries" ? "Type a country name or code..." : "Search " + cname + " stations...";
        if (this._q !== sb.text) { this._q = sb.text; this.sel = -1; this.scroll.pos = 0; }
        sb.draw(gr);
        y += sbH + 6; // i just yoinked the shit from my existing search box and fixed it for itself (kinda)

        let items = this.visible(), rowH = fitH("Main", 24, 4), gap = 2, listH = R.y + R.h - y;
        if (!items.length) {
            let head, hint;
            if (this.mode === "countries") { head = "No country matches"; hint = "Keep typing: name or 2-letter code."; }
            else if (!RadioNet.all().length) { head = "No stations yet"; hint = "Click the country button, or type: radio country PG"; }
            else { head = "No station matches"; hint = "Press Esc to clear the search."; }
            drawCentredBlock(gr, [
                { text: head, font: FONTS.Bold, color: c.gold },
                { gap: 6 },
                { text: hint, font: FONTS.Small, color: c.textSub }
            ], R.x, y, R.w, listH);
            return;
        }
        let vis = Math.max(1, Math.floor(listH / (rowH + gap)));
        this.visN = vis;
        this.scroll.x = R.x + R.w - 10; this.scroll.y = y; this.scroll.w = 10; this.scroll.h = listH;
        this.scroll.total = items.length; this.scroll.visible = vis; this.scroll.clamp();
        let start = Math.floor(this.scroll.pos);
        for (let i = start; i < Math.min(items.length, start + vis); i++) {
            let it = items[i], ry = y + (i - start) * (rowH + gap), on = i === this.sel;
            roundBox(gr, R.x, ry, R.w - 12, rowH, 7, on ? COL_ACTIVE : (i % 2 ? withAlpha(c.accent, 14) : 0), on ? c.accent : 0);
            let tag = this.mode === "countries" ? it.cc + (it.count ? "  " + it.count : "") : (it.codec || "");
            let tagW = tag ? Math.round(gr.CalcTextWidth(tag, FONTS.Small)) + 10 : 0;
            gr.GdiDrawText(it.name, FONTS.Main, on ? c.accent : c.text, R.x + 6, ry, Math.max(20, R.w - 12 - tagW - 16), rowH, DT_ELLIPSIS_VCENTER);
            if (tag) gr.GdiDrawText(tag, FONTS.Small, c.textSub, R.x + R.w - 12 - tagW - 4, ry, tagW, rowH, DT_CENTRE_ELLIPSIS);
            this.rows.push({ i: i, x: R.x, y: ry, w: R.w - 12, h: rowH });
        }
        this.scroll.draw(gr);
    }

    ensureVisible() {
        if (this.sel < this.scroll.pos) this.scroll.pos = this.sel;
        else if (this.sel >= this.scroll.pos + this.visN) this.scroll.pos = this.sel - this.visN + 1;
    }

    setMode(m) {
        this.mode = m;
        this.sel = -1;
        this.scroll.pos = 0;
        this.searchBox.text = "";
        this.searchBox.cursorPos = 0;
        this.searchBox.anchor = null;
        this.repaint();
    }

    keyDown(vkey) {
        let sb = this.searchBox, items = this.visible();
        if (vkey === 13) { this.enter(); return; }
        if (vkey === 27) {
            if (sb.text) { sb.text = ""; sb.cursorPos = 0; sb.anchor = null; }
            else if (this.mode === "countries") this.setMode("stations");
            else sb.active = false;
            this.repaint();
            return;
        }
        if (vkey === 38 || vkey === 40) {
            if (!items.length) return;
            let step = vkey === 40 ? 1 : -1;
            this.sel = this.sel < 0 ? (step > 0 ? 0 : items.length - 1)
                                    : Math.max(0, Math.min(items.length - 1, this.sel + step));
            this.ensureVisible();
            this.repaint();
            return;
        }
        sb.on_key_down(vkey);
        this.repaint();
    }

    enter() {
        if (this.sel < 0) return;				// > nothing 
        let it = this.visible()[this.sel];		// > do nothing
        if (!it) return;						// > win
        if (this.mode === "countries") this.pickCountry(it.cc);
        else this.playIndex(this.sel);
    }

    playIndex(i) {
        let it = this.visible()[i];
        if (!it) return;
        this.flash("Playing: " + it.name);
        let msg = RadioNet.play(it);
        if (msg) this.flash(msg);
    }

    pickCountry(cc) {
        this.setMode("stations");
        this.flash("Loading " + cc + " ...");
        RadioNet.pickCountry(cc, err => { this.flash(err || ""); Paint.all(); });
    }

    fetchNow() {
        this.flash("Updating from radio-browser.info ...");
        RadioNet.refresh(true, null, err => { this.flash(err || ""); Paint.all(); });
    }

    fetchOnLoad() {
        this.flash("Checking radio-browser.info ...");
        RadioNet.refresh(false, null, err => { this.flash(err || ""); Paint.all(); });
    }
    checkDown(x, y) {
        if (this.searchBox.checkDown(x, y)) return true;
        for (let p of this.pills) {
            if (!pointInRect(x, y, p.x, p.y, p.w, p.h)) continue;
            if (p.k === "fetch") this.fetchNow();
            else if (this.mode === "countries") this.setMode("stations");
            else { this.setMode("countries"); this.searchBox.active = true; }
            return true;
        }
        if (this.scroll.checkDown(x, y)) return true;
        for (let r of this.rows) {
            if (!pointInRect(x, y, r.x, r.y, r.w, r.h)) continue;
            this.sel = r.i;
            this.repaint();
            if (this.mode === "countries") { let it = this.visible()[r.i]; if (it) this.pickCountry(it.cc); }
            return true;
        }
        return true;
    }

    dblClick(x, y) {
        if (this.mode !== "stations") return false;
        for (let r of this.rows) {
            if (!pointInRect(x, y, r.x, r.y, r.w, r.h)) continue;
            this.sel = r.i;
            this.playIndex(r.i);
            return true;
        }
        return false;
    }

    checkMove(x, y) { return this.scroll.checkMove(x, y); }
    checkUp() { this.scroll.checkUp(); }
    wheel(step) { return this.scroll.wheel(step, 3); }
}
