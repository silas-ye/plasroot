"""把多文件版本压成一个自包含 HTML（无外链、双击即开）。

前置：先用 headless 浏览器抓取渲染后的 DOM 与二维码 PNG：
    node _verify/cdp-snapshot.js   → _verify/snapshot.json
用法：python tools/build-standalone.py <snapshot.json> <输出路径>
"""

import base64
import io
import json
import os
import re
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(path):
    with open(path, encoding='utf-8') as fh:
        return fh.read()


def avatar_data_uri(size=192):
    img = Image.open(os.path.join(ROOT, 'assets', 'avatar.png')).convert('RGBA')
    img = img.resize((size, size), Image.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format='PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode('ascii')


def main():
    snapshot_path = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '..', '_verify', 'snapshot.json')
    out_path = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, '..', 'plasroot-card.html')

    snap = json.loads(read(snapshot_path))
    html = snap['html']
    css = read(os.path.join(ROOT, 'css', 'style.css'))

    # 1) 字体：单文件版不带 woff2（否则 +120KB），改用系统里的窄体回退
    css = re.sub(r'@font-face\s*\{[^}]*\}\s*', '', css)
    css += '\n#qrImg{display:block;width:100%;max-width:218px;height:auto;image-rendering:pixelated}\n'

    # 2) 去掉外链资源与脚本，改为内联
    html = re.sub(r'\s*<link rel="manifest"[^>]*>', '', html)
    html = re.sub(r'\s*<link rel="icon"[^>]*>', '', html)
    html = re.sub(r'\s*<link rel="apple-touch-icon"[^>]*>', '', html)
    html = re.sub(r'\s*<link rel="preload"[^>]*>', '', html)
    html = html.replace('<link rel="stylesheet" href="css/style.css">', '<style>\n' + css + '\n</style>')
    html = re.sub(r'\s*<script src="[^"]+"></script>', '', html)

    # 3) 二维码：canvas 换成预渲染 PNG（断网/无 JS 也能看见）
    canvas_tag = re.search(r'<canvas[^>]*id="qrCanvas"[^>]*>\s*</canvas>', html)
    if not canvas_tag:
        raise SystemExit('snapshot 里找不到 #qrCanvas')
    img_tag = ('<img id="qrImg" src="' + snap['vcardPng'] +
               '" width="480" height="480" alt="联系人二维码" decoding="async">')
    html = html.replace(canvas_tag.group(0), img_tag)

    # 4) 头像转 base64
    html = re.sub(r'(<img id="avatar"[^>]*src=")[^"]*(")', lambda m: m.group(1) + avatar_data_uri() + m.group(2), html)

    # 4b) 品牌标记也内联；单文件版没有 SW，改写状态标记
    logo_svg = read(os.path.join(ROOT, 'assets', 'logo-mark.svg'))
    logo_uri = 'data:image/svg+xml;base64,' + base64.b64encode(logo_svg.encode('utf-8')).decode('ascii')
    html = html.replace('src="assets/logo-mark.svg"', 'src="' + logo_uri + '"')
    html = html.replace('data-sw="ready"', 'data-sw="standalone"')

    # 5) 页脚：没有 Service Worker，换掉状态文案并移除更新按钮
    html = re.sub(r'<button[^>]*id="updateBtn"[^>]*>.*?</button>', '', html, flags=re.S)
    html = re.sub(r'<button[^>]*id="refreshBtn".*?</button>', '', html, flags=re.S)
    html = re.sub(r'(<span id="swText">)[^<]*(</span>)', r'\1单文件版 · 断网也能看\2', html)
    html = re.sub(r'\s*<button[^>]*id="installBtn"[^>]*>[^<]*</button>', '', html)

    # 6) 交互脚本：二维码切换 / 复制 / 下载 vCard
    vcard_js = json.dumps(snap['vcard'], ensure_ascii=False)
    name_js = json.dumps(snap['fileName'], ensure_ascii=False)
    url_label = re.sub(r'^https?://', '', snap['url']).rstrip('/')
    script = """
<script>
(function () {
  var QR = { vcard: %s, url: %s };
  var CAP = { vcard: '扫码保存联系人 · Scan to add', url: %s };
  var VCARD = %s;
  var FILENAME = %s;
  var img = document.getElementById('qrImg');
  var cap = document.getElementById('qrCap');

  document.querySelectorAll('.tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      var mode = tab.dataset.qr;
      document.querySelectorAll('.tab').forEach(function (other) {
        var active = other === tab;
        other.classList.toggle('is-active', active);
        other.setAttribute('aria-selected', String(active));
      });
      img.src = QR[mode];
      cap.textContent = CAP[mode];
    });
  });

  var timer = 0;
  function toast(message) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-on');
    clearTimeout(timer);
    timer = setTimeout(function () { el.classList.remove('is-on'); }, 2600);
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  document.addEventListener('click', function (event) {
    var btn = event.target.closest ? event.target.closest('.row__copy') : null;
    if (!btn || !btn.dataset.copy) return;
    var value = btn.dataset.copy;
    var job = (navigator.clipboard && window.isSecureContext)
      ? navigator.clipboard.writeText(value)
      : Promise.reject();
    job.catch(function () { fallbackCopy(value); }).then(function () {
      var done = btn.getAttribute('data-copied');
      if (!done) {
        btn.setAttribute('data-copied', '1');
        btn.classList.add('is-done');
        setTimeout(function () { btn.removeAttribute('data-copied'); btn.classList.remove('is-done'); }, 1400);
      }
      toast('已复制：' + value);
    });
  });

  var save = document.getElementById('saveBtn');
  if (save) {
    save.addEventListener('click', function () {
      var blob = new Blob([VCARD], { type: 'text/vcard;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = FILENAME;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 2000);
      toast('已下载 ' + FILENAME + '，打开文件即可加入通讯录');
    });
  }
})();
</script>
""" % (json.dumps(snap['vcardPng'])[:0] + json.dumps(snap['vcardPng']),
        json.dumps(snap['urlPng']),
        json.dumps('扫码打开 ' + url_label, ensure_ascii=False),
        vcard_js,
        name_js)

    html = html.replace('</body>', script + '\n</body>')

    with open(out_path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(html)
    print('written:', out_path, round(os.path.getsize(out_path) / 1024, 1), 'KB')


if __name__ == '__main__':
    main()
