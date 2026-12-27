"""Join DevTools long tasks to page/gpu activity in the cold boot trace."""
import gzip
import json
from collections import defaultdict
from pathlib import Path
import sys
from trace_stats import events


def stats(directory):
    with gzip.open(directory/'timings.json.gz','rt',encoding='utf8') as f:
        data=json.load(f)
    assert not data['lost']
    log=data['log']
    queue=defaultdict(list)
    stamps={}
    costs=[]
    threads={}
    procs={}
    for e in events(directory/'timeline.json.gz'):
        n=e.get('name','')
        pid=e.get('pid')
        pair=pid,e.get('tid')
        phase=e.get('ph');ts=e.get('ts',0)/1000
        if phase=='M':
            if n=='thread_name':threads[pair]=e['args']['name']
            if n=='process_name':procs[pid]=e['args']['name']
        if n.startswith('dku104/'):stamps[n[7:]]=(ts,pair)
        if phase=='B':queue[pair].append((n,ts))
        if phase=='X':t=ts;dt=e.get('dur',0)/1000
        elif phase=='E' and queue[pair]:
            n,t=queue[pair].pop()
            dt=ts-t
        else:continue
        if dt>=.5:costs.append((t,dt,pair,n))
    perf={m['name']:m['t'] for m in log['markers']}
    t0,main=stamps['trace-begin']
    base=t0-perf['trace-begin']
    assert abs(stamps['trace-end'][0]-perf['trace-end']-base)<2
    def window(a,b):
        rows=defaultdict(list)
        for t,dt,k,name in costs:
            start=t-base
            length=min(b,start+dt)-max(a,start)
            if length<.5:continue
            proc=procs.get(k[0],'')
            lane='main' if k==main else 'gpu' if 'GPU' in proc else 'worker' if main[0]==k[0] else 'browser'
            rows[lane].append([round(length,2),name,threads.get(k),round(start,2),round(dt,2)])
        return {k:sorted(v,reverse=True)[:80] for k,v in rows.items()}
    rows=[]
    print(directory.name,data['launch']['ready'],'ms',log['visibility'])
    # A blocked GPU process can stop animation callbacks without a renderer
    # Long Task. Record both streams, without adding their durations.
    stamps=[row[0] for row in log.get('submits',[])]
    gaps=[(t,end-t,'submit-gap') for t,end in zip(stamps,stamps[1:]) if end-t>=33.3]
    tasks=[(t,ms,'task') for t,ms,*_ in log['long']]
    for t,ms,kind in tasks+gaps:
        table=window(t,t+ms)
        rows.append(dict(time=t,ms=ms,kind=kind,lanes=table))
        ignore={'RunTask','Scheduler::RunTask','GPUTask','CommandBuffer::Flush','WebGL','FunctionCall',
            'GpuChannel::ExecuteDeferredRequest','CommandBufferStub::OnAsyncFlush','V8.Execute',
            'CommandBufferService:PutChanged','v8.callFunction','ThreadControllerImpl::RunTask',
            'BlinkScheduler_OnTaskCompleted','ProxyMain::BeginMainFrame','V8.RunMicrotasks','RunMicrotasks'}
        def brief(k):
            hot=[v for v in table.get(k,[]) if v[1] not in ignore and v[4]<4000]
            return ','.join(f'{n}={x}' for x,n,*_ in hot[:2])
        print(kind,round(t),round(ms),'main',brief('main'),'gpu',brief('gpu'),'browser',brief('browser'))
    (directory/'boot-tasks.json').write_text(json.dumps(rows,ensure_ascii=False,indent=1),encoding='utf8')


if __name__=='__main__':
    for name in sys.argv[1:]:stats(Path(name))
