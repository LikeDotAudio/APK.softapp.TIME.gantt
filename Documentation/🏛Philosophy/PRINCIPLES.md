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
5. **The shell and the app agree on the open project.** `claimShellProject`
   (`js/utils/projectKind.js:63`) writes `gantt_project_path`, the key the OS TimeLine display and
   taskbar strip read; the sandbox never writes it (`mayClaimShell`, `:55`).
6. **Say what failed; never look broken while working.** With no `APK.audio.json` the tracked
   `sample.json` opens (`FALLBACK_PROJECT`, `js/utils/persistence.js:154`) and the title bar names
   `BUILD_COMMAND` (`:158`); an autosave that hits the storage quota says so on the status bar.
7. **Heavy tree work is off the main thread.** Flattening and refreshing the tree run in
   `js/worker.js`, started by `js/core/clientWorker.js:14`.

## Where it breaks them

- **Save has no target when the OS serves the page.** In the deployed stack the page comes from
  the web-static nginx (`PODS/POD.THIN/WEB.Frontend-Assets/Docker/nginx.conf`, `location
  /APK:Softapps/` is a static alias), which accepts no PUT. The OS API's own `do_PUT`
  (`PODS/POD.THIN/WEB.OsApi/SRC/server.py`) writes into the `apkaudio_os-gantt` volume, not into
  this repository. Rule 3 holds under `server.py` (or an OS API run from a checkout), not in the
  containers.
- **The `putToServer` comment says Save writes `APK.audio.json`**; that file is the one Save
  refuses (rule 4).
