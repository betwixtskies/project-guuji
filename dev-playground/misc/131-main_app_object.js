let mainApp = new App();
try { AppState.servers = JSON.parse(window.GetProperty("F2k.Servers", "{}")) || {}; } catch (e) { ErrLog.note("top:29738", e); AppState.servers = {}; }
try {
    ["serve", "ftpd"].forEach(k => {
        if (!AppState.servers[k]) return;
        mainApp.terminal.serverRunningAsync(k, (pid) => {
            if (!pid) { delete AppState.servers[k]; try { window.SetProperty("F2k.Servers", serversNoPass(AppState.servers)); } catch (e) { ErrLog.note("top:29743", e); } }
        });
    });
} catch (e) { ErrLog.note("top:29746", e); }
PlaylistLocks.prune();
ensureProtectedPlaylist();
try { F2kEnv.initDirs(); } catch (e) { ErrLog.note("top:29749", e); }
try { ensureFavPlaylist(); } catch (e) { ErrLog.note("top:29750", e); }
try { PlaylistBackup.daily(); } catch (e) { ErrLog.note("top:29751", e); }
try { QueueMgr.init(); } catch (e) { ErrLog.note("top:29752", e); }
BgArt.load();
Art3.load();
Hotkeys.load();
SuTools.load();
AutoAccent.load(); ThemeCustom.load();
ThemeCustom.apply();
loadDefaultArt();
art1Restore();
Art2.restore();
try { Lyrics.load(); } catch (e) { ErrLog.note("top:29762", e); }
try { Bio.load(); } catch (e) { ErrLog.note("top:29763", e); }
ConHook.load(); applyConHook();
try { GameMode.syncAuto(); if (GameMode.holds("spectrum") && SpectrumFeeder.running()) SpectrumFeeder.kill(); } catch (e) { ErrLog.note("top:29765", e); }
try { YemkApi.resume(); } catch (e) { ErrLog.note("top:29766", e); }
try { let _se = Number(window.GetProperty("Sleep.End", 0)); if (_se > Date.now() && typeof setTimeout === "function") { AppState.sleepEnd = _se; AppState.sleepTimer = setTimeout(() => { AppState.sleepTimer = null; AppState.sleepEnd = 0; try { window.SetProperty("Sleep.End", 0); fb.Stop(); } catch (e) { ErrLog.note("top:29767", e); } pushTermLine("[sleep] timer finished: playback stopped."); if (mainApp && mainApp.terminal) mainApp.terminal.trimLogs(); Paint.all(); }, _se - Date.now()); } } catch (e) { ErrLog.note("top:29767", e); }
try { if (typeof setTimeout === "function") setTimeout(() => { try { Preload.autoStart(); } catch (e) { ErrLog.note("top:29768", e); } }, 8000); } catch (e) { ErrLog.note("top:29768", e); }
try { runCmdCaptureAsync("ipconfig", t => { mainApp.terminal._ipText = t; }); } catch (e) { ErrLog.note("top:29769", e); }
try {
    let _sr = Number(window.GetProperty("Su.Resume", 0));
    if (_sr) window.SetProperty("Su.Resume", null);
    if (_sr && Date.now() - _sr < 300000) {
        runCmdCaptureAsync("whoami /groups", t => {
            if (/S-1-16-12288/.test(t)) {
                Root.enter(); Root.admin = true;
                mainApp.terminal.log("[OK] Restarted as Administrator: root mode is back on (~ #).");
                Paint.all();
            }
        }, 15000);
    } else if (UiHint.ok()) {
        Root.enter();
        runCmdCaptureAsync("whoami /groups", t => {
            Root.admin = /S-1-16-12288/.test(t);
            Paint.all();
        }, 15000);
    }
} catch (e) { ErrLog.note("top:29788", e); }
try { RadioNet.loadCached(); } catch (e) { ErrLog.note("top:radio", e); }

// if you ever want to test performance issues, check this mini tool out
// set const PERF to true if you need to diagnose stuff
const PERF = false;
var _pp = { L: 0, C: 0, R: 0 };
let _pf = { n: 0, sum: 0, max: 0 };
