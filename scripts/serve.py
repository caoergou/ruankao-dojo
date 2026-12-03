"""本地静态服务：托管 public/，零依赖。

用法：python3 scripts/serve.py [--port 8765] [--host 127.0.0.1]
"""
from __future__ import annotations

import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUBLIC = ROOT / 'public'


class Handler(SimpleHTTPRequestHandler):
    """静态文件 + 自定义 404，开发期禁用缓存。"""

    def end_headers(self) -> None:
        self.send_header('Cache-Control', 'no-cache, no-store, must-revalidate')
        super().end_headers()

    def send_error(self, code: int, message: str | None = None, explain: str | None = None) -> None:
        page = PUBLIC / '404.html'
        if code == 404 and page.exists():
            body = page.read_bytes()
            self.send_response(404)
            self.send_header('Content-Type', 'text/html; charset=utf-8')
            self.send_header('Content-Length', str(len(body)))
            self.end_headers()
            if self.command != 'HEAD':
                self.wfile.write(body)
            return
        super().send_error(code, message, explain)

    def log_message(self, fmt: str, *args) -> None:
        print(f'[serve] {self.address_string()} {fmt % args}', flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(description='本地预览架构师练笔场')
    parser.add_argument('--port', type=int, default=8765)
    parser.add_argument('--host', default='127.0.0.1')
    args = parser.parse_args()

    if not (PUBLIC / 'index.html').exists():
        raise SystemExit(f'找不到 {PUBLIC / "index.html"}，请在项目根目录运行。')

    handler = partial(Handler, directory=str(PUBLIC))
    with ThreadingHTTPServer((args.host, args.port), handler) as httpd:
        print(f'练笔场已启动：http://{args.host}:{args.port}/', flush=True)
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print('\n已停止。', flush=True)


if __name__ == '__main__':
    main()
