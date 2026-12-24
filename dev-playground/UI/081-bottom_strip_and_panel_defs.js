
const BOTTOM_MODES = ["info", "lyrics", "spectrum", "none"];
const BOTTOM_STRIP = [
    { id: "info", label: "INFO" }, { id: "lyrics", label: "LRC" }, { id: "art", label: "ART" }
];

// MOVING THSI SHIT OUT OF CRAMMING PRODUCTION SUCKS HOLY SHIIIIIIIIIIIIIIIIIIIIIIT LET'S GOOO FINALLY
const PANEL_DEFS = {
    playlists:  { label: "Playlist Manager",  col: 0, order: 0, visible: true,  float: false, sizeMode: "flex",   weight: 0.50, pxH: 300, minH: 110, mode: "normal", modes: ["normal", "compact", "minimal"], fx: 0.01, fy: 0.01, fw: 0.23, fh: 0.48 },
    slot1:      { label: "Utility / Art1",    col: 0, order: 1, visible: true,  float: false, sizeMode: "flex",   weight: 0.50, pxH: 300, minH: 110, mode: "info",   modes: ["info", "lyrics", "spectrum", "none"], fx: 0.01, fy: 0.51, fw: 0.23, fh: 0.47 },
    tabs:       { label: "View Tabs",         col: 1, order: 0, visible: true,  float: false, sizeMode: "auto",   weight: 0.10, pxH: 36,  minH: 26,  mode: "normal", modes: ["normal", "compact", "always"], fx: 0.25, fy: 0.01, fw: 0.46, fh: 0.06 },
    browser:    { label: "Library / Tracks",  col: 1, order: 1, visible: true,  float: false, sizeMode: "flex",   weight: 1.00, pxH: 480, minH: 120, mode: "auto",   modes: ["auto", "artists", "albums", "songs"], fx: 0.25, fy: 0.08, fw: 0.46, fh: 0.83 },
    search:     { label: "Search Bar",        col: 1, order: 2, visible: true,  float: false, sizeMode: "auto",   weight: 0.10, pxH: 32,  minH: 26,  mode: "normal", modes: ["normal", "compact"], fx: 0.25, fy: 0.93, fw: 0.46, fh: 0.06 },
    albumart:   { label: "Album Art",         col: 2, order: 0, visible: true,  float: false, sizeMode: "square", weight: 0.55, pxH: 280, minH: 48,  mode: "square", modes: ["square", "fill", "circle"], fx: 0.73, fy: 0.01, fw: 0.26, fh: 0.45 },
    nowplaying: { label: "Now Playing",       col: 2, order: 1, visible: true,  float: false, sizeMode: "flex",   weight: 1.00, pxH: 300, minH: 140,  mode: "full",   modes: ["full", "compact", "controls"], fx: 0.73, fy: 0.48, fw: 0.26, fh: 0.43 },
    quickbar:   { label: "Quick Actions",     col: 2, order: 2, visible: true,  float: false, sizeMode: "auto",   weight: 0.10, pxH: 38,  minH: 28,  mode: "7btn", modes: ["5btn", "6btn", "7btn", "compact"], fx: 0.73, fy: 0.93, fw: 0.26, fh: 0.06 },
    dsp:        { label: "DSP Section",      col: 0, order: 2, visible: false, float: false, sizeMode: "flex",   weight: 0.45, pxH: 150, minH: 60,  mode: "grid",   modes: ["grid", "compact"], fx: 0.04, fy: 0.55, fw: 0.26, fh: 0.30 },
    shortcuts:  { label: "Shortcuts",        col: 0, order: 3, visible: false, float: false, sizeMode: "flex",   weight: 0.45, pxH: 150, minH: 60,  mode: "grid",   modes: ["grid", "compact"], fx: 0.04, fy: 0.30, fw: 0.26, fh: 0.30 },
    details:    { label: "Track Details",    col: 2, order: 3, visible: false, float: false, sizeMode: "flex",   weight: 0.90, pxH: 260, minH: 90,  mode: "all",    modes: ["all", "tags", "technical", "file"], fx: 0.60, fy: 0.12, fw: 0.30, fh: 0.60 },
    spectrum:   { label: "Spectrum",          col: 2, order: 2, visible: false, float: false, sizeMode: "px",     weight: 0.35, pxH: 110, minH: 56,  mode: "bars",   modes: ["bars", "mirror", "wave", "peaks"], fx: 0.35, fy: 0.72, fw: 0.32, fh: 0.20 },
    art2:       { label: "Art2 Showcase",     col: 0, order: 3, visible: false, float: true,  sizeMode: "flex",   weight: 0.50, pxH: 220, minH: 80,  mode: "fit",    modes: ["fit", "fill", "center", "tile"], fx: 0.04, fy: 0.55, fw: 0.24, fh: 0.38 },
    bio:        { label: "Artist Bio",        col: 2, order: 3, visible: false, float: false, sizeMode: "flex",   weight: 0.90, pxH: 260, minH: 90,  mode: "full",   modes: ["full", "compact"], fx: 0.60, fy: 0.12, fw: 0.30, fh: 0.50 },
    radio:      { label: "Radio",          col: 2, order: 3, visible: false, float: false, sizeMode: "flex", weight: 0.90, pxH: 260, minH: 90, mode: "list", modes: ["list", "compact"], fx: 0.60, fy: 0.12, fw: 0.30, fh: 0.60 },
};
const PANEL_IDS = Object.keys(PANEL_DEFS);
