"""Build the bilingual, local Campus Lite edition from V117 Portable.

Run python tools/native/portable87/light114.py after build.py. Only the
offline hub, map, quiz and supporting community pages are copied. The
portable 3D runtime, model data and loaders are never read or unpacked.
"""
import argparse
from pathlib import Path, PurePosixPath
import posixpath
import re
from tempfile import TemporaryDirectory
from zipfile import ZipFile, ZIP_DEFLATED

HERE = Path(__file__).resolve().parent
RELEASE = HERE.parents[2] / 'build/native/release'
PORTABLE = RELEASE / 'DKU-V117-Portable.zip'
OUTPUT = 'DKU-V117-Campus.zip'

# These pages are used by the local discussion boards, including their embedded
# channels. Keep the directory edition available alongside the in-hub navigator.
ROOT_FILES = set('''
DKU-Resources-91.html 校园服务.html gallery-credits.json
social.html social-hub.css social-hub.js social-posts.js social-live.css social-live.js
rooms.html channels.js channels.css workspace.css ocean.css reef.css current.css
tides.css sky.css campus-space.css campus-space.js space-directory.js space-bodies.css
'''.split())
QUIZ = {'native/finder113.' + ext for ext in ('html', 'css', 'js')}
GALLERY = ({f'native/gallery/{i:02d}.webp' for i in range(1, 21)} |
           {f'native/gallery/court{i}.webp' for i in range(4)})
MAP = 'native/pack/atlas.png'
# Projects uses the standalone forms and local stores. Skip the general-purpose
# boot script, campus mesh, tablet, image catalog and faculty directory.
PROJECTS = {'native/community.html','native/community/app.js'}
FOLDERS = {'hub', 'design', 'assets', 'forum'}
# Only the full game's letter-writing overlays use these two large images.
SKIP = {'design/letters.css', 'design/letters.png', 'design/watercourt.png'}
REQUIRED = QUIZ | GALLERY | PROJECTS | {
    MAP, 'hub/index.html', 'hub/hub.js', 'hub/atlas114.js', 'hub/map-data114.js',
    'hub/resources114.js', 'hub/meetup114.js', 'hub/events114.js', 'hub/today114.js',
    'design/pavilion.svg', 'design/bridge112.js', 'design/bridge112.css', 'design/community112.js', 'forum/index.html',
    'rooms.html', 'social.html', 'DKU-Resources-91.html',
}

REDIRECT = """<!doctype html>
<html lang="zh-CN" data-lite114><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>校园地图 · Campus map</title></head>
<body><a id="map" href="../hub/index.html#atlas">打开校园地图 · Open the campus map</a>
<script>
const query=new URLSearchParams(location.search);
const lang=query.get('lang'),target=query.get('target');
const dest='../hub/index.html'+(['zh','en'].includes(lang)?'?lang='+lang:'')+'#atlas'+
  (target&&target.length<=160?'?to='+encodeURIComponent(target):'');
document.getElementById('map').href=dest;
location.replace(dest);
</script></body></html>
"""

GUIDE = """DKU Online V117 · 校园轻量版 / Campus Lite

完整解压 ZIP 后，用新版浏览器打开最外层的 index.html，选择中文或 English。
请保留各个子文件夹。手机若只能预览压缩包，请在电脑上解压后打开。

• 在「今日」查校园地图、管理个人日程、查办事指南，或打开社团和路线册。
• 在「论坛导航 → 项目合作」管理任务和本机文件，或在讨论室留下笔记。
• 「碰个面」按上海时间比较未来七天的空闲时段。时间码仅含所选时段，
  请自行发给组员。刷新会清空时间选择和收到的码。
• 「看图猜校园」共四章、二十处景色。按 1–3 作答，H 看提示，Enter 继续。
• 轻量版提供二维路线图。校园景色为游戏画面，地图仅供体验，实际通行请看现场标识。
  完整三维漫游、室内和角色剧情请使用 Portable 版。
• 本地记录依赖当前浏览器和文件位置。隐私模式、清理数据或移动目录可能导致记录丢失。
  本地发帖和公告不会公开发布。教室计划不会提交预约，正式手续以校方系统为准。
  外部站点和登录需要联网。

Extract the entire ZIP. Open the top-level index.html in a modern browser and
choose English or 中文. Keep the folders together. If your phone only previews
the ZIP, extract it on a computer and open it there.

• Use Today for the map, schedule, service guides, clubs and campus walks.
• Forums → Projects opens a local workspace for tasks, files and team notes.
• Find a time compares seven days of availability in Shanghai time. Codes show
  only selected times. Share them yourself. Reloading clears choices and codes.
• Where on Campus? has four chapters and twenty views. Use 1–3 to answer,
  H for a hint and Enter to continue.
• Lite includes a 2D route map and game views. Follow posted signs on campus.
  For 3D exploration, interiors and character stories, use the Portable edition.
• Local records depend on your browser and file location. Private browsing,
  clearing data or moving the folder may lose them. Posts and notices stay
  local. Room plans do not submit reservations. Use university systems for
  official requests. External sites and sign-in require internet access.
"""


def include(name):
    path = PurePosixPath(name)
    if path.is_absolute() or '..' in path.parts or '\\' in name or ':' in name or str(path) != name:
        raise ValueError(f'Unsafe ZIP entry {name!r}')
    if name in SKIP or path.suffix.lower() in {'.glb', '.bin', '.gltf', '.wasm'}:
        return False
    return (name in ROOT_FILES or name in QUIZ or name in GALLERY or name in PROJECTS or name == MAP or
            path.parts[0] in FOLDERS)


def patch(name, data):
    if name == 'hub/index.html':
        page, count = re.subn(rb'<html(?=[\s>])', b'<html data-lite114', data, count=1)
        if not count:
            raise ValueError('No HTML element in hub/index.html')
        return page
    if name == 'native/community.html':
        page = data.decode('utf-8')
        boot = '<script src="./community/boot.js"></script>'
        if page.count(boot) != 1 or '<html lang=' not in page:
            raise ValueError('Review the community project entry')
        page = page.replace('<html lang=', '<html data-projects-only lang=', 1)
        page = page.replace('./design/', '../design/').replace(boot, '<script src="./community/app.js"></script>')
        page = page.replace('DKU Online · Campus Wayfinding','DKU Online · 项目合作 / Projects')
        page = page.replace('</head>', '''<style>
html[data-projects-only] .wrap {display:block!important;padding:0!important;margin:0 auto!important}
html[data-projects-only] :is(.rail,.top,#bottom,.aside){display:none!important}
html[data-projects-only] .shell {display:block;height:auto}
html[data-projects-only] .shell>.demo-note{padding:14px 20px;gap:12px}
html[data-projects-only] .shell>.demo-note .bridges a{padding:5px}
html[data-projects-only] .shell>.layout {height:auto;min-height:0;padding-bottom:42px}
</style></head>''')
        return page.encode('utf-8')
    if name == 'native/community/app.js' and b'data-projects-only' not in data:
        raise ValueError('Rebuild Portable with the dedicated local project entry')
    if name == 'native/finder113.js':
        text = data.decode('utf-8')
        text = text.replace("$('home').href='index.html'+query;",
                            "$('home').href='../hub/index.html'+query+'#home';")
        text = text.replace("link.href='index.html'+query+'&target='",
                            "link.href='../hub/index.html'+query+'#atlas?to='")
        text = text.replace('在 3D 校园中前往此处 ↗', '在校园地图上查看 ↗')
        text = text.replace('Visit this spot in 3D ↗', 'View on the campus map ↗')
        text = text.replace('看清弯道，再回到场边。按 Z，给自己计一圈。', '顺着弯道找一找，哪条直道通向终点？')
        text = text.replace('Trace the curve from above. Back at the track, press Z to time a lap.',
                            'Follow the bend. Which straight leads to the finish?')
        if '#atlas?to=' not in text or 'in 3D' in text:
            raise ValueError('Review the map handoff in finder113.js')
        return text.encode('utf-8')
    if name == 'design/language.css':
        return (data.replace(b'url(../gallery/', b'url(../native/gallery/')
                .replace(b'url(/native/gallery/', b'url(../native/gallery/'))
    return data


def build(source, out):
    if source.resolve() == out.resolve():
        raise ValueError('The output must not replace the Portable edition')
    out.parent.mkdir(parents=True, exist_ok=True)
    with ZipFile(source) as portable, TemporaryDirectory(dir=out.parent) as tmp:
        names = [item.filename for item in portable.infolist()
                 if not item.is_dir() and include(item.filename)]
        if len(set(names)) != len(names):
            raise ValueError('Duplicate filenames in source ZIP')
        required = REQUIRED.copy()
        for name in ('hub/index.html', 'forum/index.html', 'rooms.html', 'social.html', 'DKU-Resources-91.html'):
            html = portable.read(name).decode('utf-8')
            for ref in re.findall(r'<(?:script|img|link)\b[^>]*?\b(?:src|href)="([^"]+)"', html):
                if not ref.startswith(('#', '/', 'data:', 'https:', 'http:')):
                    required.add(posixpath.normpath(posixpath.join(posixpath.dirname(name), ref.split('?')[0])))
        missing = required.difference(names)
        if missing:
            raise ValueError('Missing assets in Portable release: ' + ', '.join(sorted(missing)))
        intermediate = Path(tmp) / OUTPUT
        with ZipFile(intermediate, 'w', ZIP_DEFLATED, compresslevel=7) as lite:
            lite.writestr('index.html', (HERE / 'light114.html').read_bytes())
            lite.writestr('native/index.html', REDIRECT)
            lite.writestr('START-HERE.txt', GUIDE.replace('\n', '\r\n').encode('utf-8-sig'))
            for name in sorted(names):
                lite.writestr(name, patch(name, portable.read(name)))
        intermediate.replace(out)
    print(f'Ready {out} ({out.stat().st_size / 1048576:.2f} MiB, {len(names)+3} files)')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source', type=Path, default=PORTABLE)
    parser.add_argument('--output', type=Path, help='Default is DKU-V117-Campus.zip beside --source')
    args = parser.parse_args()
    build(args.source, args.output or args.source.with_name(OUTPUT))


if __name__ == '__main__':
    main()
