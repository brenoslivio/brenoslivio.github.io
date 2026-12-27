"""Serve the local Nix build without reusing pages from earlier builds."""

from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path


class PreviewHandler(SimpleHTTPRequestHandler):
    def translate_path(self, path):
        # The VM is a deployment asset, never an input to its own build.
        original = super().translate_path(path)
        relative = Path(original).relative_to(self.directory)
        if relative.parts[:1] == ("rebuild",) and Path("result-rebuild/manifest.json").is_file():
            return str(Path("result-rebuild").joinpath(*relative.parts[1:]))
        return original

    def send_head(self):
        # Nix gives every build the same file timestamps, even when content changes.
        del self.headers["If-Modified-Since"]
        return super().send_head()

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("directory")
    parser.add_argument("port", type=int, nargs="?", default=8000)
    args = parser.parse_args()
    handler = partial(PreviewHandler, directory=args.directory)
    with ThreadingHTTPServer(("127.0.0.1", args.port), handler) as server:
        print(f"Serving http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
