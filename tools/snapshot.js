/* 抓取渲染完成后的整页 DOM + 两枚二维码 PNG，供单文件版打包使用 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const EDGE = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const PORT = Number(process.argv[2] || 9430);
const BASE = 'http://127.0.0.1:8080/';
const OUT = __dirname;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

class CDP {
  constructor(ws) {
    this.ws = ws; this.id = 0; this.pending = new Map(); this.errors = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(JSON.stringify(msg.error))) : resolve(msg.result);
        return;
      }
      if (msg.method === 'Runtime.exceptionThrown') this.errors.push(msg.params.exceptionDetails.text);
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    this.ws.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      setTimeout(() => reject(new Error('timeout ' + method)), 30000);
    });
  }
  async evaluate(expression, awaitPromise = false) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise, returnByValue: true });
    if (res.exceptionDetails) throw new Error(JSON.stringify(res.exceptionDetails));
    return res.result.value;
  }
}

async function main() {
  const profile = path.join(os.tmpdir(), 'edge-snap-' + Date.now());
  const child = spawn(EDGE, ['--headless=new', '--disable-gpu', '--no-first-run',
    '--remote-debugging-port=' + PORT, '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) {
    try { await (await fetch(`http://127.0.0.1:${PORT}/json/version`)).json(); break; } catch { await sleep(250); }
  }
  const target = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });
  const cdp = new CDP(ws);
  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await cdp.send('Page.navigate', { url: BASE });
  await sleep(3000);

  const data = await cdp.evaluate(`(() => {
    const payload = {
      vcard: window.VCard.build(window.CARD),
      fileName: window.VCard.fileName(window.CARD),
      compact: window.VCard.build(window.CARD, { compact: true }),
      url: window.CARD.site && window.CARD.site.url ? window.CARD.site.url : location.href,
    };
    const canvas = document.querySelector('#qrCanvas');
    const paint = (text) => {
      window.MiniQR.render(canvas, text, { level: 'M', pixelSize: 480, margin: 4, light: '#ffffff', dark: '#0e0d0b' });
      return canvas.toDataURL('image/png');
    };
    const vcardPng = paint(payload.compact);
    const urlPng = paint(payload.url);
    return {
      html: document.documentElement.outerHTML,
      vcardPng,
      urlPng,
      vcard: payload.vcard,
      fileName: payload.fileName,
      url: payload.url,
    };
  })()`);

  fs.writeFileSync(path.join(OUT, 'snapshot.json'), JSON.stringify(data), 'utf8');
  console.log('html bytes:', Buffer.byteLength(data.html),
    '| vcard png:', Math.round(data.vcardPng.length / 1024) + 'KB',
    '| url png:', Math.round(data.urlPng.length / 1024) + 'KB');
  console.log('errors:', cdp.errors.length);
  ws.close();
  child.kill();
}

main().catch((e) => { console.error('FAILED', e); process.exit(1); });
