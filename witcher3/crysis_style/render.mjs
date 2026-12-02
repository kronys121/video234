import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';

const FPS = 30;
const WIDTH = 1920;
const HEIGHT = 1080;
const output = resolve(process.argv[2] || 'witcher3_30s.mp4');
const stills = process.argv[3] === '--stills';
const partial = output + '.part.mp4';
const profile = await mkdtemp(join(tmpdir(), 'witcher3-chrome-'));
const chrome = spawn(process.env.CHROME || 'google-chrome', [
  '--headless', '--mute-audio', '--no-first-run', '--disable-background-networking',
  '--disable-background-timer-throttling', '--remote-debugging-port=0',
  '--user-data-dir=' + profile, new URL('./index.html', import.meta.url).href
], { stdio: 'ignore' });
const chromeDone = once(chrome, 'close');
chromeDone.catch(() => {});

let socket;
let encoder;
let encoderDone;
try {
  let port;
  for (let attempt = 0; attempt < 100 && !port; attempt++) {
    if (chrome.exitCode !== null) throw new Error('Chrome stopped before opening DevTools');
    try {
      [port] = (await readFile(join(profile, 'DevToolsActivePort'), 'utf8')).split('\n');
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }
  if (!port) throw new Error('Chrome DevTools did not start');
  const pages = await (await fetch('http://127.0.0.1:' + port + '/json/list')).json();
  socket = new WebSocket(pages.find(page => page.type === 'page').webSocketDebuggerUrl);
  await once(socket, 'open');

  const pending = new Map();
  let commandId = 0;
  let pageError;
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === 'Runtime.exceptionThrown') {
      const details = message.params.exceptionDetails;
      pageError = details.exception?.description ?? details.text;
    }
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  };
  socket.onclose = () => {
    for (const request of pending.values()) request.reject(new Error('Chrome disconnected'));
    pending.clear();
  };
  const call = (method, params = {}) => new Promise((resolve, reject) => {
    if (socket.readyState !== WebSocket.OPEN) return reject(new Error('Chrome disconnected'));
    pending.set(++commandId, { resolve, reject });
    socket.send(JSON.stringify({ id: commandId, method, params }));
  });
  const evaluate = async expression => {
    const result = await call('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails || pageError) {
      throw new Error(pageError || result.exceptionDetails.exception?.description || result.exceptionDetails.text);
    }
    return result.result.value;
  };

  await call('Runtime.enable');
  await call('Emulation.setDeviceMetricsOverride', {
    width: WIDTH, height: HEIGHT, deviceScaleFactor: stills ? 0.5 : 1, mobile: false
  });
  const timeline = await evaluate(`(async () => {
    for (let i = 0; i < 100 && !window.__ready; i++) await new Promise(resolve => setTimeout(resolve, 50));
    if (!window.__ready) throw new Error('Stage not ready');
    const scenes = SCENES.map(({ t0, t1 }) => ({ t0, t1 }));
    if (scenes[0].t0 !== 0 || scenes.at(-1).t1 !== 30 || scenes.some(({ t0, t1 }) => t1 - t0 < 1.5)) {
      throw new Error('Invalid 30-second timeline');
    }
    return {duration: DUR, scenes, images: document.images.length};
  })()`);
  console.log(JSON.stringify(timeline));

  async function frame(t) {
    await evaluate(`window.renderAt(${t})`);
    const captured = await call('Page.captureScreenshot', { format: 'jpeg', quality: 92, fromSurface: true });
    return Buffer.from(captured.data, 'base64');
  }

  if (stills) {
    for (const { t0, t1 } of timeline.scenes) {
      await writeFile(output + '-' + t0 + '.jpg', await frame((t0 + t1) / 2));
    }
  } else {
    encoder = spawn(process.env.FFMPEG || 'ffmpeg', [
      '-hide_banner', '-loglevel', 'error', '-y',
      '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', 'pipe:0',
      '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-pix_fmt', 'yuv420p',
      '-movflags', '+faststart', partial
    ], { stdio: ['pipe', 'ignore', 'inherit'] });
    encoderDone = once(encoder, 'close');
    encoderDone.catch(() => {});
    for (let index = 0; index < timeline.duration * FPS; index++) {
      const jpeg = await frame(index / FPS);
      await new Promise((resolve, reject) => encoder.stdin.write(jpeg, error => error ? reject(error) : resolve()));
      if ((index + 1) % (FPS * 6) === 0) console.log(`Rendered ${(index + 1) / FPS} s`);
    }
    encoder.stdin.end();
    const [exitCode] = await encoderDone;
    if (exitCode !== 0) throw new Error('ffmpeg failed with exit code ' + exitCode);
    await rename(partial, output);
    console.log(output);
  }
} finally {
  socket?.close();
  chrome.kill();
  if (encoder?.exitCode === null) encoder.kill();
  await Promise.allSettled([chromeDone, encoderDone]);
  await rm(profile, { recursive: true, force: true, maxRetries: 3 });
  if (!stills) await rm(partial, { force: true });
}
