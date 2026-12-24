
class Slider {
    constructor(x, y, w, h) {
        this.x = x; this.y = y; this.w = w; this.h = h;
        this.drag = false;
        this.hover = false;
        this.val = 0;
    }
    updateValFromPlayback() {
        if (!this.drag) {
            this.val = fb.PlaybackLength > 0 ? fb.PlaybackTime / fb.PlaybackLength : 0;
        }
    }
    draw(gr) {
        this.updateValFromPlayback();
        let c = AppState.colors;
        let by = this.y + this.h / 2 - 2;
        gr.FillSolidRect(this.x, by, this.w, 4, c.border);
        gr.FillSolidRect(this.x, by, this.w * this.val, 4, c.accent);
        if (this.hover || this.drag) {
            gr.FillSolidRect(this.x + (this.w * this.val) - 4, this.y + this.h / 2 - 6, 8, 12, c.text);
        }
    }
    setValFromMouse(x) {
        let v = this.w > 0 ? (x - this.x) / this.w : 0;
        this.val = Math.max(0, Math.min(1, v));
        Paint.rect(this.x - 10, this.y - 10, this.w + 20, this.h + 20);
    }
    checkMove(x, y) {
        this.hover = pointInRect(x, y, this.x, this.y - 5, this.w, this.h + 10);
        if (this.drag) this.setValFromMouse(x);
        return this.hover || this.drag;
    }
    checkDown(x, y) {
        if (pointInRect(x, y, this.x, this.y - 5, this.w, this.h + 10)) {
            this.drag = true;
            this.setValFromMouse(x);
            return true;
        }
        return false;
    }
    checkUp() {
        let was = this.drag;
        this.drag = false;
        if (was && fb.PlaybackLength > 0) fb.PlaybackTime = fb.PlaybackLength * this.val;
        return was;
    }
}
