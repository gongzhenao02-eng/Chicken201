"""Segment a CDP timeline by actual panel key/click events. Durations overlap."""
from collections import defaultdict
import gzip
import json
from pathlib import Path
import sys
from trace_stats import events


def summarize(path):
    with gzip.open(path/'timings.json.gz','rt',encoding='utf-8') as f:
        data=json.load(f)
    log=data['log']
    assert not data['lost']
    markers={m['name']:m['t'] for m in log['markers']}
    times=sorted((t,k) for k,t in markers.items())
    stack=defaultdict(list)
    processes,threads,intervals,stamps={},{},[],{}
    for ev in events(path/'timeline.json.gz'):
        name,ph=ev.get('name',''),ev.get('ph','')
        ts=ev.get('ts',0)/1000
        pid,tid=pair=ev.get('pid'),ev.get('tid')
        if ph=='M':
            if name=='process_name':processes[pid]=ev['args']['name']
            if name=='thread_name':threads[pair]=ev['args']['name']
        if name.startswith('dku104/'):
            stamps[name[7:]]=(ts,pair)
        if ph=='B':stack[pair].append((name,ts))
        elif ph=='E' and stack[pair]:
            name,t=stack[pair].pop()
            if ts-t>.5:intervals.append((t,ts,pair,name))
        elif ph=='X' and ev.get('dur',0)>500:
            intervals.append((ts,ts+ev['dur']/1000,pair,name))
    ref,main=stamps['trace-begin']
    base=ref-markers['trace-begin']
    assert abs(stamps['trace-end'][0]-markers['trace-end']-base)<2
    pages=[]
    for (t,k),(end,_) in zip(times,times[1:]):
        if not k.startswith('open/'):continue
        event=next(q for q in log['ui'] if t<=q['start']<end and q.get('two'))
        a=event['start']+base
        b=a+event['two']
        top=defaultdict(list)
        for start,stop,(pid,tid),name in intervals:
            overlap=min(b,stop)-max(a,start)
            if overlap<.5:continue
            proc=processes.get(pid,'')
            key=('renderer' if (pid,tid)==main else 'GPU process' if 'GPU' in proc else 'other')
            top[key].append((round(overlap,2),name,threads.get((pid,tid),''),
                             round(start-a,2),round(stop-start,2)))
        pages.append(dict(key=k,ms=round(b-a,2),handlerToTask=round(event.get('task',0),2),
            event=event,intervals={key:sorted(items,reverse=True)[:30] for key,items in top.items()}))
    assert len(pages)==27
    (path/'panels.json').write_text(json.dumps(pages,ensure_ascii=False,indent=2),encoding='utf8')
    print(path.name,len(pages),'open actions',log['visibility'])
    remove={'RunTask','Scheduler::RunTask','GPUTask','CommandBuffer::Flush','WebGL',
            'GpuChannel::ExecuteDeferredRequest','CommandBufferStub::OnAsyncFlush',
            'CommandBufferService:PutChanged','v8.callFunction','ThreadControllerImpl::RunTask',
            'BlinkScheduler_OnTaskCompleted','ProxyMain::BeginMainFrame'}
    for p in sorted(pages,key=lambda x:-x['ms'])[:10]:
        def top(lane):
            rows=p['intervals'].get(lane,[])
            return ','.join(f'{name}={n}' for n,name,*_ in ([r for r in rows if r[1] not in remove] or rows)[:2])
        print(p['key'],p['ms'],p['handlerToTask'],'main',top('renderer'),'gpu',top('GPU process'),'other',top('other'))


if __name__=='__main__':
    for name in sys.argv[1:]:summarize(Path(name))
