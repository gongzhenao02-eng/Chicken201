"""Analyze the independent clock streams and memory log from soak.cjs."""
import argparse
import json
from pathlib import Path
import statistics
import numpy as np
from analyze import read, intervals


def memory(item):
    page=item['page']
    cdp=item['data']
    result={k:page[k] for k in ['label','scene','focused','valid','hidden','pos','buffer',
                                 'objects','meshes','skinned','programs','dom','distance']}
    result.update(page['memory'])
    result.update({k:cdp.get(k) for k in ['documents','nodes','jsEventListeners','LayoutCount',
                  'WorkerGlobalScopes','DetachedScriptStates','ArrayBufferContents','ThreadTime','TaskDuration']})
    result.update({'sec':page['since']/1000,'gc':item['collect']})
    for key,value in [('heap',page['heap']),('v8',cdp.get('JSHeapUsedSize')),*item['totals'].items()]:
        result[key+'MiB']=value/1048576 if value is not None else None
    return result


def trend(rows):
    keys=('heapMiB','v8MiB','privateMiB','dedicatedMiB','sharedMiB','rssMiB','geometries',
          'textures','objects','programs','dom','nodes','jsEventListeners','documents',
          'WorkerGlobalScopes','DetachedScriptStates','ArrayBufferContents')
    result={}
    for key in keys:
        points=[(r['sec']/60,r[key]) for r in rows if r[key] is not None]
        if len(points)<2:continue
        values=[v for _,v in points]
        changes=[(y-x)/(b-a) for i,(a,x) in enumerate(points) for b,y in points[i+1:] if b-a>.1]
        result[key]={'samples':len(points),'min':min(values),'max':max(values),
                     'first':values[0],'end':values[-1],'delta':values[-1]-values[0],
                     'medianSlopePerMin':statistics.median(changes) if len(changes)>=3 else None}
    return result


def sample(folder):
    partial=not (folder/'raw.json.gz').exists()
    d=read(folder/('partial.json.gz' if partial else 'raw.json.gz'))
    info=d['info']
    clock=read(folder/'clock.json') if partial else d['end']
    markers=d['log']['markers']
    ts=lambda name:next(m['t'] for m in markers if m['name']==name)
    visits=[m['t'] for m in markers if m['name'].startswith('cycle/')]
    # A harness interruption is diagnostic only. Attribute clock samples
    # through the last complete return, never extrapolate its duration.
    a,b=ts('soak/start'),(visits[-1] if partial else ts('soak/stop'))
    if partial:visits=visits[:-1]
    log=[memory(json.loads(line)) for line in (folder/'memory.jsonl').read_bytes().splitlines()]
    gates=[x for x in log if x['label'].startswith('gate-')]
    if partial:
        log=[x for x in log if x['sec']*1000+clock['from']<=b]
        gates=[x for x in log if x['label'].startswith('gate-')]
    else:
        assert log[0]['gc'] and log[-1]['gc'] and all(not x['gc'] for x in log[1:-1])
        if b-a>=900000:assert len(visits)==d['lapCount']
    assert len(visits)==len(gates)
    visible=np.array([v[0] for v in d['log']['visibility']])
    in_front=np.array([v[1]=='visible' and v[2] for v in d['log']['visibility']],dtype=bool)
    valid=[s for s in d['log']['checks'] if s['label']=='loop/path']
    summary={'incomplete':partial,'browser':info['browser'],'folder':info['folder'],'start':info['time'],
             'duration':(b-a)/1000,'cycles':len(visits),'markers':len(markers),'distance':log[-1]['distance'] if partial else clock['distance'],
             'warps':clock['warps'],'errors':info['errors'],'http':info['httpErrors'],'crashes':info['crashes'],
             'context':[e for e in d['log']['events'] if e[0] in ('lost','restored')],
             'focusLog':d['log']['visibility'],'social':d['social'],'loopChecks':len(valid),
             'invalidLoop':[s for s in valid if not s['valid']], 'memory':log,
             'gates':gates,'allTrend':trend(log[1:-1]),'gateTrend':trend(gates),
             'afterRing':trend(gates[1:]),'long':[(t-a,ms) for t,ms in d['log']['long'] if a<t<b]}
    # Use the frame that ends a gap for attribution. Also report every gap
    # straddling a marker separately to avoid hiding held images in load tails.
    label=[m['name'] for m in markers]
    index=[m['t'] for m in markers]
    def group(name):
        if name.startswith('play/'):return 'play'
        if name=='route/clockwise':return 'ring'
        if name.startswith(('jump/','enter/','exit/','floor/')):return 'change'
        if name.startswith(('map/','menu/','npc/')):return 'ui'
        return 'other'
    for stream,count in [('submits','frame'),('callbacks','callback')]:
        stamp=np.fromfile(folder/(stream+'.f64le'),dtype='<f8')
        assert len(stamp)==clock[count] and np.all(np.diff(stamp)>=0)
        stamp=stamp[(stamp>=a)&(stamp<=b)]
        frame=stamp[1:]
        gap=np.diff(stamp)
        task=np.searchsorted(index,stamp,side='right')-1
        assigned=np.take([group(key) for key in label],task[1:])
        crossing=task[:-1]!=task[1:]
        fg=in_front[np.maximum(0,np.searchsorted(visible,stamp,side='right')-1)] if len(visible) else np.ones(len(stamp),bool)
        foreground=fg[:-1]&fg[1:]
        active=foreground&~crossing
        blocks=[]
        for i,t in enumerate(visits):
            end=visits[i+1] if i+1<len(visits) else b
            keys=(frame>=t)&(frame<end)&active
            blocks.append({'cycle':i,'sec':(t-a)/1000,'play':intervals(gap[keys&(assigned=='play')]),
                           'ring':intervals(gap[keys&(assigned=='ring')])})
        # "all" includes every measured interval including menu-held and unfocused.
        peak=[]
        for i in np.argsort(gap)[-30:][::-1]:
            peak.append({'sec':(frame[i]-a)/1000,'ms':float(gap[i]),'prev':label[task[i]],
                         'phase':label[task[i+1]],'foreground':bool(foreground[i])})
        summary[stream]={'all':intervals(gap),'boundary':intervals(gap[crossing]),
            'away':intervals(gap[~foreground]),'blocks':blocks,'worst':peak,
            'firstGapMs':float(stamp[0]-a),'lastGapMs':float(b-stamp[-1]),
            **{k:intervals(gap[active&(assigned==k)]) for k in ('play','ring','change','ui','other')}}
    return summary


def run(folder):
    result=sample(folder)
    (folder/'analysis.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(folder.name,'INCOMPLETE' if result['incomplete'] else 'COMPLETE','seconds',round(result['duration'],1),'m',round(result['distance']),'cycles',result['cycles'],
          'errors',len(result['errors']),'social',len(result['social']),'loop checks',result['loopChecks'],
          'invalid',len(result['invalidLoop']),'crashes',result['crashes'],'lost',result['context'])
    for key in ['all','play','ring','change','ui','boundary','away']:
        x=result['submits'][key]
        if x:print(key,x['n'],*[round(x[k],2) for k in ('fps','low1','low01','p95','p99','max','per50','per100')])
    for key in ['start-gate',*[r['label'] for r in result['gates']],'end-gate']:
        x=next((r for r in result['memory'] if r['label']==key),None)
        if not x:continue
        print(key,round(x['sec']),*[round(x[k]) if x[k] is not None else '-' for k in
          ('heapMiB','v8MiB','privateMiB','dedicatedMiB','geometries','textures','programs','dom','jsEventListeners')])
    for group in result['submits']['blocks']:
        if group['play']:
            print('play',group['cycle'],*[round(group['play'][k],2) for k in ('fps','p95','p99','max')])
    for row in result['submits']['worst'][:3]:print('worst',round(row['sec']),row['phase'],round(row['ms'],2))


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folders',nargs='+',type=Path)
    for folder in p.parse_args().folders:run(folder)
