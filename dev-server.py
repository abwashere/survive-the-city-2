"""Local development server for Survive The City 2.

Same as `python3 -m http.server`, but tells browsers not to cache anything, so a phone or
a browser always gets the latest files after an edit (plain http.server sends no cache
header, and browsers then keep old JavaScript modules for a while).

    python3 dev-server.py            # http://127.0.0.1:8642, this computer only
    python3 dev-server.py --lan      # also reachable from a phone on the same Wi-Fi
    python3 dev-server.py --port 9000
"""

import argparse
import functools
import http.server
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    # The default backlog is 5: with no cache, a browser opens more connections than
    # that at once while loading the sprites, and the extra ones get reset.
    request_queue_size = 64
    daemon_threads = True


def main():
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--port", type=int, default=8642)
    parser.add_argument(
        "--lan", action="store_true", help="listen on all interfaces (0.0.0.0)"
    )
    args = parser.parse_args()

    host = "0.0.0.0" if args.lan else "127.0.0.1"
    handler = functools.partial(NoCacheHandler, directory=str(ROOT))
    with Server((host, args.port), handler) as server:
        print(f"Serving {ROOT.name} on http://{host}:{args.port} (no cache)")
        server.serve_forever()


if __name__ == "__main__":
    main()
