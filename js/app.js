/* =========================================================================
 * app.js — 渲染、交互、二维码、vCard、PWA 注册
 * 数据全部来自 js/config.js，本文件不需要逐字改。
 * ========================================================================= */
(function () {
  'use strict';

  var CARD = window.CARD;
  if (!CARD) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };
  var SVG_NS = 'http://www.w3.org/2000/svg';

  /* ---------------- 小工具 ---------------- */
  var toastTimer = 0;
  function toast(message) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = message;
    el.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('is-on'); }, 2600);
  }

  function icon(id) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'icon');
    svg.setAttribute('aria-hidden', 'true');
    var use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#' + id);
    use.setAttribute('xlink:href', '#' + id);
    svg.appendChild(use);
    return svg;
  }

  function resolve(path) {
    return path.split('.').reduce(function (acc, key) {
      return acc && acc[key] !== undefined ? acc[key] : undefined;
    }, CARD);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* ---------------- 文本绑定 ---------------- */
  function bindText() {
    $$('[data-bind]').forEach(function (node) {
      var value = resolve(node.getAttribute('data-bind'));
      if (value) node.textContent = value;
    });

    var p = CARD.person || {};
    var c = CARD.contact || {};
    var avatar = $('#avatar');
    if (avatar) avatar.alt = (p.name || '') + ' 的头像';

    /* 电话/WhatsApp 没填就整颗按钮收起来，避免出现点到空链接的按钮 */
    var callBtn = $('#callBtn');
    if (callBtn) {
      if (c.phone && c.phone.e164) {
        callBtn.href = 'tel:' + c.phone.e164;
        callBtn.hidden = false;
      } else {
        callBtn.hidden = true;
      }
    }
    var waBtn = $('#waBtn');
    if (waBtn) {
      if (c.whatsapp && c.whatsapp.number) {
        waBtn.href = 'https://wa.me/' + c.whatsapp.number;
        waBtn.hidden = false;
      } else {
        waBtn.hidden = true;
      }
    }

    /* 电话与邮箱都还没填时，补一个「复制名片信息」，方便直接粘到聊天窗口 */
    if (!(c.phone && c.phone.e164) && !c.email) {
      var actions = $('.card__actions');
      if (actions && !$('#copyCardBtn')) {
        var btn = el('button', 'btn');
        btn.type = 'button';
        btn.id = 'copyCardBtn';
        btn.appendChild(icon('i-copy'));
        btn.appendChild(document.createTextNode('复制名片信息'));
        btn.addEventListener('click', function () {
          var lines = [(p.companyShort ? p.companyShort + ' — ' : '') + (p.company || '')];
          (CARD.contactItems || []).forEach(function (item) {
            if (item.value) lines.push(item.label.split(' / ')[0] + '：' + item.value);
          });
          copyText(lines.join('\n')).then(function () { toast('名片信息已复制，可直接粘贴发送'); });
        });
        actions.appendChild(btn);
      }
    }

    document.title = (p.name || '电子名片') + ' — ' + (p.company || '') + ' 电子名片';

    if (CARD.meta && CARD.meta.themeColor) {
      var meta = $('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', CARD.meta.themeColor);
    }
    var ver = $('#verText');
    if (ver && CARD.meta) ver.textContent = CARD.meta.version;
    var year = $('#year');
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* ---------------- 数据条 / 事实表 / 标签 ---------------- */
  function renderLists() {
    var stats = $('#stats');
    if (stats) {
      (CARD.stats || []).forEach(function (item) {
        var li = el('li');
        li.appendChild(el('b', null, item.value));
        li.appendChild(el('span', null, item.label));
        stats.appendChild(li);
      });
    }

    var facts = $('#facts');
    if (facts) {
      (CARD.facts || []).forEach(function (item) {
        facts.appendChild(el('dt', null, item.k));
        facts.appendChild(el('dd', null, item.v));
      });
    }

    var badges = $('#badges');
    if (badges) {
      (CARD.badges || []).forEach(function (item) { badges.appendChild(el('span', null, item)); });
    }

    var chips = $('#chips');
    if (chips) {
      (CARD.capabilities || []).forEach(function (item) { chips.appendChild(el('li', null, item)); });
    }

    var bio = $('#bio');
    if (bio && CARD.person.bio) bio.textContent = CARD.person.bio;
  }

  /* ---------------- 联系方式 ---------------- */
  function renderContacts() {
    var list = $('#contactRows');
    if (!list) return;

    (CARD.contactItems || []).forEach(function (item) {
      if (!item.value) return; // 空值行不渲染
      var li = el('li', 'row');

      var iconBox = el('span', 'row__icon');
      iconBox.appendChild(icon('i-' + item.icon));
      li.appendChild(iconBox);

      var body = el('div');
      body.appendChild(el('div', 'row__label', item.label));

      var value;
      if (item.href) {
        value = el('a', 'row__value', item.value);
        value.href = item.href;
        if (/^https?:/i.test(item.href)) {
          value.target = '_blank';
          value.rel = 'noopener';
        }
      } else {
        value = el('span', 'row__value', item.value);
      }
      body.appendChild(value);
      li.appendChild(body);

      if (item.copy) {
        var btn = el('button', 'row__copy');
        btn.type = 'button';
        btn.dataset.copy = item.copy;
        btn.setAttribute('aria-label', '复制 ' + item.label);
        btn.appendChild(icon('i-copy'));
        li.appendChild(btn);
      }

      list.appendChild(li);
    });

    /* 电话与邮箱都还没填时，留一条明确的待补充提示，而不是假装有联系方式 */
    var c = CARD.contact || {};
    var hasPhone = !!(c.phone && c.phone.e164);
    var hasEmail = !!c.email;
    if (!hasPhone && !hasEmail) {
      var todo = el('li', 'row row--todo');
      var todoIcon = el('span', 'row__icon');
      todoIcon.appendChild(icon('i-phone'));
      todo.appendChild(todoIcon);
      var todoBody = el('div');
      todoBody.appendChild(el('div', 'row__label', '手机 / 邮箱 · 待补充'));
      todoBody.appendChild(el('span', 'row__value', '联系方式稍后补充，可先用「复制名片信息」转发'));
      todo.appendChild(todoBody);
      list.appendChild(todo);
    }
  }

  function legacyCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) { /* 忽略 */ }
    ta.remove();
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { legacyCopy(text); });
    }
    legacyCopy(text);
    return Promise.resolve();
  }

  function initCopy() {
    document.addEventListener('click', function (event) {
      var btn = event.target.closest ? event.target.closest('.row__copy') : null;
      if (!btn) return;
      var value = btn.dataset.copy;
      if (!value) return;
      copyText(value).then(function () {
        var original = btn.firstChild;
        btn.classList.add('is-done');
        btn.replaceChildren(icon('i-check'));
        toast('已复制：' + value);
        setTimeout(function () {
          btn.classList.remove('is-done');
          if (original) btn.replaceChildren(original);
        }, 1400);
      });
    });
  }

  /* ---------------- 二维码 ---------------- */
  var qrMode = 'vcard';

  function qrPayload(mode) {
    if (mode === 'url') return CARD.site && CARD.site.url ? CARD.site.url : location.href;
    return window.VCard.build(CARD, { compact: true });
  }

  function paintQR(mode) {
    var canvas = $('#qrCanvas');
    if (!canvas || !window.MiniQR) return;

    var payload = qrPayload(mode);
    var qr;
    try {
      qr = window.MiniQR.render(canvas, payload, {
        level: 'M',
        pixelSize: 720,
        margin: 4,
        light: '#ffffff',
        dark: '#0e0d0b',
      });
    } catch (e) {
      $('#qrMeta').textContent = '内容过长，二维码未生成';
      return;
    }

    $('#qrMeta').textContent = 'V' + qr.version + ' · ' + qr.size + '×' + qr.size + ' · EC ' + qr.level;

    var cap = $('#qrCap');
    if (mode === 'url') {
      var host = '';
      try { host = new URL(payload).host; } catch (e) { host = '本页'; }
      cap.textContent = '扫码打开 ' + host;
    } else {
      cap.textContent = '扫码保存联系人 · Scan to add';
    }
  }

  function initQR() {
    paintQR(qrMode);

    $$('.tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        qrMode = tab.dataset.qr;
        $$('.tab').forEach(function (other) {
          var active = other === tab;
          other.classList.toggle('is-active', active);
          other.setAttribute('aria-selected', String(active));
        });
        paintQR(qrMode);
      });
    });
  }

  /* ---------------- 保存联系人 ---------------- */
  function initSave() {
    var btn = $('#saveBtn');
    if (!btn) return;

    btn.addEventListener('click', function () {
      btn.disabled = true;
      window.VCard.save(CARD)
        .then(function (result) {
          if (result === 'shared') {
            toast('已打开系统面板，选择「通讯录 / Contacts」即可保存');
          } else if (result === 'downloaded') {
            toast('已下载 ' + window.VCard.fileName(CARD) + '，打开文件即可加入通讯录');
          }
        })
        .catch(function () {
          toast('保存失败，请长按二维码或手动复制联系方式');
        })
        .then(function () { btn.disabled = false; });
    });
  }

  /* ---------------- 在线状态 ---------------- */
  function paintNet() {
    var online = navigator.onLine;
    var pill = $('#netPill');
    if (pill) pill.dataset.online = String(online);
    var label = $('#netText');
    if (label) label.textContent = online ? 'ONLINE' : 'OFFLINE · 已缓存';
  }

  /* ---------------- PWA / Service Worker ---------------- */
  function setSwText(text) {
    var node = $('#swText');
    if (node) node.textContent = text;
  }

  function showUpdate(worker) {
    var btn = $('#updateBtn');
    if (!btn) return;
    btn.hidden = false;
    btn.onclick = function () {
      btn.disabled = true;
      btn.textContent = '正在更新…';
      worker.postMessage({ type: 'SKIP_WAITING' });
    };
  }

  function registerSW() {
    if (!('serviceWorker' in navigator)) {
      document.documentElement.dataset.sw = 'unsupported';
      setSwText('当前环境不支持离线缓存');
      return;
    }
    if (location.protocol === 'file:') {
      document.documentElement.dataset.sw = 'insecure';
      setSwText('用本地服务器或 HTTPS 打开才能离线');
      return;
    }

    navigator.serviceWorker
      .register('sw.js')
      .then(function (reg) {
        document.documentElement.dataset.sw = 'ready';
        setSwText('离线缓存已就绪 · 断网可查看');
        if (reg.waiting) showUpdate(reg.waiting);
        reg.addEventListener('updatefound', function () {
          var installing = reg.installing;
          if (!installing) return;
          installing.addEventListener('statechange', function () {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              showUpdate(installing);
            }
          });
        });
      })
      .catch(function (err) {
        document.documentElement.dataset.sw = 'error';
        setSwText('离线缓存未启用（需 HTTPS）');
        console.warn('[sw] 注册失败：', err);
      });

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      location.reload();
    });
  }

  function initInstall() {
    var deferred = null;
    var btn = $('#installBtn');

    window.addEventListener('beforeinstallprompt', function (event) {
      event.preventDefault();
      deferred = event;
      if (btn) btn.hidden = false;
    });

    if (btn) {
      btn.addEventListener('click', function () {
        if (!deferred) {
          toast('请用浏览器菜单里的「添加到主屏幕 / 安装应用」');
          return;
        }
        deferred.prompt();
        deferred.userChoice.then(function (choice) {
          if (choice.outcome === 'accepted') toast('已添加到桌面');
          deferred = null;
          btn.hidden = true;
        });
      });
    }

    window.addEventListener('appinstalled', function () {
      if (btn) btn.hidden = true;
      toast('已安装到桌面，可像 App 一样打开');
    });
  }

  function initRefresh() {
    var btn = $('#refreshBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      if (!window.confirm('将清空离线缓存并重新下载页面资源，确定继续？')) return;
      var jobs = [];
      if (window.caches) {
        jobs.push(caches.keys().then(function (keys) {
          return Promise.all(keys.map(function (key) { return caches.delete(key); }));
        }));
      }
      if (navigator.serviceWorker) {
        jobs.push(navigator.serviceWorker.getRegistrations().then(function (regs) {
          return Promise.all(regs.map(function (reg) { return reg.unregister(); }));
        }));
      }
      Promise.all(jobs).then(function () { location.reload(); }, function () { location.reload(); });
    });
  }

  /* ---------------- 可选：访问密码 ---------------- */
  function sha256(text) {
    if (window.crypto && window.crypto.subtle) {
      return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
        return Array.prototype.map
          .call(new Uint8Array(buf), function (byte) { return byte.toString(16).padStart(2, '0'); })
          .join('');
      });
    }
    return Promise.resolve('');
  }

  function initGate() {
    var lock = CARD.lock || {};
    var gate = $('#gate');
    if (!gate || !lock.enabled) return;

    if (sessionStorage.getItem('card:unlocked') === '1') return;

    if (lock.title) $('#gateTitle').textContent = lock.title;
    if (lock.hint) $('#gateHint').textContent = lock.hint;
    gate.hidden = false;
    document.body.style.overflow = 'hidden';
    setTimeout(function () { $('#gateInput').focus(); }, 120);

    $('#gateForm').addEventListener('submit', function (event) {
      event.preventDefault();
      var value = $('#gateInput').value.trim();
      var err = $('#gateErr');
      if (!value) {
        err.textContent = '请输入密码';
        return;
      }
      if (!lock.hash) {
        err.textContent = '未配置密码哈希，请先写入 config.lock.hash';
        return;
      }
      sha256(value).then(function (hash) {
        if (hash && hash === String(lock.hash).toLowerCase()) {
          sessionStorage.setItem('card:unlocked', '1');
          gate.hidden = true;
          document.body.style.overflow = '';
          toast('已解锁，本页仅在当前标签页有效');
        } else {
          err.textContent = '密码不正确，请重试';
          $('#gateInput').select();
        }
      });
    });
  }

  /* ---------------- 启动 ---------------- */
  function boot() {
    bindText();
    renderLists();
    renderContacts();
    initCopy();
    initSave();
    initQR();
    initGate();
    paintNet();
    initInstall();
    initRefresh();
    registerSW();

    window.addEventListener('online', paintNet);
    window.addEventListener('offline', paintNet);
    document.documentElement.dataset.ready = 'true';
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
