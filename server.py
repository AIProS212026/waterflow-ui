#!/usr/bin/env python3
"""Tiny static server for Waterflow UI (no build step, no caching).

Usage:
    python server.py [--root site] [--host 127.0.0.1] [--port 8100]

Serves the generated documentation site in ./site by default (run
`node scripts/build-docs.mjs` first); pass --root . to serve the repository
folder instead.  Adds Cache-Control: no-store so a phone reloading the page
always gets the current files.

The server binds to 127.0.0.1 (this machine only) by default.  To point it at
another address, pass --host (for example --host 0.0.0.0 to serve other
devices on your network) or set WATERFLOW_HOST.

Two test-only prefixes, /tests/fixtures/ and /src/, are resolved from the
repository folder when those files exist there: the acceptance suite loads its
fixture pages and imports src/capture.js for a white-box probe.  They are not
part of site/ and are never in the deployed artefact.
"""

import argparse
import functools
import os
import posixpath
import urllib.parse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
DEV_PREFIXES = ("/tests/fixtures/", "/src/")


class NoCacheHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".html": "text/html; charset=utf-8",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store, max-age=0")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def translate_path(self, path):
        clean = urllib.parse.unquote(path.split("?", 1)[0].split("#", 1)[0])
        clean = "/" + posixpath.normpath(clean).lstrip("/")
        if any(clean.startswith(prefix) for prefix in DEV_PREFIXES):
            candidate = os.path.join(ROOT, *clean.lstrip("/").split("/"))
            if os.path.isfile(candidate):
                return candidate
        return super().translate_path(path)

    def send_error(self, code, message=None, explain=None):
        # Serve the generated 404.html for missing paths, like a static host does.
        if code == 404:
            page = os.path.join(self.directory, "404.html")
            if os.path.isfile(page):
                try:
                    with open(page, "rb") as fh:
                        body = fh.read()
                    self.send_response(404)
                    self.send_header("Content-Type", "text/html; charset=utf-8")
                    self.send_header("Content-Length", str(len(body)))
                    self.end_headers()
                    if self.command != "HEAD":
                        self.wfile.write(body)
                    return
                except OSError:
                    pass
        super().send_error(code, message, explain)

    def log_message(self, fmt, *args):
        # Keep the log small; print one line per request.
        print("%s - %s" % (self.address_string(), fmt % args), flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default=os.path.join(ROOT, "site"), help="folder to serve (default: site/, the generated docs site)")
    # Loopback by default; override with --host or WATERFLOW_HOST to bind another address.
    parser.add_argument("--host", default=os.environ.get("WATERFLOW_HOST", "127.0.0.1"),
                        help="address to bind (default: WATERFLOW_HOST or 127.0.0.1)")
    parser.add_argument("--port", type=int, default=8100)
    args = parser.parse_args()

    directory = args.root if os.path.isabs(args.root) else os.path.join(ROOT, args.root)
    directory = os.path.abspath(directory)
    if not os.path.isdir(directory):
        parser.error(f"--root is not a directory: {directory}")

    handler = functools.partial(NoCacheHandler, directory=directory)
    ThreadingHTTPServer.allow_reuse_address = True
    httpd = ThreadingHTTPServer((args.host, args.port), handler)
    print(f"Waterflow UI serving {directory} at http://{args.host}:{args.port}/", flush=True)
    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
