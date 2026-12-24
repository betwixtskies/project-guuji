
const PopupMgr = {
    entries: {},
    list: [],
    order: [],
    reset() {
        this.entries = {};
        this.list = [];
        this.order = [];
    },
    register(id, win, opts) {
        opts = opts || {};
        let e = {
            id: id,
            win: win,
            draw: opts.draw || (gr => win.draw(gr)),
            hit: opts.hit || ((x, y) => win.open && pointInRect(x, y, win.x, win.y, win.w, win.h)),
            down: opts.down || ((x, y) => win.checkDown(x, y)),
            rclick: opts.rclick || ((x, y) => win.checkRightClick ? win.checkRightClick(x, y) : true),
            move: opts.move || ((x, y) => win.checkMove(x, y)),
            up: opts.up || (() => win.checkUp()),
            wheel: opts.wheel || ((x, y, step) => win.wheel(x, y, step)),
            close: opts.close || (() => win.close()),
            isDragging: opts.isDragging || (() => !!(win.drag || win.sliderDrag || (win.scroll && win.scroll.drag))),
            clearHover: opts.clearHover || (() => {}),
            cancelDrag: opts.cancelDrag || (() => { win.drag = null; if ("sliderDrag" in win) win.sliderDrag = null; if (win.scroll) win.scroll.checkUp(); })
        };
        this.entries[id] = e;
        this.list.push(e);
    },
    findByWin(winOrId) {
        if (!winOrId) return null;
        if (typeof winOrId === "string") return hasOwn(this.entries, winOrId) ? this.entries[winOrId] : null;
        for (let i = 0; i < this.list.length; i++) if (this.list[i].win === winOrId) return this.list[i];
        return null;
    },
    sync() {
        for (let i = this.order.length - 1; i >= 0; i--) {
            let e = this.entries[this.order[i]];
            if (!e || !e.win.open) this.order.splice(i, 1);
        }
        for (let i = 0; i < this.list.length; i++) {
            let e = this.list[i];
            if (e.win.open && this.order.indexOf(e.id) < 0) this.order.push(e.id);
        }
        return this.order;
    },
    openEntries() {
        this.sync();
        let out = [];
        for (let i = 0; i < this.order.length; i++) {
            let e = this.entries[this.order[i]];
            if (e && e.win.open) out.push(e);
        }
        return out;
    },
    bringToFront(winOrId) {
        let e = this.findByWin(winOrId);
        if (!e) return false;
        this.sync();
        let idx = this.order.indexOf(e.id);
        if (idx === this.order.length - 1) return false;
        if (idx >= 0) this.order.splice(idx, 1);
        if (e.win.open) this.order.push(e.id);
        if (DragSnap.active && DragSnap.win && DragSnap.win !== e.id) DragSnap.begin(DragSnap.win);
        return true;
    },
    onOpen(winOrId) {
        let e = this.findByWin(winOrId);
        if (!e) return;
        let idx = this.order.indexOf(e.id);
        if (idx >= 0) this.order.splice(idx, 1);
        if (e.win.open) this.order.push(e.id);
        if (DragSnap.active && DragSnap.win && DragSnap.win !== e.id) DragSnap.begin(DragSnap.win);
    },
    onClose(winOrId) {
        let e = this.findByWin(winOrId);
        if (!e) return;
        let idx = this.order.indexOf(e.id);
        if (idx >= 0) this.order.splice(idx, 1);
        if (DragSnap.active) {
            if (DragSnap.win === e.id) DragSnap.end();
            else if (DragSnap.win) DragSnap.begin(DragSnap.win);
        }
		if (!this.openEntries().length) { try { PopupGlass.invalidate(); } catch (e) { ErrLog.note("PopupMgr.onClose:5359", e); } }
    },
    activeDrag() {
        let open = this.openEntries();
        for (let i = open.length - 1; i >= 0; i--) {
            if (open[i].isDragging()) return open[i];
        }
        return null;
    },
    cancelAllDrags() {
        for (let i = 0; i < this.list.length; i++) this.list[i].cancelDrag();
    },
    drawAll(gr) {
        let open = this.openEntries();
        for (let i = 0; i < open.length; i++) open[i].draw(gr);
    },
    drawBelow(gr, id) {
        let open = this.openEntries();
        for (let i = 0; i < open.length; i++) {
            if (open[i].id === id) break;
            open[i].draw(gr);
        }
    },
    drawFrom(gr, id) {
        let open = this.openEntries(), found = false;
        for (let i = 0; i < open.length; i++) {
            if (open[i].id === id) found = true;
            if (found) open[i].draw(gr);
        }
        if (!found) this.drawAll(gr);
    },
    hitTop(x, y) {
        let open = this.openEntries();
        for (let i = open.length - 1; i >= 0; i--) {
            if (open[i].hit(x, y)) return open[i];
        }
        return null;
    },
    checkDown(x, y) {
        let e = this.hitTop(x, y);
        if (!e) return false;
        let changed = this.bringToFront(e.id);
        let handled = e.down(x, y);
        if (changed && e.win.open && !Paint.full) e.win.repaint();
        return handled;
    },
    checkRightClick(x, y) {
        let e = this.hitTop(x, y);
        if (!e) return false;
        let changed = this.bringToFront(e.id);
        let handled = e.rclick(x, y);
        if (changed && e.win.open && !Paint.full) e.win.repaint();
        return handled;
    },
    checkMove(x, y) {
        let dragging = this.activeDrag();
        if (dragging) {
            dragging.move(x, y);
            return true;
        }
        let top = this.hitTop(x, y);
        let open = this.openEntries();
        for (let i = 0; i < open.length; i++) {
            if (open[i] !== top) open[i].clearHover();
        }
        if (!top) return false;
        top.move(x, y);
        return true;
    },
    checkUp() {
        for (let i = 0; i < this.list.length; i++) this.list[i].up();
    },
    mouseLeave() {
        for (let i = 0; i < this.list.length; i++) this.list[i].clearHover();
    },
    wheel(x, y, step) {
        let e = this.hitTop(x, y);
        if (!e) return false;
        return e.wheel(x, y, step);
    },
    onEsc() {
        let open = this.openEntries();
        if (!open.length) return false;
        open[open.length - 1].close();
        return true;
    },
    onResize() {
        for (let i = 0; i < this.list.length; i++) {
            let w = this.list[i].win;
            if (w.open || w.positioned) w.clampPos();
        }
    }
};
