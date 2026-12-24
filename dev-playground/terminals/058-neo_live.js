
const NEO_LIVE_KEYS = ["Theme", "Playlists", "Active Playlist", "Songs", "Album Art", "Art Cache", "Render", "Playing", "Uptime"];
const NeoLive = {
    on: true, gen: 0, t: 0, map: {},
    load() { try { this.on = !!window.GetProperty("Neo.Live", true); } catch (e) { ErrLog.note("NeoLive.load:4438", e); } },
    save() { try { window.SetProperty("Neo.Live", this.on); } catch (e) { ErrLog.note("NeoLive.save:4439", e); } },
    value(k) {
        let now = Date.now();
        if (now - this.t > 900) {
            this.t = now; this.map = {};
            try { neofetchInfoRows("").forEach(r => { if (r.label) this.map[r.label.trim()] = r.value; }); } catch (e) { ErrLog.note("NeoLive.value:4444", e); }
        }
        return hasOwn(this.map, k) ? this.map[k] : null;
    },
    keepGen(gen, fn) {
        let g = this.gen, out = fn();
        this.gen = g;
        if (gen !== undefined) out.forEach(e => { if (e && typeof e === "object" && e.neo) e.gen = gen; });
        return out;
    },
    newestGen(list) {
        let g;
        for (let i = 0; i < list.length; i++) { let e = list[i]; if (e && typeof e === "object" && e.neo && e.gen !== undefined && (g === undefined || e.gen > g)) g = e.gen; }
        return g;
    },
    apply(e, newest) {
        let g = newest === undefined ? this.gen : newest;
        if (!this.on || e.gen !== g || !e.label || e.noLive) return;
        let k = e.label.trim();
        if (NEO_LIVE_KEYS.indexOf(k) < 0) return;
        let v = this.value(k);
        if (v === null || v === e.value) return;
        let old = String(e.value), at = String(e.text).lastIndexOf(old);
        if (at < 0) { e.value = v; return; }
        e.text = e.text.slice(0, at) + v + e.text.slice(at + old.length);
        e.value = v;
    }
};
NeoLive.load();
