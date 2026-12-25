# Project Guuji

A terminal-driven, customisable interface for foobar2000, built as a Spider Monkey Panel script.

**Starting UI**
<img width="1536" height="815" alt="image" src="https://github.com/user-attachments/assets/c66ba69b-1fa6-44a6-a8b2-be8d9a8b3c9a" />

**User-configured UI**
<img width="1536" height="816" alt="image" src="https://github.com/user-attachments/assets/e4f42b7e-1e17-46e0-94f3-a34059f258f7" />

**Terminal**
<img width="1535" height="815" alt="image" src="https://github.com/user-attachments/assets/8639ded3-c67b-4093-a7c7-508541623319" />

**User-configured Terminal**
<img width="1536" height="812" alt="image" src="https://github.com/user-attachments/assets/e990a5cd-7253-4b0e-a00e-5660ab38622b" />


**Version:** 1.0.1

This is a passion project done by someone who simply loves the Guuji, not a professional developer. Some comments are unfortunately unfiltered, which might serve as my markers. Expect rough edges, and please read the source before you run it.

> [!NOTE]
> Some features are still broken, such as `f2k-art2`'s dragimg function. One is simply terrible when it comes to UI. Broken features will be fixed soon.

## Requirements

* foobar2000
* Recommended: JSplitter 4.4.4 (x32 or x64, GDI+ or Direct2D)
* Fallback: Spider Monkey Panel v1.6.1 (x32, GDI+)
* Windows 10 and above (recommended)

Wine is not supported. The layout is responsive for JSplitter x64, tested at 1366×768 and 1920×1080.

## Installation

1. Install the requirements above.
2. Add a script panel to your foobar2000 layout. You can add more later if you need them.
3. Load `one-paste.js` as the panel's script (memory/disk, file in disk recommended for easier updates). It is in the `project-guuji` folder, or just copy the code from the GitHub repo's file.

## Safety

> [!NOTE]
> The terminal runs commands with your Windows account's permissions. Some commands change or delete files, and there is an admin mode. Only run commands you understand. `honeypot.ps1` is a leftover, deprecated feature. One has integrated it already with some `.ps1` files that need it. `xsh` is an external shell mode (e.g., MSYS2 / Bash) provided by f2kbridge.exe.

> [!WARNING]
> This script does not have full Bash implementation. It is best to use `xsh` if one wishes to use this for development (even then, it's experimental; some pastes might be broken).

> [!CAUTION]
> File servers provided are NOT well-hardened outside local use. If one wishes to share music files safely; please use FileZilla Server.

## Features

* Terminal: a built-in shell for controlling the player, with commands for playback, playlists, art, and settings. Opacity is adjustable, and the terminal is drawn over the live UI.
* Art panels: an image or GIF slot with zoom, opacity, and blend modes. Right-click the panel to choose, hide, or remove an image. The Art1 panel can host lyrics.
* Song list: sorted by Title by default. Click a column header to change the sort, and right-click the header to show or hide columns.
* Notifications: short messages appear at the bottom of the left panel. Each one has a progress bar and a close button, and it disappears automatically after a few seconds.
* Playlists and library: playlist manager with locks, a queue ("Up Next"), and a "favourites" playlist.
* Lyrics and spectrum: LRC support. Spectrum can be downloaded.

## Keyboard shortcuts

* `Ctrl+L`: toggle the layout window
* `Ctrl+1` to `Ctrl+9`: switch terminal tabs
* `Ctrl` + mouse wheel: zoom the terminal pane under the cursor
* `Ctrl+C` in the terminal: stop the running line
* `Esc`: close the open window

## Quick start

Type `help` in the terminal to see the available commands.

## Network features (optional)

The script can share your music folder with other devices:

* `serve`: an HTTP server
* `ftpd`: a read-only FTP server
* Remote controls for yemk-api
* `yemk-pkg` package manager

Nothing runs until you start it. By default, servers only accept connections from this PC (`127.0.0.1`). Use `--lan` or `--bind=IP` only if you want other devices to connect, and always set a password first. `killservers` stops all of them.

The optional Cloudflare tunnel (`tunnel`) needs `cloudflared` installed.

## Settings and folders

The script keeps five folder settings. One needn't change any to get started.

| Setting | What it's for | Default |
|---|---|---|
| `HOME` | Main folder for playlists and your `.bashrc` file | `%USERPROFILE%\Music\YEMK` |
| `MUSIC` | Your music folder | `%USERPROFILE%\Music` |
| `PREFIX` | Where the script keeps its own files | `f2k` folder inside foobar2000's profile folder |
| `TMPDIR` | Temporary files | `PREFIX\tmp` |
| `PATH` | Folders searched when the script looks for a playlist file by name, separated by `;` | `HOME\playlists`, `PREFIX\share\playlists`, `PREFIX\bin` |

* Only the settings you change are saved, and they are stored in foobar2000.
* A setting can point to another one. Write `$PREFIX` or `${PREFIX}`, and `~` means `HOME`.
* When the script starts, it creates the folders it needs under `PREFIX` and `HOME`.
* Logs go to `PREFIX\var\log`. Session and playlist backups go to `PREFIX\var`.
* The script also writes temporary files and a small art cache to the profile folder, and deletes them when they are no longer needed.
* Nothing is sent anywhere unless you start a server or tunnel yourself.

## Project structure

* `one-paste.js`: the built script. Load this in Spider Monkey Panel. Don't edit it by hand, because the next build overwrites it.
* `build.py`: joins the modules into `one-paste.js`. It sits in the `Project Guuji` folder, next to `one-paste.js`. Feel free to use.
* `dev-playground/`: the source code, split into `UI/`, `terminals/`, `integrations/` and `misc/`. Each file is named `NNN-name.js`. The number sets the load order, so keep it unique.

To make a change, edit the files in `dev-playground/`, then run these commands from the `Project Guuji` folder:

* `python build.py`: rebuilds `one-paste.js`.
* `python build.py --check`: tells you whether `one-paste.js` is out of date.

See the companion repository, [project-guuji-components](https://github.com/betwixtskies/project-guuji-components), for optional packages.

## Changelog

### 1.0.1

- fixed pathing for updates

## Licence

MIT Licence.
