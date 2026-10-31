# TIME.gantt principles

GANTT ("Gan't Do It!") is the hierarchical WBS editor APK.audio plans itself in: a tree of roots,
parents, children and siblings drawn as a grid on the left and bars on the right. Plain ES modules,
no build, plus a small Python server that writes projects back. Ecosystem rules are in the
monorepo's `Documentation/🏛Philosophy/`; this page names what this app keeps.

## The rules it keeps

1. **A name, never a path.** A project or narrative is a bare file name. The client refuses a
   separator in `?project=` (`selectedProjectFromUrl`, `js/utils/persistence.js:128`), in a
   narrative id (`:74`) and before a PUT (`putToServer`, `js/file/system.js`). The server checks
   again (`PROJECT_NAME`, `server.py:31`) and confirms the resolved file sits in the served folder
   (`server.py:83`).
2. **Never write something that is not a project.** The server refuses a body that is not JSON,
   caps it at 32 MB, and writes through a temp file, `fsync` and `os.replace`
   (`server.py:94`–`:95`), so a failed save leaves the previous file whole.
3. **Saves go where git can see them.** File › Save PUTs to the server that served the page, so
   the file in the folder changes, not a download (`js/file/system.js`, `putToServer`).
4. **A generated file is owned by nobody.** `APK.audio.json` is written by
   `.apk.scripts/build_timeline_project.py`, gitignored, and listed in `GENERATED_PROJECTS`
   (`js/utils/projectKind.js:33`); Save over it is refused (`js/file/save.js:25`) and the sandbox
   is where to rehearse.
5. **The shell and the app agree on the open project — through one published module.**
   `project-format.js` owns the selection, the autosave key, the tree walk and the format version;
   every reader (PROJECTS, the OS strip) loads that file rather than spelling a key or walking
   `roots‖parents‖children‖siblings` itself. The sandbox never claims the shell
   (`writeSelection` refuses it; `mayClaimShell`). Only the GANTT deletes its own autosave, and only
   after asking (`?discard=autosave`).
   *Why the transport is still same-origin localStorage, not a bus topic:* the published static
   site has no server and no broker, and every reader is a window on the one origin. The contract
   is the module and its version, not the storage; moving the transport later changes one file.
8. **The file format is versioned.** `project.schema.json` (`formatVersion` 1) is the shape;
   saves stamp it; a reader meeting a newer version refuses it by name; `npm test` validates every
   project against the schema and keeps `projects.json` current.
9. **A write server listens on loopback.** `server.py` accepts unauthenticated PUTs, so it binds
   127.0.0.1 unless `--host`/`GANTT_HOST` opts in.
6. **Say what failed; never look broken while working.** With no `APK.audio.json` the tracked
   `sample.json` opens (`FALLBACK_PROJECT`, `js/utils/persistence.js:154`) and the title bar names
   `BUILD_COMMAND` (`:158`); an autosave that hits the storage quota says so on the status bar.
7. **Heavy tree work is off the main thread.** Flattening and refreshing the tree run in
   `js/worker.js`, started by `js/core/clientWorker.js:14`.

## Where it breaks them

- **In the deployed stack a save is the node's, not the repository's** (owner decision 2026-10-30,
  LOOSE-time-gantt-file-save-cannot). The page comes from read-only web-static, but a save goes
  to the OS API through Portal-Gateway (`PODS/POD.THIN/WEB.Traffic-Router/SRC/Caddyfile`,
  `@overlay_writes`/`@overlay_reads`, behind the bench credential). Storage-Portal :8080
  (`PODS/POD.database/DATABASE.server.SQL/SRC/nginx.conf`) has no credential, so it reads project
  files from the OS API but refuses a PUT with 403 and the editor offers Save As. Its `do_PUT`
  (`PODS/POD.THIN/WEB.OsApi/SRC/server.py`) writes into the `apkaudio_os-gantt` volume, and a GET of
  `<name>.json` is read from there first, falling back to the shipped copy — so a save survives a
  reload. Rule 3 (a commit) holds only under `server.py` run from a checkout: committing is a
  desktop action, not something the containers do.
