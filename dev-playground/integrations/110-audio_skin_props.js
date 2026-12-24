
const AUDIO_EXTS = ["mp3","flac","ogg","opus","m4a","aac","wav","wma","ape","wv","alac","aiff","aif","mpc","mka","dsf","dff","tta"];
const SKIN_PROPS = ["Helper.Enabled","Helper.Setup","Helper.Hidden","Helper.Default","Session.Max","Theme.Mode","Ui.AA","View.Mode","Hotkeys.Cfg","Art.Res","Cache.MaxBytes","Text.Scales","Text.Auto","Theme.Custom","Playlist.Locks","LSV.Seen","Art1.Cfg","Art2.Cfg","Art3.Cfg","Art3.Path",
    "Term.Opacity","Term.History","Term.DrawerDock","Term.DrawerSecs","Term.DrawerAnim","Ui.GridHint","Host.Force","Render.Mode","Term.Aliases","Txt.Anim","Text.Quality","Dsp.Map","Su.ProtEdit","Su.Resume","F2k.Env","Perm.Grants","Playlist.Files","Radio.Stations","Log.Cfg","Ascii.Cfg",
    "Profiles.List","Neo.Live","Mem.Cfg","Preload.Auto","BgArt.Cfg","Scroll.Cfg", "Game.Cfg","Ui.Fps","Lyrics.Auto","Lyrics.Lead","Bottom.Mode","Bottom.Strip","Sort.Col","Sort.Asc","Editor.Cfg",
    "Yemk.LibPin", "Xsh.Hosts","Xsh.BridgePin","Upnp.Devices","Upnp.Current","F2k.Servers","Tunnel.Cfg","Pkg.Cfg","Spectrum.Path","Audio.Target","Sleep.End","Mute.Vol","Layout.Cfg","DspPanel.Cfg","Shortcuts.Cfg","Dsp.Items","Spectrum.Pin","Spectrum.Auto","Spectrum.Look","Con.Hook","Honeypot.On","Lrc.Note","Game.Mode","Game.Auto","Bio.Auto", "Ident.Mask"];
const RESET_FLAGS = {
    s: "skin", skin: "skin",
    p: "profiles", profiles: "profiles",
    d: "directories", directories: "directories", dirs: "directories",
    P: "permissions", permissions: "permissions", perms: "permissions",
    r: "radio", radio: "radio",
    f: "favourites", favourites: "favourites", favorites: "favourites", favs: "favourites",
    l: "locks", locks: "locks",
    c: "cache", cache: "cache",
    D: "dsp", dsp: "dsp",
    g: "logs", logs: "logs",
    H: "history", history: "history",
    m: "misc", misc: "misc", settings: "misc",
    A: "all", a: "all", all: "all", everything: "all"
};
const RESET_ACTIONS = {
    skin: { info: "theme, colours, text sizes, ascii, f2k-art1/2/3, terminal opacity, text quality, animations, fps, scroll feel, tabs/sort, bottom panel",
        run() {
            AppState.themeMode = "Dark"; window.SetProperty("Theme.Mode", "Dark");
            AutoAccent.on = false; AutoAccent.hsl = null; AutoAccent.save();
            ThemeCustom.reset("Light"); ThemeCustom.reset("Dark");
            AppState.colors = THEMES.Dark;
            TextScale.reset();
            TextScale.autoOn = true;
            window.SetProperty("Text.Auto", true);
            AsciiCfg.reset(); syncAsciiTimer();
            Art1.clear(); Art2.clear();
            { let od = AppState.defaultArt; AppState.defaultArt = null; AppState.defaultArtPath = ""; window.SetProperty("Art3.Path", ""); if (od) { try { od.Dispose(); } catch (e) { ErrLog.note("RESET_ACTIONS.run:17321", e); } } }
            Art3.mode = "fill"; Art3.opacity = 1; Art3.save();
            BgArt.reset();
            AppState.termOpacity = 0.94; window.SetProperty("Term.Opacity", 0.94); invalidateTermBackdrop();
            TextQ.mode = "sharp"; TextQ.save(); TextQ.changed(); Marquee.flush();
            TxtAnim.on = true; TxtAnim.speed = 1; TxtAnim.save();
            NeoLive.on = true; NeoLive.save(); syncNeoLiveTimer();
            UiFps.set(60); ScrollCfg.reset();
            AppState.viewMode = 2; window.SetProperty("View.Mode", 2);
            mainApp.center.drillStack = []; mainApp.center.resetSort();
            mainApp.left.bottomMode = "info"; window.SetProperty("Bottom.Mode", "info"); mainApp.left.setStrip(true); LayoutMgr.reset(); if (mainApp.shortcutPanel) mainApp.shortcutPanel.reset();
        } },
    profiles: { info: "all saved profiles (profile --save ...)",
        run() { Profiles.list = []; Profiles.save(); } },
    directories: { info: "$HOME / $PREFIX / $TMPDIR / $PATH, shell folder, playlist file links",
        run() {
            F2kEnv.reset();
            AppState.shellCwd = ""; AppState.shellPrev = ""; AppState.lsFolder = false;
            PlaylistFiles.map = {}; PlaylistFiles.save();
            F2kEnv.initDirs();
        } },
    permissions: { info: "folder grants from yemk-setup-storage (only the private zone stays allowed)",
        run() { Perm.grants = []; Perm.save(); } },
    radio: { info: "saved radio stations",
        run() { Radio.save([]); } },
    favourites: { info: "EMPTIES your <3 favourites list (the songs themselves are not touched)",
        run() { let i = findPlaylistIndex(FAV_NAME); if (i >= 0) plman.ClearPlaylist(i); } },
    locks: { info: "padlocks you put on playlists (Library Selection Viewer stays locked)",
        run() { PlaylistLocks.names.clear(); PlaylistLocks.save(); } },
    cache: { info: "album art cache, cache size limit, albumres",
        run() {
            AppState.artRes = "medium"; window.SetProperty("Art.Res", "medium");
            AppState.artCacheMax = ART_CACHE_DEFAULT_BYTES; window.SetProperty("Cache.MaxBytes", ART_CACHE_DEFAULT_BYTES);
            artCacheFlush(); AppState.artPending.clear(); artQueueReset();
            dropNowArt(); AppState.artPath = "";
            mainApp.right.updateMetadata();
        } },
    dsp: { info: "dsp menu paths, spectrum path, audio target notes",
        run() { DspMap.reset(); window.SetProperty("Dsp.Items", ""); window.SetProperty("Spectrum.Path", ""); window.SetProperty("Audio.Target", "{}"); } },
    logs: { info: "terminal buffer + log file limits (logbuf)",
        run() { LogCfg.reset(); } },
    misc: { info: "all other saved skin settings (e.g. lyrics, editor, ssh hosts, upnp, tunnel, packages, memory, aliases, hotkeys, game mode)",
        run() {
            ["Lyrics.Auto","Editor.Cfg","Xsh.Hosts","Xsh.BridgePin","Game.Cfg","Yemk.LibPin", "Upnp.Devices","Upnp.Current","Tunnel.Cfg","Pkg.Cfg","Mem.Cfg","Term.Aliases","Term.DrawerDock","Term.DrawerSecs","Term.DrawerAnim","Ui.GridHint","Preload.Auto","F2k.Servers","Sleep.End","Mute.Vol","Hotkeys.Cfg","Con.Hook","Honeypot.On","Lrc.Note","Lyrics.Lead","Game.Mode","Game.Auto","Bio.Auto", "Ident.Mask"]
                .forEach(k => { try { window.SetProperty(k, null); } catch (e) { ErrLog.note("RESET_ACTIONS.run:17365", e); } });
            Hotkeys.list = [];
            ConHook.on = false; applyConHook();
            LrcNote.panel = LrcNote.fcon = LrcNote.skin = LrcNote.term = LrcNote.hidden = false;
            Lyrics.lead = 35;
            GameMode.manual = false; GameMode.auto = false; GameMode.autoHit = false; GameMode.ignore = false; GameMode.syncAuto(); GameMode.refresh();
            if (AppState.sleepTimer) { clearTimeout(AppState.sleepTimer); AppState.sleepTimer = null; }
            AppState.sleepEnd = 0; AppState.muteVol = undefined;
            Pkg.cfg = null; Pkg.index = null;
            AliasCfg.map = {}; Lyrics.auto = false; Bio.auto = false; Preload.autoOn = true; MemCfg.apply("normal"); MemCfg.sync();
        } },
    history: { info: "command history (up/down)",
        run() { AppState.terminalCmdHistory = []; saveCmdHistory(); } }
};
