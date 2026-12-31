#!/usr/bin/env python3
"""Serve the PWA at / and at the GitHub Pages project path /NYE/."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os

ROOT = Path(__file__).resolve().parents[1]
PORT = int(os.environ.get("PORT", "4173"))
PREFIX = "/NYE"


class Handler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".webmanifest": "application/manifest+json",
        ".js": "text/javascript",
        ".mjs": "text/javascript",
        ".json": "application/json",
        ".wasm": "application/wasm",
        ".woff2": "font/woff2",
    }

    def translate_path(self, path):
        raw = path.split("?", 1)[0].split("#", 1)[0]
        if raw == PREFIX:
            raw = PREFIX + "/"
        if raw.startswith(PREFIX + "/"):
            raw = raw[len(PREFIX) :] or "/"
        self.directory = str(ROOT)
        return super().translate_path(raw)

    def end_headers(self):
        path = self.path.split("?", 1)[0]
        if path.endswith("/sw.js") or path.endswith("sw.js"):
            self.send_header("Cache-Control", "no-store")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def log_message(self, fmt, *args):
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))


if __name__ == "__main__":
    os.chdir(ROOT)
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    print(f"Serving {ROOT} at http://127.0.0.1:{PORT}/ and http://127.0.0.1:{PORT}{PREFIX}/")
    server.serve_forever()
