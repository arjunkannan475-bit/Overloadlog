#!/usr/bin/env python3
"""OverloadLog local server — Python 3 standard library only.

    python3 serve.py            # serve on http://localhost:4173
    python3 serve.py --open     # serve and open the browser
    python3 serve.py 8080       # custom port
    HOST=127.0.0.1 python3 serve.py   # local machine only

The server is intentionally tiny: static files, strict security headers and
no caching during development.
"""

from __future__ import annotations

import argparse
import os
import socket
import sys
import webbrowser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent

SECURITY_HEADERS = {
    "Content-Security-Policy": (
        "default-src 'self'; img-src 'self' data:; style-src 'self'; "
        "script-src 'self'; connect-src 'self'; manifest-src 'self'; "
        "worker-src 'self'; object-src 'none'; base-uri 'none'; "
        "form-action 'self'; frame-ancestors 'none'"
    ),
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Resource-Policy": "same-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
}


class OverloadHandler(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".mjs": "text/javascript; charset=utf-8",
        ".json": "application/json; charset=utf-8",
        ".webmanifest": "application/manifest+json; charset=utf-8",
        ".svg": "image/svg+xml",
        ".png": "image/png",
        ".ico": "image/x-icon",
        ".md": "text/markdown; charset=utf-8",
        ".txt": "text/plain; charset=utf-8",
    }

    def end_headers(self) -> None:
        for name, value in SECURITY_HEADERS.items():
            self.send_header(name, value)
        path = self.path.split("?", 1)[0]
        name = path.rsplit("/", 1)[-1]
        if name == "sw.js":
            self.send_header("Service-Worker-Allowed", "/")
        if name == "sw.js" or name.endswith(".html") or path in ("/", ""):
            self.send_header("Cache-Control", "no-cache")
        elif name.startswith("icon-") or name == "apple-touch-icon.png":
            self.send_header("Cache-Control", "public, max-age=86400")
        else:
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def list_directory(self, path):  # noqa: A003 - stdlib signature
        self.send_error(404, "Not found")
        return None

    def translate_path(self, path):
        result = super().translate_path(path)
        try:
            rel = Path(result).relative_to(ROOT)
        except ValueError:
            return str(ROOT / "__not_found__")
        if (
            any(part.startswith(".") for part in rel.parts)
            or rel.suffix == ".py"
            or (rel.parts and rel.parts[0] == "tools")
        ):
            return str(ROOT / "__not_found__")
        return result

    def log_message(self, fmt: str, *args) -> None:
        if os.environ.get("OVERLOADLOG_QUIET") == "1":
            return
        super().log_message(fmt, *args)


def lan_url(port: int) -> str | None:
    sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        if ip and not ip.startswith("127."):
            return f"http://{ip}:{port}"
    except OSError:
        pass
    finally:
        sock.close()
    return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Serve OverloadLog locally.")
    parser.add_argument("port", nargs="?", type=int, default=int(os.environ.get("PORT", "4173")))
    parser.add_argument("--host", default=os.environ.get("HOST", "0.0.0.0"))
    parser.add_argument("--open", action="store_true", help="open the app in your browser")
    args = parser.parse_args()

    handler = partial(OverloadHandler, directory=str(ROOT))
    try:
        httpd = ThreadingHTTPServer((args.host, args.port), handler)
    except OSError as exc:
        if getattr(exc, "errno", None) == 48:
            print(f"\n  Port {args.port} is already in use. Try: python3 serve.py {args.port + 1}\n")
        else:
            print(f"  Could not start server: {exc}")
        return 1

    local = f"http://localhost:{args.port}"
    urls = [local]
    if args.host not in ("127.0.0.1", "localhost"):
        remote = lan_url(args.port)
        if remote:
            urls.append(remote)

    print("\n  OverloadLog is running\n")
    for index, url in enumerate(urls):
        print(f"  {'→' if index == 0 else ' '} {url}")
    print("\n  Private (this machine only): python3 serve.py --host 127.0.0.1")
    print("  Service workers / install need localhost, not a plain LAN IP.")
    print("  Press Ctrl+C to stop.\n")

    if args.open:
        webbrowser.open(local)

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  Stopped.")
    finally:
        httpd.server_close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
