/** A hidden Chrome window that draws on the graphics card. Shared by the pictures and the opening film. */
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

/** `vulkan` prepares very large scenes in seconds instead of minutes, but only works without a composited window. */
export async function openChrome(angle = 'd3d11') {
  const profile = await mkdtemp(path.join(tmpdir(), 'village-art-'));
  const chrome = spawn(CHROME, [
    '--headless=new',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    `--use-angle=${angle}`,
    '--force_high_performance_gpu',
    '--ignore-gpu-blocklist',
    '--disable-gpu-watchdog',
    // Every page works at full speed, also when it is not the one in front
    '--disable-background-timer-throttling',
    '--disable-renderer-backgrounding',
    '--disable-backgrounding-occluded-windows',
    ...(angle === 'vulkan' ? ['--disable-gpu-compositing'] : []),
    'about:blank',
  ]);
  const url = await new Promise((ok, no) => {
    let log = '';
    chrome.stderr.on('data', (d) => {
      log += d;
      const m = log.match(/DevTools listening on (ws:\S+)/);
      if (m) ok(m[1]);
    });
    chrome.on('exit', () => no(new Error(`Chrome closed early:\n${log}`)));
  });
  const host = `http://${new URL(url).host}`;
  const newPage = async () => {
    const { webSocketDebuggerUrl } = await (await fetch(`${host}/json/new?about:blank`, { method: 'PUT' })).json();
    return connect(webSocketDebuggerUrl);
  };
  const close = async () => {
    const gone = new Promise((ok) => chrome.on('exit', ok));
    (await connect(url)).send('Browser.close');
    await Promise.race([gone, new Promise((ok) => setTimeout(ok, 4000))]);
    chrome.kill();
    await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
  };
  return { newPage, close };
}

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((ok) => ws.addEventListener('open', ok, { once: true }));
  let id = 0;
  const send = (method, params) => ws.send(JSON.stringify({ id: ++id, method, params }));
  const waiting = new Map();
  ws.addEventListener('message', (e) => {
    const msg = JSON.parse(e.data);
    waiting.get(msg.id)?.(msg);
    waiting.delete(msg.id);
  });
  if (url.includes('/page/')) send('Emulation.setFocusEmulationEnabled', { enabled: true });
  const run = (expression) =>
    new Promise((ok, no) => {
      waiting.set(++id, (m) => {
        const r = m.result;
        if (!r || r.exceptionDetails) no(new Error(r?.exceptionDetails?.exception?.description ?? JSON.stringify(m)));
        else ok(r.result.value);
      });
      ws.send(
        JSON.stringify({
          id,
          method: 'Runtime.evaluate',
          params: { expression, awaitPromise: true, returnByValue: true },
        }),
      );
    });
  return { run, send };
}
