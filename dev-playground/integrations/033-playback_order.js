
function nextPlaybackOrder(order) {
    if (order === 0) return 1;
    if (order === 1) return 2;
    if (order === 2) return 4;
    return 0;
}
function loopButtonText(order) {
    if (order === 1) return ICONS.repeat + "P";
    if (order === 2) return ICONS.repeat + "1";
    if (order >= 3) return ICONS.shuffle;
    return ICONS.repeat;
}

const ORDER_MENU_NAMES = ["Default", "Repeat (playlist)", "Repeat (track)", "Random",
                          "Shuffle (tracks)", "Shuffle (albums)", "Shuffle (folders)"];
let _orderShadow = 0;

function getPlaybackOrder() {
    try { if (typeof plman.PlaybackOrder === "number") return plman.PlaybackOrder; } catch (e) { ErrLog.note("getPlaybackOrder:2558", e); }
    try { if (typeof fb.PlaybackOrder === "number") return fb.PlaybackOrder; } catch (e) { ErrLog.note("getPlaybackOrder:2559", e); }
    return _orderShadow;
}
function setPlaybackOrder(order) {
    _orderShadow = order;
    try { if (typeof plman.PlaybackOrder === "number") { plman.PlaybackOrder = order; return; } } catch (e) { ErrLog.note("setPlaybackOrder:2564", e); }
    try { if (typeof fb.PlaybackOrder === "number") { fb.PlaybackOrder = order; return; } } catch (e) { ErrLog.note("setPlaybackOrder:2565", e); }
    try { fb.RunMainMenuCommand("Playback/Order/" + ORDER_MENU_NAMES[order]); } catch (e) { ErrLog.note("setPlaybackOrder:2566", e); }
}
