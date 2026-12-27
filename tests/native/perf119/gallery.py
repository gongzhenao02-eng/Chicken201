"""Build a local no-server slider from compare.py results and source PNGs."""
import argparse
import json
from pathlib import Path

TITLES = {
    '01-gate':'南门与人物', '02-plaza':'主广场', '03-library':'图书馆',
    '04-academic':'学术楼外', '05-brook':'西溪步道', '06-bridge':'桥梁与河岸',
    '07-sport':'运动场', '08-forest':'林下植被', '09-residence':'宿舍区',
    '10-reflection':'水面与反射', '11-sunset':'夏日傍晚', '12-night':'冬夜',
    '13-rain':'春季暴雨', '14-starry':'星月夜', '15-ab':'学术楼中庭',
    '16-ab-2':'学术楼二层', '16-ab-3':'学术楼三层', '17-dorm':'A 栋宿舍',
    '18-cloud':'H 栋宿舍', 'ab':'进入学术楼'
}
MOTION = {'walk':'向前走', 'turn':'水岸转身', 'indoor':'室内步行'}


def compile_set(root, file, lookouts):
    results = json.loads(file.read_bytes())
    folders = [root/'images'/results[k] for k in ['left','right']]
    paths = [p.resolve().relative_to(root).as_posix() for p in folders]
    meta = [json.loads((p/'cameras.json').read_bytes()) for p in folders]
    assert meta[0]['mode'] == meta[1]['mode']
    assert meta[0]['info']['prefs'] == meta[1]['info']['prefs']
    motion = meta[0]['mode'] == 'motion'
    high = meta[0]['info']['prefs']['quality'] == 'high'
    for row in results['frames']:
        k = row['key']
        if '/' in k or '\\' in k:
            raise ValueError(k)
        for p in folders:
            if not (p/(k+'.png')).is_file():
                raise FileNotFoundError(p/(k+'.png'))
        if k.startswith('look-'):
            row['title'] = lookouts[int(k[5:])-1]['title'][0]
            row['group'] = '校园二十景'
        elif k.split('-')[0] in MOTION:
            name, n = k.split('-')
            row['title'] = MOTION[name]+' · '+str(int(n)+1)
            row['group'] = '运动取样'
        else:
            row['title'] = TITLES.get(k,k)
            row['group'] = '校园漫游' if k[:2]<'10' else ('光照与天气' if k[:2]<'15' else '室内空间')
        state = meta[0]['frames'][k]['state']
        row['settings'] = [state[s] for s in ['mode','season','weather','stars']]
    return dict(title='运动取样' if motion else '高画质' if high else '默认画质',
                mode='motion' if motion else 'high' if high else 'dynamic',
                paths=paths,frames=results['frames'],match=results['match'],same=results['sameRGB'])


def main():
    c = argparse.ArgumentParser()
    c.add_argument('root',type=Path)
    c.add_argument('results',type=Path,nargs='+')
    c.add_argument('--name',default='3-画面对比.html')
    args = c.parse_args()
    root = args.root.resolve()
    lookouts = json.loads((root/'Original/native/pack/campus.json').read_bytes())['lookouts']
    data = [compile_set(root, f, lookouts) for f in args.results]
    page = Path(__file__).with_name('gallery.html').read_text(encoding='utf8')
    value = json.dumps(data,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c')
    assert page.count('__COMPARISONS__') == 1
    target = root/args.name
    target.write_text(page.replace('__COMPARISONS__', value),encoding='utf8')
    print(target,[(a['title'],len(a['frames']),a['match'],a['same']) for a in data])


if __name__ == '__main__':
    main()
