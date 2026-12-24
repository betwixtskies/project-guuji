
function makeThumb(image) {
    if (!image) return null;
    let px = artResPx();
    if (px <= 0) return image;
    try {
        let s = Math.min(image.Width, image.Height);
        let size = Math.max(1, Math.min(px, s));
        let sx = (image.Width - s) / 2, sy = (image.Height - s) / 2;
        let t = R.CreateImage(size, size);
        let g = t.GetGraphics();
        if (typeof g.SetInterpolationMode === "function") g.SetInterpolationMode(7);
        g.DrawImage(image, 0, 0, size, size, sx, sy, s, s, 0, 255);
        t.ReleaseGraphics(g);
        return t;
    } catch (e) { ErrLog.note("makeThumb:4569", e);
        return image;
    }
}

function estimateArtBytes(image) {
    if (!image) return 256;
    return Math.max(1, image.Width * image.Height * 4);
}

function artCacheGet(path) {
    let entry = AppState.artCache.get(path);
    if (entry === undefined) return undefined;
    AppState.artCache.delete(path);
    AppState.artCache.set(path, entry);
    return entry;
}

function artCacheTrim() {
    let dropped = 0;
    let cap = GameMode.cacheLimit(AppState.artCacheMax);
    while (AppState.artCacheBytes > cap && AppState.artCache.size > 1) {
        let oldestKey = AppState.artCache.keys().next().value;
        let oldest = AppState.artCache.get(oldestKey);
        AppState.artCacheBytes -= oldest.bytes;
        AppState.artCache.delete(oldestKey);
            if (MemCfg.disposeEvicted) disposeImg(oldest.image);
        dropped++;
    }
    return dropped;
}

function artCachePut(path, thumb) {
    let existing = AppState.artCache.get(path);
          if (existing) { AppState.artCacheBytes -= existing.bytes; if (MemCfg.disposeEvicted) disposeImg(existing.image); }
    let bytes = estimateArtBytes(thumb);
    AppState.artCache.set(path, { image: thumb, bytes: bytes, t: Date.now() });
    AppState.artCacheBytes += bytes;
    artCacheTrim();
}

function disposeImg(img) {
    if (!img || img === AppState.art || img === AppState.defaultArt) return;
    try { if (typeof img.Dispose === "function") img.Dispose(); } catch (e) { ErrLog.note("disposeImg:4612", e); }
}
function dropNowArt() {
    let a = AppState.art;
    AppState.art = null;
    try { BgArt.invalidate(); } catch (e) { ErrLog.note("dropNowArt:4617", e); }
    if (!a) return;
    let inCache = false;
    AppState.artCache.forEach(v => { if (v.image === a) inCache = true; });
    if (inCache) return;
    try { if (typeof a.Dispose === "function") a.Dispose(); } catch (e) { ErrLog.note("dropNowArt:4622", e); }
}
function artCacheFlush() {
    try { ArtDisk.miss.clear(); } catch (e) { ErrLog.note("artCacheFlush:4625", e); }
    AppState.artCache.forEach(v => disposeImg(v.image));
    AppState.artCache.clear();
    AppState.artCacheBytes = 0;
}
