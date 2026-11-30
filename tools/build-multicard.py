"""按 cards.json 生成多张名片到 dist/。

用法：python tools/build-multicard.py
产物：<项目同级>/dist/          ← 根名片（slug 为空的那张）
      <项目同级>/dist/<slug>/   ← 其余名片

设计：模板只有一份（本目录），每张名片只覆盖 config.js / sw.js / manifest / 头像，
      其余 CSS、JS、字体、i18n 全部共用，改样式不需要动十份文件。
"""

import datetime
import json
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIST = os.path.join(os.path.dirname(ROOT), 'dist')

SKIP_DIRS = {'tools', 'node_modules', '.git', '__pycache__'}
SKIP_FILES = {'cards.json', 'README.md', 'netlify.toml', 'vercel.json'}


def digits(value):
    return re.sub(r'\D', '', value or '')


def copy_template(target):
    if os.path.isdir(target):
        shutil.rmtree(target)
    os.makedirs(target, exist_ok=True)
    for entry in os.listdir(ROOT):
        if entry in SKIP_DIRS or entry in SKIP_FILES:
            continue
        src = os.path.join(ROOT, entry)
        dst = os.path.join(target, entry)
        if os.path.isdir(src):
            shutil.copytree(src, dst)
        else:
            shutil.copy2(src, dst)


def build_config(card, defaults, site_url, version, updated):
    person = dict(defaults['person'])
    person.update({
        'name': card['name'],
        'familyName': card.get('familyName', ''),
        'givenName': card.get('givenName', ''),
        'initials': card.get('initials', ''),
        'department': person.get('department', ''),
    })

    phone = (card.get('phone') or '').strip()
    whatsapp = (card.get('whatsapp') or phone).strip()

    config = {
        'meta': {'version': version, 'updatedAt': updated, 'themeColor': '#0E0D0B'},
        'person': person,
        'contact': {
            'phone': {'display': phone, 'e164': ('+' + digits(phone)) if phone else '', 'type': 'CELL'},
            'whatsapp': {'display': whatsapp, 'number': digits(whatsapp)},
            'email': (card.get('email') or '').strip(),
            'wechat': (card.get('wechat') or '').strip(),
            'website': (card.get('website') or '').strip(),
        },
        'contactItems': defaults['contactItems'],
        'stats': defaults['stats'],
        'facts': defaults['facts'],
        'badges': defaults['badges'],
        'capabilities': defaults['capabilities'],
        'quote': defaults['quote'],
        'site': {'url': site_url},
    }
    return 'window.CARD = ' + json.dumps(config, ensure_ascii=False, indent=2) + ';\n'


def write_manifest(target, card, company_short):
    path = os.path.join(target, 'manifest.webmanifest')
    with open(path, encoding='utf-8') as fh:
        manifest = json.load(fh)
    manifest['name'] = '%s · %s 电子名片' % (card['name'], company_short)
    manifest['short_name'] = card.get('initials') or card['name']
    manifest['description'] = '%s — %s' % (card['name'], company_short)
    with open(path, 'w', encoding='utf-8') as fh:
        json.dump(manifest, fh, ensure_ascii=False, indent=2)


def sync_version(target, version):
    """把 index.html 的 ?v= 与 sw.js 的 VERSION/BUILD 统一到 cards.json 里的版本号。"""
    import re as _re

    path = os.path.join(target, 'index.html')
    with open(path, encoding='utf-8') as fh:
        html = fh.read()
    html = _re.sub(r'\?v=[\d.]+', '?v=' + version, html)
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(html)

    path = os.path.join(target, 'sw.js')
    with open(path, encoding='utf-8') as fh:
        js = fh.read()
    js = _re.sub(r"var VERSION = 'v[\d.]+';", "var VERSION = 'v" + version + "';", js)
    js = _re.sub(r"var BUILD = '[\d.]+';", "var BUILD = '" + version + "';", js)
    js = _re.sub(r'\?v=[\d.]+', '?v=' + version, js)
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(js)


def inject_slug(target, slug):
    path = os.path.join(target, 'sw.js')
    with open(path, encoding='utf-8') as fh:
        text = fh.read()
    text = text.replace("var SLUG = '';", "var SLUG = '%s';" % slug, 1)
    with open(path, 'w', encoding='utf-8', newline='\n') as fh:
        fh.write(text)


def apply_avatar(target, card):
    rel = (card.get('avatar') or '').strip()
    if not rel:
        return
    src = rel if os.path.isabs(rel) else os.path.join(ROOT, rel)
    if not os.path.exists(src):
        print('  ! 头像不存在，跳过:', rel)
        return
    shutil.copy2(src, os.path.join(target, 'assets', 'avatar.png'))


def main():
    with open(os.path.join(ROOT, 'cards.json'), encoding='utf-8') as fh:
        spec = json.load(fh)

    origin = spec['site']['origin']
    version = spec['site']['version']
    updated = datetime.date.today().isoformat()
    defaults = spec['defaults']

    if os.path.isdir(DIST):
        shutil.rmtree(DIST)
    os.makedirs(DIST)

    for card in spec['cards']:
        slug = (card.get('slug') or '').strip()
        target = DIST if not slug else os.path.join(DIST, slug)
        site_url = origin if not slug else origin + slug + '/'

        copy_template(target)
        sync_version(target, version)
        with open(os.path.join(target, 'js', 'config.js'), 'w', encoding='utf-8', newline='\n') as fh:
            fh.write(build_config(card, defaults, site_url, version, updated))
        inject_slug(target, slug)
        write_manifest(target, card, defaults['person']['companyShort'])
        apply_avatar(target, card)

        print('%-8s -> %s  (%s)' % (slug or '(root)', os.path.relpath(target, os.path.dirname(ROOT)), site_url))

    print('\n完成：%d 张名片，输出目录 %s' % (len(spec['cards']), DIST))


if __name__ == '__main__':
    main()
