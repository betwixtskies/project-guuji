// ===================================================================================================
// Project Guuji Release 1.0.1
// Target: JSplitter 4.4.4 (x32/x64, GDI+ or Direct2D) and Spider Monkey Panel v1.6.1 (x32, GDI+)
// Resolution: Responsive (Target 1366x768 and 1920x1080)
//
// Patch updates:
// - new ui fix
// - libpin added
// - le shortcuts
// - minor bug fixes
// - added more bugs to fix later
// - h 
// - additional bash scripting stuff (i searched)
// - it just works and it's a fucking miracle
// ====================================================================================================

const ErrLog = {
    total: 0, counts: {},
    note(tag, e) {
        try {
            let msg = (e && e.message) || String(e);
            this.total++;
            this.counts[tag] = (this.counts[tag] || 0) + 1;
            if (this.counts[tag] === 1) LogFile.append("[err] " + tag + ": " + msg);
        } catch (x) {}
    },
    sites() { return Object.keys(this.counts).length; }
};


function safeCall(fn) { // might be deprecated so i moved it up here just in case
    try {
        fn();
    } catch (e) { ErrLog.note("safeCall:35", e);
        console.log("SMP Script Error: " + e.message);
    }
}
