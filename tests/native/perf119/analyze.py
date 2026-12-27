"""Replay the original profile94 rows, without changing or smoothing measurements.

A submission gap belongs to the frame completing it, including intervening
waiting callbacks. Menu and navigation boundaries are reported separately.
1% low is reciprocal mean of slowest ceil(1%) intervals, not reciprocal P99.
"""
import argparse, collections, gzip, json, math, statistics
from pathlib import Path
import numpy as np


def read(path):
    with (gzip.open(path,'rt',encoding='utf-8') if str(path).endswith('.gz') else open(path,encoding='utf-8')) as f:
        return json.load(f)


def pct(a,q):
    return float(np.quantile(a,q,method='inverted_cdf')) if len(a) else None


def intervals(a):
    if len(a)==0:return {}
    a=np.sort(a)
    duration=float(a.sum())
    out={'n':len(a),'s':duration/1000,'fps':1000*len(a)/duration,
         'low1':1000/float(a[-math.ceil(.01*len(a)):].mean()),
         'low01':1000/float(a[-math.ceil(.001*len(a)):].mean()),
         'p50':pct(a,.5),'p95':pct(a,.95),'p99':pct(a,.99),'max':float(a[-1])}
    for t in [33.3,50,100,200]:
        n=int((a>t).sum())
        out['over'+str(t)]=n
        out['per'+str(t)]=n*60000/duration
    return out


def frames(d):
    raw=d['raw']
    a=np.asarray(raw['rows'],dtype=float)
    c={k:a[:,i] for i,k in enumerate(raw['fields'])}
    bits=c['flags'].astype(int)
    flags={k:(bits&v)!=0 for k,v in raw['flags'].items()}
    return raw,c,flags


def spans(d):
    raw=d['raw']
    tags=[m for m in d['log']['markers'] if m['selected']]
    events=[e for e in raw['events'] if e['kind']=='segment']
    if len(tags)!=len(events) or raw['overwritten']>0:
        raise ValueError('Profile ring/event limit exceeded. Capture a shorter route.')
    offsets=[m['t']-e['atMs'] for m,e in zip(tags,events)]
    if not offsets:return [],0
    start=statistics.median(offsets)
    if max(abs(x-start) for x in offsets)>3:raise ValueError('Segment markers misaligned')
    result=[]
    for i,(m,e) in enumerate(zip(tags,events)):
        end=events[i+1]['frame'] if i+1<len(events) else len(raw['rows'])
        result.append((m['name'],e['frame'],end,e['atMs']))
    return result,start


def submit_clock(raw,c,flags):
    """Reconstruct every opt-in submit() time, including after no-draw waits.

    profile94 records the first sample from the monotonic clock and stores
    *all* subsequent gaps as float32. Check accumulated rounding against the
    independently recorded start/end of each callback. No optical timing.
    """
    if raw['overwritten']:raise ValueError('Truncated profile')
    submitted=flags['submitted']
    start=next(e['value'] for e in raw['events'] if e['kind']=='first-submit')
    times=np.full(len(submitted),np.nan)
    times[submitted]=start+np.cumsum(c['submitIntervalMs'][submitted],dtype=np.float64)
    if np.any(times<c['atMs']-.15) or np.any(times>c['atMs']+c['frameCpuMs']+.15):
        raise ValueError('Timing reconstruction crossed a callback boundary')
    return times


def wall_intervals(submits):
    # Wall time between actual main renders, including loading and menus.
    out=np.zeros_like(submits)
    drawn=np.isfinite(submits)
    times=submits[drawn]
    if len(times)>1:out[drawn]=np.diff(times,prepend=times[0])
    return out


def grouped(c,f,mask):
    # A pause interval is charged to neither action nor steady play. Waiting
    # and all active intervals, even if a region misses several draws, remain.
    playing=mask&~(f['paused']|f['background']|f['loading'])
    ok=playing&f['submitted']
    out=intervals(c['submitIntervalMs'][ok&(c['submitIntervalMs']>0)])
    if not out:return {}
    for key in ['callbackMs','rafMs','frameCpuMs','gpuMs','inputMs','simulationMs','stateMs','routeMs',
                'cameraMs','visibilityMs','castMs','effectsMs','npcMs','hudMs','calls','triangles',
                'geometryCount','textureCount','bufferDataBytes','bufferSubDataBytes','textureUploads',
                'compileMs','uploadMs','mainCalls','mainTriangles','mainMs',
                'reflect47Calls','reflect47Triangles','reflect47Ms','floorReflectionCalls',
                'floorReflectionTriangles','floorReflectionMs','keyToMoveMs','keyToDrawMs']:
        sel=playing if key in ['callbackMs','rafMs','frameCpuMs','keyToMoveMs','keyToDrawMs'] else ok
        if key in ['callbackMs','rafMs','gpuMs','keyToMoveMs','keyToDrawMs']:sel=sel&(c[key]>0)
        v=c[key][sel]
        if len(v):
            out[key]=float(v.mean())
            if key in ['frameCpuMs','gpuMs','keyToMoveMs','keyToDrawMs','callbackMs','rafMs','mainMs']:
                out[key+'95']=pct(v,.95);out[key+'50']=pct(v,.50);out[key+'N']=len(v)
    out['waitingN']=int((playing&f['waiting']).sum())
    out['heldMs']=float(c['movementPausedMs'][playing].sum())
    out['reflectN']=int((ok&(c['reflect47Calls']>0)).sum())
    out['floorN']=int((ok&(c['floorReflectionCalls']>0)).sum())
    for k in ['callbackMs','rafMs']:
        if k in out:out[k+'Fps']=1000/out[k]
    return out


def details(path):
    d=read(path)
    raw,c,flags=frames(d)
    ranges,origin=spans(d)
    scene=collections.defaultdict(list)
    phases=np.full(len(c['atMs']),'startup',dtype=object)
    changes=collections.defaultdict(list)
    submits=submit_clock(raw,c,flags)
    arrivals=[]
    active_frames=np.flatnonzero(flags['submitted']&~flags['background'])
    for name,i,j,t in ranges:
        phases[i:j]=name
        if name.startswith('play/'):
            scene[name[5:]].append((i,j))
        if name.startswith(('jump/','enter/','exit/','floor/')):
            # Includes no-draw callbacks, paused AB arrival, first upload and submit.
            action,key=name.split('/',1)
            target=('campus' if action in ('jump','exit') else
                    'sports-complex' if key.startswith('gym') else
                    'gallery-15f' if key=='dorm-F' else
                    'residence-15'+key[-1].lower()+'-102' if key.startswith('dorm-') else
                    'academic-building')
            visible=active_frames[active_frames.searchsorted(i):]
            # The old room may still draw while scene data is prepared.
            first=next((k for k in visible if 0<=int(c['scene'][k])<len(raw['scenes']) and
                        raw['scenes'][int(c['scene'][k])]==target),None)
            row={'action':name,'target':target,'atMs':float(t),'missing':first is None}
            if first is not None:
                seq=active_frames[active_frames.searchsorted(first):active_frames.searchsorted(j)][:4]
                row.update(firstMs=float(submits[first]-t),priorGapMs=float(c['submitIntervalMs'][first]),
                           row=int(first),crossedMarker=bool(first>=j),
                           nextMs=[float(v) for v in np.diff(submits[seq])])
                changes[name].append(row['firstMs'])
            arrivals.append(row)
    results={}
    for key,runs in [*scene.items(),('all',sum(scene.values(),[]))]:
        m=np.zeros(len(phases),dtype=bool)
        for i,j in runs:m[i:j]=True
        results[key]=grouped(c,flags,m)
    first=[e['atMs']+origin for e in raw['events'] if e['kind']=='first-submit']
    totals={'ready':d.get('start',{}).get('ready'),'first':first[0] if first else None,
        'heapMiB':d['log']['memory'][-1]['heap']/1048576 if d['log']['memory'][-1].get('heap') else None,
        'peakGeo':int(max(c['geometryCount'])),'peakTex':int(max(c['textureCount'])),
        'hidden':int(flags['background'].sum()),'paused':int(flags['paused'].sum()),
        'waiting':int(flags['waiting'].sum()),'unsubmitted':float(max(c['unsubmittedMs'])),
        'held':float(sum(c['movementPausedMs'])),'maxCpu':float(max(c['frameCpuMs'])),
        'maxCallback':float(max(c['callbackMs'])),'maxGapIncludingMenus':float(max(c['submitIntervalMs'])),
        'longTasks':len(d['log']['long']),'gpuN':raw['gpu']['samples'],
        'bufferMiB':raw['uploads']['bufferDataBytes']/1048576,
        'uploadMs':raw['uploads']['uploadMs'],'glCompileCallsMs':raw['uploads']['compileMs']}
    if d.get('metrics1'):
        memory=d['metrics1'].get('processMemory') or {}
        for k in ['rss','private','dedicated','shared']:
            if memory.get(k) is not None:totals[k+'MiB']=memory[k]/1048576
        totals.update({k:d['metrics1'].get(k) for k in ['JSHeapUsedSize','JSHeapTotalSize','nodes','jsEventListeners']})
        for key in ['TaskDuration','ScriptDuration','LayoutDuration','RecalcStyleDuration','ThreadTime']:
            if key in d['metrics1']:totals[key]=d['metrics1'][key]-d['metrics0'][key]
    reg=raw.get('regions')
    if reg:
        totals.update({'blocked':reg['blockedMs'],'stageMiB':reg['peakStagedBytes']/1048576,
            'remaining':reg['remaining'],'failed':sum(1 for p in reg['pages'] if p['failed'])})
        for key in ['readMs','publishMs','unpackMs','prepareMs','decodeMs','inflateMs','verifyMs','compactMs','workerMs','queueMs']:
            v=[p[key] for p in reg['pages'] if key in p]
            if len(v):totals[key]=sum(v);totals['max'+key]=max(v)
    for key in ['compile-async','map-dom','stream-resumed','route']:
        vals=[e['value'] for e in raw['events'] if e['kind']==key]
        if vals:totals[key]=statistics.median(vals);totals[key+'Max']=max(vals)
    for prefix in ['jump/','enter/','exit/','floor/']:
        vals=[t for k,v in changes.items() if k.startswith(prefix) for t in v]
        if vals:totals[prefix]=statistics.median(vals);totals[prefix+'95']=pct(vals,.95);totals[prefix+'Max']=max(vals)
    for label,prefixes in [('jumps',('jump/',)),('inside',('enter/','exit/','floor/'))]:
        observed=[a for a in arrivals if a['action'].startswith(prefixes)]
        totals[label+'Missing']=sum(a['missing'] for a in observed)
        totals[label+'Crossed']=sum(a.get('crossedMarker',False) for a in observed)
        second=[a['firstMs']+a['nextMs'][0] for a in observed if a.get('nextMs')]
        following=[gap for a in observed for gap in a.get('nextMs',())]
        if second:
            totals[label+'Second']=statistics.median(second)
            totals[label+'Second95']=pct(second,.95)
            totals[label+'NextMax']=max(following)
    for key in ['KeyM','KeyR','Escape','settings','resources','map','today','climate']:
        vals=[x['two'] for x in d['log']['ui'] if x['key']==key and 'two' in x]
        if vals:totals['ui/'+key]=statistics.median(vals);totals['ui/'+key+'95']=pct(vals,.95)
    high=[]
    for i in np.argsort(c['submitIntervalMs'])[-30:][::-1]:
        high.append({'row':int(i),'phase':phases[i],**{k:float(c[k][i]) for k in
            ['atMs','callbackMs','frameCpuMs','submitIntervalMs','gpuMs','mainMs','flags','uploadMs','visibilityMs','bufferDataBytes']}})
    return {'file':str(path),'scenes':results,'totals':totals,'changes':changes,'spikes':high,'arrivals':arrivals,
            'errors':d['info']['errors'],'httpErrors':d['info'].get('httpErrors',[]),'gpu':raw['gpu']}


def aggregate(samples):
    fields=set().union(*(q.keys() for q in samples))
    result={}
    for k in sorted(fields):
        vals=[q[k] for q in samples if q.get(k) is not None]
        if all(isinstance(v,dict) for v in vals):result[k]=aggregate(vals) if vals else None
        elif all(isinstance(v,(int,float)) for v in vals):result[k]=statistics.median(vals)
    return result


def summarize(files):
    runs=[details(f) for f in files]
    stats={k:aggregate([q[k] for q in runs]) for k in ['scenes','totals']}
    stats['changes']=aggregate([{k:statistics.median(v) for k,v in q['changes'].items()} for q in runs])
    return {'median':stats,'runs':runs}


if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('files',type=Path,nargs='+')
    ap.add_argument('-o',type=Path)
    ap.add_argument('--columns',default='n fps low1 low01 p50 p95 p99 max frameCpuMs gpuMs calls triangles')
    args=ap.parse_args()
    result=summarize(args.files)
    if args.o:args.o.write_text(json.dumps(result,ensure_ascii=False,indent=1),encoding='utf8')
    cols=args.columns.split()
    print(' '*17,*cols)
    for name,v in result['median']['scenes'].items():
        print(name.ljust(17),*(f'{v[k]:.2f}' if v.get(k)!=None else '-' for k in cols))
    print('rounds',len(result['runs']),'startup',result['median']['totals'].get('ready'))
    print('transitions',{k:round(v,1) for k,v in result['median']['changes'].items()})
