#!/usr/bin/env python3
"""Рендер черновика Witcher 3 через движок (index.html) в Chromium.
   python3 witcher3/v/render.py stills 1.0 3.0 ...   -> контрольные кадры + лист
   python3 witcher3/v/render.py video [out_dir]      -> mp4 с музыкой
Кадры идут по 30 к/с, куски по 150 кадров кодируются отдельными файлами, склейка -c copy, звук -c:v copy."""
import os, sys, subprocess, threading, functools
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from multiprocessing import Pool
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
MUSIC = os.path.join(ROOT, 'gta6/music/Electro Cabello.mp3')
FPS, DUR, CHUNK = 30, 30.0, 150
FADE0 = 29.2   # последние 0,8 с плавно уходят в светлый фон

class Q(SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def serve():
    srv = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=HERE))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv

def open_page(pw, port):
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
    p = b.new_page(viewport={'width': 1920, 'height': 1080}, device_scale_factor=1)
    p.on('pageerror', lambda e: print('[pageerror]', e))
    p.goto(f'http://127.0.0.1:{port}/index.html')
    p.wait_for_function('window.__ready === true', timeout=60000)
    p.evaluate("""() => { const d = document.createElement('div'); d.id = 'fadeout';
      d.style.cssText = 'position:absolute;inset:0;background:#f2f2f2;opacity:0;pointer-events:none;z-index:99999';
      document.getElementById('stage').appendChild(d); }""")
    return b, p

def shot(p, t):
    p.evaluate(f"document.getElementById('fadeout').style.opacity = {max(0.0, min(1.0, (t - FADE0) / (DUR - FADE0)))}")
    p.evaluate(f'window.renderAt({t})')
    return p.screenshot(type='jpeg', quality=92)

def chunk(args):
    port, ci, out_dir = args
    f0, f1 = ci * CHUNK, min((ci + 1) * CHUNK, int(DUR * FPS))
    tmp, fin = os.path.join(out_dir, f'c{ci:02d}.part.mp4'), os.path.join(out_dir, f'c{ci:02d}.mp4')
    ff = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS), tmp], stdin=subprocess.PIPE)
    with sync_playwright() as pw:
        b, p = open_page(pw, port)
        for f in range(f0, f1): ff.stdin.write(shot(p, f / FPS))
        b.close()
    ff.stdin.close()
    if ff.wait() != 0: raise SystemExit(f'ffmpeg failed on chunk {ci}')
    os.rename(tmp, fin); return fin

def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else 'video'
    srv = serve(); port = srv.server_address[1]
    if mode == 'stills':
        ts = [float(a) for a in sys.argv[2:]]
        from PIL import Image; import io
        with sync_playwright() as pw:
            b, p = open_page(pw, port); tiles = []
            for t in ts:
                im = Image.open(io.BytesIO(shot(p, t))); im.save(f'{HERE}/still_{t:.2f}.jpg'); tiles.append(im.resize((960, 540)))
            b.close()
        sheet = Image.new('RGB', (1920, 540 * ((len(tiles) + 1) // 2)))
        for k, im in enumerate(tiles): sheet.paste(im, ((k % 2) * 960, (k // 2) * 540))
        sheet.save(f'{HERE}/stills.jpg', quality=90); print(f'{HERE}/stills.jpg'); return
    out_dir = sys.argv[2] if len(sys.argv) > 2 else os.path.join(HERE, 'out')
    os.makedirs(out_dir, exist_ok=True)
    n = (int(DUR * FPS) + CHUNK - 1) // CHUNK
    with Pool(2) as pool: files = pool.map(chunk, [(port, i, out_dir) for i in range(n)])
    lst = os.path.join(out_dir, 'list.txt'); open(lst, 'w').write(''.join(f"file '{f}'\n" for f in files))
    silent = os.path.join(out_dir, 'silent.mp4')
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst, '-c', 'copy', silent])
    final = os.path.join(out_dir, 'witcher3_teaser_30s.mp4'); tmp = final + '.part.mp4'
    af = f'volume=0.85,alimiter=limit=0.68:level=false,afade=t=in:d=0.3,afade=t=out:st={DUR - 1.6}:d=1.6'
    subprocess.check_call(['ffmpeg', '-v', 'error', '-y', '-i', silent, '-i', MUSIC, '-map', '0:v', '-map', '1:a', '-t', str(DUR),
                           '-af', af, '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', tmp])
    os.rename(tmp, final); print(final)

if __name__ == '__main__': main()
