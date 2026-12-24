
const AUTO_BUCKETS = [64, 96, 128, 160, 192, 256, 320];
function artResPx() { return AppState.artRes === "auto" ? (AppState.autoPx || 128) : ART_RES[AppState.artRes]; }
function autoArtUpdate(cardW) {
    let want = AUTO_BUCKETS[AUTO_BUCKETS.length - 1];
    for (let i = 0; i < AUTO_BUCKETS.length; i++) if (AUTO_BUCKETS[i] >= cardW) { want = AUTO_BUCKETS[i]; break; }
	if (want === AppState.autoPx) { AppState.autoWant = 0; return; }
	if (!AppState.autoPx) { AppState.autoPx = want; return; }
	if (AppState.autoWant !== want) { AppState.autoWant = want; AppState.autoT = Date.now(); }
	if (Date.now() - AppState.autoT < 500) { scheduleArtRepaint(false); return; }
	AppState.autoPx = want; AppState.autoWant = 0;
	artCacheFlush(); artQueueReset();
}
function artResLabel() {
    let px = artResPx();
    return AppState.artRes + " (" + (px > 0 ? px + "px" : "full size") + ")";
}
