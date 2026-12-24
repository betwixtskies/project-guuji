
const Suggest = {
    items: [], sel: 0, nav: false, open: false, dismissed: false, key: "", lastText: "", tokStart: 0, tokEnd: 0, rects: [],
    token(sb) {
        let text = sb.text, cur = Math.min(sb.cursorPos, text.length), q = false, start = 0;
        for (let i = 0; i < cur; i++) {
            let ch = text.charAt(i);
            if (ch === '"') q = !q; else if (ch === " " && !q) start = i + 1;
        }
        let tok = text.slice(start, cur), neg = 0;
        if (tok.charAt(0) === "-") { neg = 1; tok = tok.slice(1); }
        return { start: start + neg, end: cur, text: tok };
    },
    addValues(f, part, max) {
        if (!f) return;
        let vals = TagIndex.values(f), got = 0, i;
        let push = e => this.items.push({ label: e.v, sub: f.k + "  (" + e.n + ")", insert: f.k + ":" + (f.year ? e.v : '"' + e.v + '"') + " " });
        for (i = 0; i < vals.length && got < max; i++) if (vals[i].v.toLowerCase().indexOf(part) === 0) { push(vals[i]); got++; }
        for (i = 0; i < vals.length && got < max; i++) if (vals[i].v.toLowerCase().indexOf(part) > 0) { push(vals[i]); got++; }
    },
    compute(sb) {
        this.items = []; this.open = false; this.sel = 0; this.nav = false;
        if (!sb.active || this.dismissed) return;
        let t = this.token(sb);
        this.tokStart = t.start; this.tokEnd = t.end;
        let LIMIT = 9, m = /^([A-Za-z_]\w*)[:=](.*)$/.exec(t.text), part, f;
        if (m) {
            let key = m[1].toLowerCase();
            part = m[2].replace(/"/g, "").toLowerCase();
            if (key === "has" || key === "no") {
                TAG_FIELDS.forEach(x => { if (x.k.indexOf(part) === 0) this.items.push({ label: x.k, sub: x.d, insert: key + ":" + x.k + " " }); });
            } else if ((f = tagField(key))) this.addValues(f, part, LIMIT);
        } else {
            part = t.text.toLowerCase();
            TAG_FIELDS.forEach(x => { if (x.k.indexOf(part) === 0 && this.items.length < (part ? 3 : LIMIT)) this.items.push({ label: x.k + ":", sub: x.d, insert: x.k + ":" }); });
            if (part.length >= 2) ["artist", "album", "genre", "albumartist"].forEach(k => { if (this.items.length < LIMIT) this.addValues(tagField(k), part, 2); });
        }
        this.open = this.items.length > 0;
    },
    accept(sb, idx) {
        let it = this.items[idx];
        if (!it) return false;
        sb.text = sb.text.slice(0, this.tokStart) + it.insert + sb.text.slice(this.tokEnd);
        sb.cursorPos = this.tokStart + it.insert.length;
        sb.anchor = null;
        this.sel = 0; this.nav = false;
        return true;
    },
    keys(sb, vkey) {
        if (!this.open || !this.items.length) return false;
        let n = this.items.length;
        if (vkey === 38) { this.sel = (this.sel + n - 1) % n; this.nav = true; }
        else if (vkey === 40) { this.sel = (this.sel + 1) % n; this.nav = true; }
        else if (vkey === 9 || (vkey === 13 && this.nav)) this.accept(sb, this.sel);
        else if (vkey === 27) this.dismissed = true;
        else return false;
        Paint.all();
        return true;
    },
    click(sb, x, y) {
        if (!this.open) return false;
        for (let i = 0; i < this.rects.length; i++) {
            let r = this.rects[i];
            if (pointInRect(x, y, r.x, r.y, r.w, r.h)) { sb.active = true; this.accept(sb, i); Paint.all(); return true; }
        }
        return false;
    },
    draw(gr, sb) {
        if (sb.text !== this.lastText) { this.lastText = sb.text; this.dismissed = false; }
        let k = sb.active + "|" + sb.text + "|" + sb.cursorPos + "|" + this.dismissed;
        if (k !== this.key) { this.key = k; this.compute(sb); }
        this.rects = [];
        if (!this.open || !this.items.length) return;
        let c = AppState.colors, rowH = fitH("Main", 24, 6), n = this.items.length;
        let w = sb.w, h = n * rowH + 8, x = sb.x, y = Math.max(4, sb.y - h - 6);
        roundBox(gr, x, y, w, h, 10, withAlpha(c.panelBg, 248), c.accent, 1);
        TextQ.apply(gr, true);
        for (let i = 0; i < n; i++) {
            let it = this.items[i], ry = y + 4 + i * rowH, on = i === this.sel;
            if (on) roundBox(gr, x + 4, ry, w - 8, rowH, 6, COL_ACTIVE, 0);
            gr.GdiDrawText(it.label, FONTS.Main, on ? c.accent : c.text, x + 12, ry, Math.round(w * 0.55), rowH, DT_ELLIPSIS_VCENTER);
            gr.GdiDrawText(it.sub, FONTS.Small, c.textSub, x + Math.round(w * 0.55) + 8, ry, Math.round(w * 0.45) - 20, rowH, DT_ELLIPSIS_VCENTER);
            this.rects.push({ x: x + 4, y: ry, w: w - 8, h: rowH });
        }
    }
};

class SearchBox {
    constructor(x, y, w, h) {
        this.x = x; this.y = y; this.w = w; this.h = h;
        this.text = "";
        this.cursorPos = 0;
        this.active = false;
        this.viewStart = 0; this.anchor = null;
    }
    draw(gr) {
        let c = AppState.colors, F = FONTS.SearchF;
        roundBox(gr, this.x, this.y, this.w, this.h, 10, BgArt.isActive() ? withAlpha(c.bg, 195) : c.bg, this.bad ? c.toriiRed : (this.active ? c.accent : c.border));
        
        let avail = this.w - 20, cur = Math.min(this.cursorPos, this.text.length);
        this.viewStart = Math.max(0, Math.min(this.viewStart, this.text.length));
        if (cur < this.viewStart) this.viewStart = cur;
        while (this.viewStart < cur && gr.CalcTextWidth(this.text.substring(this.viewStart, cur), F) > avail) this.viewStart++;
        while (this.viewStart > 0 && gr.CalcTextWidth(this.text.substring(this.viewStart - 1), F) <= avail) this.viewStart--;
        let displayTxt = this.text.substring(this.viewStart), displayCursor = cur - this.viewStart;
        let ss = sbSel(this);
        if (ss) {
            let a0 = Math.max(0, ss.s - this.viewStart), a1 = Math.max(0, ss.e - this.viewStart);
            if (a1 > a0) {
                let x0 = gr.CalcTextWidth(displayTxt.substring(0, a0), F), x1 = gr.CalcTextWidth(displayTxt.substring(0, a1), F), th0 = textHeight(gr, F);
                gr.FillSolidRect(this.x + 8 + x0, this.y + Math.round((this.h - th0) / 2), Math.max(1, Math.min(x1 - x0, avail - x0)), th0, COL_TERM_SEL);
            }
        }
        gr.GdiDrawText(displayTxt, F, c.text, this.x + 8, this.y, this.w - 16, this.h, DT_ELLIPSIS_VCENTER);
        if (this.text.length === 0 && !this.active)
            gr.GdiDrawText("Search active playlist...", F, c.textSub, this.x + 8, this.y, this.w - 16, this.h, DT_ELLIPSIS_VCENTER);
        if (this.active && Math.floor(Date.now() / 500) % 2 === 0) {
            let cw = gr.CalcTextWidth(displayTxt.substring(0, Math.max(0, displayCursor)), F);
            let th = textHeight(gr, F);
            let cy = this.y + Math.round((this.h - th) / 2);
            gr.DrawLine(this.x + 8 + cw, cy, this.x + 8 + cw, cy + th, 1, c.text);
        }
    }
    on_char(code) {
        if (!this.active) return;
        if (code < 32 || code === 127) return;
        sbDelSel(this);
        this.text = this.text.slice(0, this.cursorPos) + String.fromCharCode(code) + this.text.slice(this.cursorPos);
        this.cursorPos++;
        Paint.all();
    }
    on_key_down(vkey) {
        if (!this.noSuggest && Suggest.keys(this, vkey)) return;
        let ctrl = utils.IsKeyPressed(17);
        if (Suggest.keys(this, vkey)) return;
        if (vkey === 13) {
            Suggest.dismissed = true;
            mainApp.center.requestFilterUpdate();
            Paint.all();
            return;
        }
        let shift = utils.IsKeyPressed(16);
        let sel = sbSel(this);
        if (ctrl && vkey === 65) { this.anchor = 0; this.cursorPos = this.text.length; Paint.all(); return; }
        if (ctrl && vkey === 67) { if (this.text) clipboardSet(sel ? this.text.slice(sel.s, sel.e) : this.text); return; }
        if (ctrl && vkey === 88) {
            if (this.text) {
                clipboardSet(sel ? this.text.slice(sel.s, sel.e) : this.text);
                if (sel) sbDelSel(this); else { this.text = ""; this.cursorPos = 0; }
                Paint.all();
            }
            return;
        }
        if (ctrl && vkey === 86) {
            let t = clipboardGet();
            if (t) {
                t = t.replace(/[\r\n]+/g, " ").replace(/[\x00-\x1f]/g, "");
                sbDelSel(this);
                this.text = this.text.slice(0, this.cursorPos) + t + this.text.slice(this.cursorPos);
                this.cursorPos += t.length;
            }
            Paint.all();
            return;
        }
        if ((vkey === 8 || vkey === 46) && sbDelSel(this)) { Paint.all(); return; }
        if (vkey === 37 || vkey === 39 || vkey === 38 || vkey === 40 || vkey === 36 || vkey === 35) {
            if (shift) { if (this.anchor === null) this.anchor = this.cursorPos; }
            else {
                if (sel && !ctrl && (vkey === 37 || vkey === 39)) { this.cursorPos = vkey === 37 ? sel.s : sel.e; this.anchor = null; Paint.all(); return; }
                this.anchor = null;
            }
        }

        if (vkey === 8) {
            if (ctrl) {
                let start = wordLeftBoundary(this.text, this.cursorPos);
                if (start < this.cursorPos) {
                    this.text = this.text.slice(0, start) + this.text.slice(this.cursorPos);
                    this.cursorPos = start;
                }
            } else if (this.cursorPos > 0) {
                this.text = this.text.slice(0, this.cursorPos - 1) + this.text.slice(this.cursorPos);
                this.cursorPos--;
            }
        } else if (vkey === 46) {
            if (ctrl) {
                let end = wordRightBoundary(this.text, this.cursorPos);
                if (end > this.cursorPos) this.text = this.text.slice(0, this.cursorPos) + this.text.slice(end);
            } else if (this.cursorPos < this.text.length) {
                this.text = this.text.slice(0, this.cursorPos) + this.text.slice(this.cursorPos + 1);
            }
        } else if (vkey === 37) {
            this.cursorPos = ctrl ? wordLeftBoundary(this.text, this.cursorPos) : Math.max(0, this.cursorPos - 1);
        } else if (vkey === 39) {
            this.cursorPos = ctrl ? wordRightBoundary(this.text, this.cursorPos) : Math.min(this.text.length, this.cursorPos + 1);
        } else if (vkey === 38 || vkey === 36) {
            this.cursorPos = 0;
        } else if (vkey === 40 || vkey === 35) {
            this.cursorPos = this.text.length;
        }

        Paint.all();
    }
    checkDown(x, y) {
        let prev = this.active; this.anchor = null;
        this.active = pointInRect(x, y, this.x, this.y, this.w, this.h);
        if (prev !== this.active) Paint.all();
        if (this.active && !this._bt && typeof setInterval === "function") this._bt = setInterval(() => { if (!this.active || AppState.terminalOpen) { clearInterval(this._bt); this._bt = null; return; } Paint.rect(this.x, this.y, this.w, this.h); }, 500);
        return this.active;
    }
}
