
// some more coreutils?
const FS_DIRECT = ["cat", "mkdir", "rmdir", "rm", "cp", "mv", "touch", "stat", "head", "tail", "find", "du", "base64", "md5", "sha1", "sha256", "md5sum", "sha1sum", "sha256sum"];
const FS_PATHLIKE = /^(\/|~|\$|[A-Za-z]:|\\\\|\.{1,2}([\\\/]|$))/;

function redactCmd(s) { return String(s).replace(/(--(?:pass(?:word)?|token|header|data)(?:=|\s+))("[^"]*"|'[^']*'|\S+)/gi, "$1****").replace(/\b([A-Za-z_]*(?:PASS|PWD|PW|TOKEN|SECRET|KEY)[A-Za-z_0-9]*=)("[^"]*"|'[^']*'|\S+)/gi, "$1****"); }
