"""Rebuild the public service guide and audit from the same 09 target IDs."""
import csv,json
from datetime import date
from pathlib import Path
from urllib.parse import urlsplit

def rows(name):
    with open(name,encoding="utf8") as f:return list(csv.DictReader(f,delimiter='\t'))

def resource_entries(d):
    # Preserve the original IDs and categories, without capping the directory.
    baseline={r['id'] for r in rows('migration/catalog.tsv') if r['id'].startswith('resource:')}
    resources=rows('data/campus-resources.tsv')
    ids={'resource:'+r['id'] for r in resources}
    if len(ids)!=len(resources) or 'resource:' in ids:
        raise ValueError('Duplicate or empty campus resource ID')
    if len(baseline)<56 or not baseline<=ids:
        raise ValueError('Missing original campus resources: '+str(sorted(baseline-ids)))
    categories={'IT与校园系统','住宿与生活','健康与运动','出行与访客','图书馆与创作','学习与教务','生涯与活动','餐饮与校园服务'}
    if not categories<={r['category'] for r in resources}:
        raise ValueError('Missing original campus resource category')
    entries=[]
    checks={}
    for check in rows('shared/life/checks.tsv'):
        url=check['url']
        if url in checks:
            raise ValueError('Duplicate campus resource check: '+url)
        checks[url]=check
    for r in resources:
        key='resource:'+r['id']
        t=d['targets'].get(key,{})
        if t.get('kind')!='RESOURCE' or t.get('resource')!=r:
            raise ValueError('Update the public resource in landmarks.json: '+key)
        links=(urlsplit(r['url']),urlsplit(r['source']))
        if not r['category'].strip() or any(link.scheme!='https' or not link.hostname for link in links):
            raise ValueError('Incomplete campus resource: '+key)
        check=checks.get(r['url'])
        if not check or check['status'] not in {'unverified','public','redirect'}:
            raise ValueError('Missing or invalid resource check: '+key)
        # Only the legacy audit has a shared date. New checks supply a checked
        # column (ISO date) and must never inherit an unrelated verification.
        checked=check.get('checked') or ('2026-12-15' if key in baseline else '')
        if not checked:
            raise ValueError('Supply checked in shared/life/checks.tsv for '+key)
        entries.append((r,key,t,check,date.fromisoformat(checked).isoformat()))
    return entries

def compile_life(d):
    out=Path('build/spring15');out.mkdir(exist_ok=True,parents=True)
    entries=resource_entries(d)
    flow={r['key']:[r['zh'].split('｜'),r['en'].split('|')] for r in rows('shared/life/workflows.tsv')}
    default=[['查看用途与关联地点','在来源页核对要求','按原页面说明办理'],['Check the purpose and location','Verify requirements at the source','Follow the instructions there']]
    catalog={}
    with (out/'resources.tsv').open('w',encoding='utf-8-sig') as f:
        w=csv.writer(f,delimiter='\t',lineterminator='\n')
        w.writerow('ID 分类 标题 原入口 资料来源 原表日期 查询日 访问结果 页面或跳转线索 适用范围 关联游戏目标 待补'.split())
        for r,key,t,check,checked in entries:
            guide=dict(check,featured=r['id'] in flow,checked=checked,version='15.1',source=r['source'],anchor=t.get('anchor',''),steps=flow.get(r['id'],default),
                       title=d['words']['target.'+key+'.title'],purpose=d['words']['target.'+key+'.body'],category=r['category'])
            t['guide']=guide;catalog[key]=guide
            w.writerow([key,r['category'],r['title'],r['url'],r['source'],r['reviewed'],guide['checked'],check['status'],check['destination'],'公开说明或入口探测',guide['anchor'],'办理资格、材料、登录要求以原系统为准'])
    compile_hub91(d,catalog)
    Path('server/src/main/resources/static/journal/services.json').write_text(json.dumps(catalog,ensure_ascii=False,indent=1)+'\n')
    with (out/'clubs.tsv').open('w',encoding='utf-8-sig') as f:
        w=csv.writer(f,delimiter='\t',lineterminator='\n')
        w.writerow('ID 名称 缩写 项目来源 盘点日 图片引用 缺失数 维护状态'.split())
        missing=0
        for row in rows('data/clubs.tsv'):
            key='club:'+row['id'];posters=row['posters'].split(',') if row['posters'] else []
            absent=sum(not (Path('images/clubs')/p).is_file() for p in posters)
            missing+=absent
            w.writerow([key,row['name'].strip(),row['label'].strip(),d['targets'][key].get('source_url'),'2026-12-15',len(posters),absent,'项目目录，组织归属与授权未证实'])
    print('Service audit',len(catalog),'resources,',len(flow),'workflows, 46 groups,',missing,'absent files')

def compile_hub91(d, catalog):
    """Both clients use the same ordered tasks and reviewed directory."""
    hub={}
    for mode in ('groups','trails'):
        rows91=json.loads(Path('shared/life/'+mode+'91.json').read_text())
        keys=set()
        listed=set()
        for row in rows91:
            if row['id'] in keys or not all(row[k].strip() for k in ('id','zh','en')):
                raise ValueError('Missing or duplicate heading in '+mode)
            keys.add(row['id'])
            items=['resource:'+key for key in row['items']]
            if not items or len(items)!=len(set(items)) or set(items)-catalog.keys():
                raise ValueError('Invalid service selection: '+row['id'])
            if mode=='groups' and listed.intersection(items):
                raise ValueError('Duplicate category entry in '+row['id'])
            listed.update(items)
            row['items']=items
        if mode=='groups':
            # A new unclassified service remains discoverable from day one.
            remaining=[k for k in catalog if k not in listed]
            if remaining:
                rows91.append(dict(id='new',zh='新增资源',en='New resources',items=remaining))
        hub[mode]=rows91
    d['hub91']=hub
