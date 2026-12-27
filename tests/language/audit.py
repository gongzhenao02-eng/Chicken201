"""Check the compiled language resources and generate review sheets outside source control."""
from pathlib import Path
import json,sys,re,math,csv,subprocess
sys.path.insert(0,'tools/native')
from locale_catalog import read,check,unique
root=Path('build/native')
d=read('dku-online/native/pack/campus.json')
words=d['words']
for fn in [lambda:unique([('k',1),('k',2)]),lambda:check('k',['zh','']),lambda:check('k',['{a}','{b}']),lambda:check('k',['x','\\n'])]:
    try:fn()
    except ValueError:continue
    raise AssertionError('validator failed')
assert d['assets']['watercourt.png']['bytes']<=3200000
legacy=read('shared/language/targets.json')
paths={'path:academic-quad','path:academic-avenue-west','path:academic-avenue-east'}
from fieldwork import STOPS
from survey37 import stops
paths.update("path:"+stop[0] for stop in STOPS+stops())
assert len(paths)==78
assert len(legacy)==383 and len(d['doors'])==72
loop={'place:'+s['id'] for s in d.get('loop83',{}).get('sites',[])}-set(legacy)
assert set(d['targets'])==set(legacy)|paths|loop and set(x[0] for x in d['footways'])==paths
for route in paths:
    for field in ('title','body'):check(route,words['target.'+route+'.'+field])
shared=read('build/native/app/pack/campus.json')['words']
extra={'target.'+key+'.'+field for key in loop for field in ('title','body')}
assert set(words)-set(shared)==extra
# The loop gives the existing pickup locker its photographed location label.
updated={'target.place:food-pickup-locker.'+field for field in ('title','body')} if loop else set()
assert {key for key,pair in shared.items() if words[key]!=pair}==updated
if updated:
    locker=next(s for s in d['loop83']['sites'] if s['id']=='food-pickup-locker')
    assert words['target.place:food-pickup-locker.title']==[locker['cn'],locker['en']]
    assert words['target.place:food-pickup-locker.body'][0]==locker['note']
for k,pair in words.items():
    check(k,pair)
    assert k not in pair,k
labels={}
issues=[]
site=Path('server/src/main/resources/static')
design=Path('dku-online/design')
scripts=[*site.rglob('*.js'),design/'language.js',design/'static-labels.js',design/'arrival.js',*[Path('dku-online')/f for f in ('social-posts.js','social-hub.js','campus-space.js','lobby.js','runway.js','channels.js') if (Path('dku-online')/f).exists()]]
cjk=re.compile('[一-鿿]')
def bilingual(key,zh,en):
    check(key,[zh,en])
    assert cjk.search(zh) and re.search('[A-Za-z]',en) and not cjk.search(en),key

def audit_static(path,source):
    # Consume only verified bilingual expressions. Unrelated Chinese on
    # the same line must still be reported as an unreviewed literal.
    if path==site/'journal/design/actions.js':
        raw=source.strip().removeprefix('window.JournalActions = ').removesuffix(';')
        actions=json.loads(raw,object_pairs_hook=unique)
        assert len(actions)==len({a['key'] for a in actions})==24
        for a in actions:
            bilingual(a['key'],a['zh'],a['en'])
            source=source.replace('"zh": '+json.dumps(a['zh'],ensure_ascii=False),'',1)
        return source
    if path==site/'journal/feed.js':
        query='pageLink("search", { q: CampusLocale.state.lang === "en" ? "study room" : "研讨室" })'
        assert source.count(query)==1
        return source.replace(query,'')
    if path==site/'journal/campus.js':
        return source.replace('/丢了|失物|招领|遗失|lost|found/i.test(q)','')
    if path!=site/'meet/meet.js':return source

    assert source.count('const t=(cn,us)=>en?us:cn;')==1
    def inline(match):
        bilingual('meet',*match.groups())
        return ''
    source,count=re.subn(r"(?<![\w.])t\('([^'\\]*)','([^'\\]*)'\)",inline,source)
    assert count==108 and re.findall(r'(?<![\w.])t\([^)]*\)',source)==['t(cn,us)']
    # Meeting locations, WLS resources and event times are bilingual tables.
    keys={'room','atrium','wls','desk','resource:wls-writing','resource:wls-language','resource:wls-materials'}
    def table(match):
        key,raw=match.groups()
        keys.remove(key)
        columns=json.loads(raw.replace("'",'"'))
        if key=='wls':assert columns==['2F WLS','2F WLS']
        else:
            bilingual(key,*columns[:2])
            if key.startswith('resource:'):
                assert re.fullmatch('[a-z0-9-]+',columns[2])
                bilingual(key,*columns[3:])
            else:assert len(columns)==2
        return ''
    source,count=re.subn(r"(room|atrium|wls|desk|resource:wls-[a-z]+)'?:(\[[^]\n]*\])",table,source)
    assert count==7 and not keys
    assert 'resources[k][+en]' in source and 'stops[k]?.[+en]' in source and 'ref[en?4:3]' in source
    dates=re.compile(r"\['(starts_at|ends_at|deadline)','([^'\\]*)','([^'\\]*)',(?:0|60|null)\]")
    assert [key for key,_,_ in dates.findall(source)]==['starts_at','ends_at','deadline']
    for key,cn,us in dates.findall(source):bilingual(key,cn,us)
    source=dates.sub('',source)
    # Language switch, search aliases and canonical door metadata.
    gate='door:academic-building-west-fo8vj0'
    for term in ("en?'中文':'English'",
                 "['wls','论文写作','论文','写作','写作互助','essay','writing','paper','commoncore','讲义','language','handouts'].some(",
                 "gate_id:'"+gate+"',gate:'"+legacy[gate]['title'][0]+"'"):
        assert source.count(term)==1,term
        source=source.replace(term,'')
    return source

for path in scripts:
    text=path.read_text(encoding='utf-8')
    subprocess.run(['node','--input-type=module','--check'],input=text,encoding='utf-8',check=True)
    reviewed=audit_static(path,text).splitlines()
    for k in re.findall(r"""(?:CampusLocale|L)\.(?:word|t)\(['"]([\w.-]+)['"]\s*[,)]""",text):
        assert k in words,(path,k)
        labels.setdefault(k,set()).add(path.name)
    for i,line in enumerate(text.splitlines(),1):
        if cjk.search(line):
            if path.is_relative_to(site) and cjk.search(reviewed[i-1]):
                raise AssertionError((path,i,line[:90]))
            issues.append((str(path),i,'review source / proper name / deep link',line.strip()[:98]))
def report(name,rows):
    with (root/name).open('w',encoding='utf-8-sig',newline='') as out:
        csv.writer(out,delimiter='\t').writerows(rows)
sheet=[('module','key','简体中文','English')]
pseudo=[]
for k,(zh,en) in words.items():
    extended='['+en+'~'*math.ceil(.4*len(en))+']'
    assert len(extended)>=1.4*len(en)
    check(k,[zh,extended])
    pseudo.append((k,extended))
    sheet.append((', '.join(sorted(labels.get(k,[]))) or k.split('.')[0],k,zh,en))
    if re.search(r'[一-鿿]',en):issues.append(('English',k,'source retained',en[:98]))
report('pages-03.tsv',[sheet[0],*sorted(sheet[1:])])
report('pseudo-03.tsv',pseudo)
report('review-03.tsv',[('file','line/key','reason','excerpt'),*issues])
report('glossary-03.tsv',[('id','kind','中文','English','aliases'),*((id,d['targets'][id]['kind'],*v['title'],' / '.join(v['aliases'])) for id,v in read('shared/language/targets.json').items())])
print('PASS',len(words),'pairs,',len(pseudo),'pseudo +40%,',len(scripts),'scripts,',len(issues),'review flags (not a full visual audit)')
