# TIME.gantt principles

GANTT ("Gan't Do It!") is the hierarchical WBS editor APK.audio plans itself in. Plain ES modules, no build, plus a small Python server that writes projects back.

1. **A name, never a path.** The client refuses a separator in `?project=` (`selectedProjectFromUrl`, `js/utils/persistence.js:166`) and the server checks again (`PROJECT_NAME`, `server.py:36`) and confirms the resolved file sits in the served folder (`server.py:86`).
2. **Never write something that is not a project.** Non-JSON bodies are refused, the size is capped at 32 MB, and writes go through a temp file, `fsync` and `os.replace` (`server.py:99`).
3. **Saves go where git can see them.** File › Save PUTs to the server that served the page (`js/file/system.js:91`).
4. **A generated file is owned by nobody.** `APK.audio.json` is built by `.apk.scripts/build_timeline_project.py` and Save over it is refused (`js/file/save.js:29`); the sandbox is where to rehearse.
5. **The shell and the app agree on the open project through one published module.** `project-format.js` owns the selection, autosave key, tree walk and format version; the sandbox never claims the shell.
6. **The file format is versioned.** Saves stamp `formatVersion`; a newer version is refused by name; `npm test` validates every project against the schema.
7. **A write server listens on loopback** unless `--host` / `GANTT_HOST` opts in.
8. **Say what failed; never look broken while working.** With no `APK.audio.json` the tracked `sample.json` opens (`FALLBACK_PROJECT`, `js/utils/persistence.js:192`) and the title bar names the build command (`:196`).
9. **Heavy tree work is off the main thread** (`js/worker.js`, started at `js/core/clientWorker.js:14`).

## Where it breaks them

**In the deployed stack a save is the node's, not the repository's** (owner decision 2026-10-30). It goes to the OS API through Portal-Gateway and is read back from there. Committing is a desktop action.
