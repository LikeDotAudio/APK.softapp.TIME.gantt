# Part of the APK.audio project — http://APK.audio — made by Anthony Kuzub
# MIT Licence. Free, for everyone, for ever. Full text in LICENSE at the root.
"""
 * GANTT software is free to use and copy as needed.
 * Purpose: Simple local web server to serve application files.
 *
 * It also accepts the project back. GET-only serving meant the editor could
 * only ever autosave into the browser's localStorage; the .json on disk never
 * moved, so there was nothing for git to commit and nothing to sync. A PUT of
 * `<name>.json` writes the project into this folder, where the repository can
 * see it.
"""

import http.server
import json
import os
import re
import tempfile
import urllib.parse
import webbrowser

PORT = 8080

# Loopback unless told otherwise. This server accepts PUT of any project file
# with no authentication, so on a bench LAN binding every interface let anyone
# on the wire overwrite the plans in this checkout. `--host 0.0.0.0` (or
# GANTT_HOST) opts in to sharing it, deliberately.
HOST = os.environ.get('GANTT_HOST', '127.0.0.1')
DIRECTORY = os.path.dirname(os.path.abspath(__file__))

# A project is a file name in this folder, never a path. Same rule the client
# applies to `?project=`: anything with a separator in it is a way out of the
# served folder and is refused rather than resolved. `%` is refused too — it
# only ever arrives from a double-encoded path, which cannot escape the folder
# but does write a file under a name nothing will serve back.
PROJECT_NAME = re.compile(r'^[^/\\%.][^/\\%]*\.json$', re.IGNORECASE)
MAX_PROJECT_BYTES = 32 * 1024 * 1024


class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)

    def _reply(self, status, payload):
        body = json.dumps(payload).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_PUT(self):
        # Decode before validating. GET decodes the path, so leaving PUT on the
        # raw form let `..%2Fx.json` past the check as one literal file name —
        # it did not escape the folder, but it wrote a file nothing would serve.
        name = urllib.parse.unquote(self.path.split('?', 1)[0]).lstrip('/')
        if not PROJECT_NAME.match(name) or name in ('.', '..'):
            return self._reply(400, {'error': f'not a project file name: {name!r}'})

        try:
            length = int(self.headers.get('Content-Length') or 0)
        except ValueError:
            return self._reply(400, {'error': 'bad Content-Length'})
        if length <= 0:
            return self._reply(400, {'error': 'empty body'})
        if length > MAX_PROJECT_BYTES:
            return self._reply(413, {'error': 'project too large'})

        raw = self.rfile.read(length)

        # Refuse to write something that is not a project. A half-sent body or
        # a stringify that threw would otherwise land on disk and take the real
        # file with it.
        try:
            json.loads(raw.decode('utf-8'))
        except (UnicodeDecodeError, json.JSONDecodeError) as e:
            return self._reply(400, {'error': f'body is not valid JSON: {e}'})

        # The builder writes a trailing newline and these files are tracked, so
        # end the same way; otherwise every save from the app shows up as a
        # whole-last-line diff against every save from the script.
        if not raw.endswith(b'\n'):
            raw += b'\n'

        target = os.path.join(DIRECTORY, name)
        # Belt and braces: whatever the name survived, the file it resolves to
        # has to sit directly in the served folder.
        if os.path.dirname(os.path.realpath(target)) != os.path.realpath(DIRECTORY):
            return self._reply(400, {'error': f'refuses to write outside the project folder: {name!r}'})

        try:
            # Write beside the target and rename over it, so an interrupted
            # write leaves the previous project intact instead of a truncated one.
            handle, scratch = tempfile.mkstemp(dir=DIRECTORY, prefix='.' + name + '.', suffix='.partial')
            try:
                with os.fdopen(handle, 'wb') as f:
                    f.write(raw)
                    f.flush()
                    os.fsync(f.fileno())
                os.replace(scratch, target)
            except BaseException:
                if os.path.exists(scratch):
                    os.unlink(scratch)
                raise
        except OSError as e:
            return self._reply(500, {'error': f'could not write {name}: {e}'})

        return self._reply(200, {'saved': name, 'bytes': len(raw)})


def get_server(start_port=8080, max_attempts=100, host=HOST):
    http.server.ThreadingHTTPServer.allow_reuse_address = True
    for port in range(start_port, start_port + max_attempts):
        try:
            httpd = http.server.ThreadingHTTPServer((host, port), Handler)
            return httpd, port
        except OSError as e:
            if e.errno == 98: # Address already in use
                continue
            raise
    raise RuntimeError(f"Could not find an available port starting from {start_port}")

def run(argv=None):
    import argparse
    parser = argparse.ArgumentParser(description='Serve the GANTT and accept PUT of project files.')
    parser.add_argument('--host', default=HOST, help='interface to bind (default %(default)s)')
    parser.add_argument('--port', type=int, default=PORT)
    parser.add_argument('--no-browser', action='store_true')
    args = parser.parse_args(argv)
    try:
        httpd, port = get_server(args.port, host=args.host)
    except Exception as e:
        print(f"Failed to start server: {e}")
        return

    # Attempt to open the browser automatically
    if not args.no_browser:
        webbrowser.open(f"http://localhost:{port}")

    print(f"Server started at http://{args.host}:{port}")
    print("Press Ctrl+C to stop the server.")
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        httpd.server_close()

if __name__ == "__main__":
    run()
