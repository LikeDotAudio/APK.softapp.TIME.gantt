# Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
# MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
"""Validate every project file in this folder against project.schema.json.

The JS reader (project-format.js) and the schema state the same rules; this runs
a real JSON Schema validator over the files so the schema is not decoration.
Needs python3 with `jsonschema` (Draft 2020-12). Run: npm test."""
import json
import pathlib
import sys

import jsonschema

HERE = pathlib.Path(__file__).resolve().parent.parent
schema = json.loads((HERE / 'project.schema.json').read_text())
jsonschema.Draft202012Validator.check_schema(schema)
validator = jsonschema.Draft202012Validator(schema)
index = json.loads((HERE / 'projects.json').read_text())

failed = 0
for entry in index['projects']:
    path = HERE / entry['file']
    if not path.exists():
        print(f"skip {entry['file']} (generated, not built here)")
        continue
    errors = list(validator.iter_errors(json.loads(path.read_text())))
    for e in errors[:5]:
        print(f"{entry['file']}: {'/'.join(map(str, e.path))}: {e.message}")
    failed += bool(errors)
    if not errors:
        print(f"ok   {entry['file']}")
sys.exit(1 if failed else 0)
