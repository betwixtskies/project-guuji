const SYS_MONO = "System Monospace";
const TERM_DEFAULT_FONT = "Droid Sans Mono"; // hehe luv luv luv
const TERM_FONTS = [SYS_MONO, "Consolas", TERM_DEFAULT_FONT, "Cutive Mono", "Cascadia Mono", "JetBrains Mono", "Lucida Console", "Courier New"];
const TERM_CELL_RATIO = 6 / 13;
// GDI is a fucking loser who silently substitutes missing fonts, so we ask Windows instead. ts no virus
const FontProbe = {
    _cache: {},
    _keys: ["HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion\\Fonts\\", "HKCU\\Software\\Microsoft\\Windows NT\\CurrentVersion\\Fonts\\"],
    installed(family) {
        if (!family) return false;
        if (Object.prototype.hasOwnProperty.call(this._cache, family)) return this._cache[family];
        let found = false, sh = null;
        try { sh = getShell(); } catch (e) { ErrLog.note("FontProbe.installed:220", e); }
        for (let k = 0; sh && !found && k < this._keys.length; k++) {
            for (let s = 0; !found && s < 2; s++) {
                try { sh.RegRead(this._keys[k] + family + (s ? " (OpenType)" : " (TrueType)")); found = true; } catch (e) { ErrLog.note("FontProbe.installed:223", e); }
            }
        }
        this._cache[family] = found;
        return found;
    },
    refresh() { this._cache = {}; }
};
