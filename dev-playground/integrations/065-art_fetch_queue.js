
const ART_MAX_INFLIGHT = 12;
const ART_SETTLE_MS = 40;
const ART_PUMP_DELAY_MS = 20;
const ART_PENDING_TIMEOUT_MS = 15000;
let artPumpTimer = null;

function startArtFetch(path, handle) {
    AppState.artPending.set(path, Date.now());
    try {
        utils.GetAlbumArtAsync(window.ID, handle, 0, false);
    } catch (e) { ErrLog.note("startArtFetch:4953", e);
        AppState.artPending.delete(path);
    }
}

function artQueueReset() {
    AppState.artQueue.length = 0;
    AppState.artQueued.clear();
}

function scheduleArtPump() {
    if (artPumpTimer || AppState.artQueue.length === 0) return;
    if (typeof setTimeout !== "function") { pumpArtQueue(); return; }
    artPumpTimer = setTimeout(() => { artPumpTimer = null; pumpArtQueue(); }, ART_PUMP_DELAY_MS);
}

function pumpArtQueue() {
    let now = Date.now();
    AppState.artPending.forEach((t, p) => { if (now - t > ART_PENDING_TIMEOUT_MS) AppState.artPending.delete(p); });

    if (AppState.artQueue.length === 0) return;
    if (now - AppState.lastScroll < ART_SETTLE_MS) { scheduleArtPump(); return; }

    while (AppState.artQueue.length > 0 && AppState.artPending.size < ART_MAX_INFLIGHT) {
        let job = AppState.artQueue.shift();
        AppState.artQueued.delete(job.path);
        if (AppState.artCache.has(job.path) || AppState.artPending.has(job.path)) continue;
        startArtFetch(job.path, job.handle);
    }
}

function requestArt(handle) {
    if (!handle) return null;
    let path = handle.Path;
    let entry = artCacheGet(path);
    if (entry !== undefined) { if (!entry.image && Date.now() - (entry.t || 0) > 3000) { AppState.artCacheBytes -= entry.bytes; AppState.artCache.delete(path); } else return entry.image; }
    if (AppState.offscreenRender) return null;
    if (!ArtDisk.miss.has(path) && artResPx() > 0) {
        if (ArtDisk.budget <= 0) { ArtDisk.more = true; return null; }
        ArtDisk.budget--;
        let disk = ArtDisk.load(path);
        if (disk) { artCachePut(path, disk); return disk; }
    }
    if (!AppState.artPending.has(path) && !AppState.artQueued.has(path)) {
        AppState.artQueued.add(path);
        AppState.artQueue.push({ path: path, handle: handle });
    }
    return null;
}

function requestNowPlayingArt(handle) {
    let path = handle.Path;
    if (AppState.artPath === path && AppState.art) return;
    if (AppState.artPath !== path) dropNowArt();
    AppState.artPath = path;
    if (!AppState.artPending.has(path)) startArtFetch(path, handle);
}

let artRepaintTimer = null;
let _artNeedsRight = false;
function scheduleArtRepaint(npChanged) {
    if (npChanged) _artNeedsRight = true;
    if (typeof setTimeout !== "function") { Paint.all(); return; }
    if (artRepaintTimer) return;
    artRepaintTimer = setTimeout(() => {
        artRepaintTimer = null;
        if (_artNeedsRight && BgArt.enabled) { _artNeedsRight = false; Paint.all(); return; }
        let c = mainApp.center; Paint.rect(c.x, 0, c.w, AppState.h);
        if (_artNeedsRight) { _artNeedsRight = false; let r = mainApp.right; Paint.rect(r.x, 0, r.w, AppState.h); }
    }, 60);
}
