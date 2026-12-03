"""后台拉起本地服务，聊天中断也不会打断练习。

用法：python3 scripts/start-local.py [--port 8765]
"""
from __future__ import annotations

import argparse
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
LOG = ROOT / 'local-server.log'
MARKER = '架构师练笔场'
opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def is_running(url: str) -> bool:
    try:
        with opener.open(url, timeout=1) as response:
            if MARKER not in response.read(4000).decode('utf-8', 'ignore'):
                raise SystemExit(f'{url} 已被其他应用占用。')
            return True
    except urllib.error.URLError:
        return False


def main() -> None:
    parser = argparse.ArgumentParser(description='后台启动架构师练笔场本地服务')
    parser.add_argument('--port', type=int, default=8765)
    args = parser.parse_args()

    url = f'http://127.0.0.1:{args.port}/'
    if not is_running(url):
        with LOG.open('ab') as log:
            process = subprocess.Popen(
                [sys.executable, str(ROOT / 'scripts' / 'serve.py'), '--port', str(args.port)],
                cwd=ROOT,
                stdin=subprocess.DEVNULL,
                stdout=log,
                stderr=log,
                start_new_session=True,
            )
        for _ in range(30):
            time.sleep(0.1)
            if is_running(url):
                break
            if process.poll() is not None:
                raise SystemExit(f'本地服务启动失败，请查看 {LOG}。')
        else:
            raise SystemExit('本地服务尚未就绪，请稍后重试。')
    print(f'练笔场已就绪：{url}')


if __name__ == '__main__':
    main()
