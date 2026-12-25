# GANTT manual

This manual uses ASD-STE100 Simplified Technical English.

## Purpose

GANTT (on screen: `Gan't Do It!`) is a plan editor. A plan is a tree of tasks. The grid on the left shows the tree. The bars on the right show the dates.

## Before you start

- To save to disk, run `server.py` from the folder.
- Use a current web browser.

## Start the app

1. Run `python3 server.py`, or open the **GANTT** tile.
2. The page opens in your browser.

The server binds to your own computer only. It uses port 8080 or the next free port.

WARNING: Do not use `--host 0.0.0.0` on an untrusted network. The server accepts writes without a password.

## The screen

![GANTT showing the sample project with its tasks and bars](../%F0%9F%93%B8Shots/gantt-sample.png)

| Area | Content |
| --- | --- |
| Menu bar | FILE, EDIT, VIEW, ABOUT, file name, zoom |
| Fold row | Level buttons and column tick boxes |
| Grid | Level numbers, colour, dependency, name, progress, days |
| Bars | Dates of each task and the project start line |
| Navigator | A small map of the whole plan |
| Status bar | The last message |

## Operate the app

### Select and move

1. Click a row to select it.
2. Press **Up** or **Down** to move the selection.
3. Press **Left** or **Right** to fold or unfold.
4. Press **Ctrl** and an arrow key to move the task.

### Edit

1. Press **F2** or **Enter** to edit the selected task.
2. Change the name, start, stop, ID, dependency, progress or colour.
3. Press **OK**.
4. Press **Ctrl+Enter** to add a task below.
5. Press **Del** to delete, then confirm.
6. Press **Ctrl+Z** to undo.

### Use the bars

- Drag a bar to move it.
- Drag the end of a bar to change its length.
- Drag from a bar to make a dependency.
- Press **−**, **ALL** or **+** to zoom.

### Change the view

Open **VIEW** and select WBS, Spreadsheet, Printer Friendly, JSON or Mind Map.

## Files

1. Use **FILE › Open File** to open a `.json` plan.
2. Use **FILE › Save** to write the plan to the server folder.
3. Use **Save As** to choose a new file.
4. Use **Fork to sandbox** to practise on a copy.
5. Use **Save Model** to write `.json` and `.ifc` together.
6. Use the CSV commands to import or export tables.

The app keeps unsaved edits in your browser. It restores them when you open the same file again.

## Which project opens

1. The file in the address `?project=<file>.json`.
2. Else the last open project.
3. Else `APK.audio.json`, the plan that a script builds.
4. Else `sample.json`.

## Troubleshooting

| Problem | Cause | Action |
| --- | --- | --- |
| Save offers **Save As** | No server can write the file | Run `server.py`, or use Save As |
| Save is refused on `APK.audio.json` | The file is generated | Use **Fork to sandbox** |
| The title bar names a command | `APK.audio.json` is missing | Run the command shown |
| Autosave failed | The browser storage is full | Save the file to disk |
| A newer version is refused | The file needs a newer app | Update the app |

## Limits

- One file is at most 32 MB for Save.
- In the deployed system, a save stays on that node. It is not a commit.
