"""Associate a delayed tablet hitch with the *whole* open and close animation.

Browser presentation feedback can continue while a tab blocks and stop in a
static menu. Never count this as unique content or physical frame cadence.
"""
from collections import defaultdict, Counter
from pathlib import Path
import gzip
import json
import sys
from trace_stats import events


def analyze(folder):
    with gzip.open(folder/'timings.json.gz','rt',encoding='utf8') as f:
        probe=json.load(f)
    assert not probe['lost']
    log=probe['log']
    perf={m['name']:m['t'] for m in log['markers']}
    marks,threads,processes={}, {}, {}
    stack=defaultdict(list)
    costs=[]
    swaps=defaultdict(set)
    counters=Counter()
    for ev in events(folder/'timeline.json.gz'):
        n=ev.get('name','')
        pid=ev.get('pid')
        k=pid,ev.get('tid')
        stamp=ev.get('ts',0)/1000
        phase=ev['ph']
        if phase=='M':
            if n=='thread_name':threads[k]=ev['args']['name']
            if n=='process_name':processes[pid]=ev['args']['name']
        if n.startswith('dku104/'):marks[n[7:]]=(stamp,k)
        if n=='Display::FrameDisplayed':swaps[pid].add(stamp)
        if phase=='B':stack[k].append((stamp,n))
        if phase=='X':t=stamp;dt=ev.get('dur',0)/1000
        elif phase=='E' and stack[k]:
            t,n=stack[k].pop()
            dt=stamp-t
        else:continue
        if dt>.2:
            costs.append((t,t+dt,k,n))
            counters[n]+=1
    ref,main=marks['trace-begin']
    shift=ref-perf['trace-begin']
    assert abs(marks['trace-end'][0]-perf['trace-end']-shift)<2
    clock=sorted(t-shift for t in next(iter(swaps.values()))) if len(swaps)==1 else []
    callbacks=log['callbacks']
    def gaps(samples,start,end):
        return sorted([(round(b-a,2),round(a-start,2),round(b-start,2)) for a,b in zip(samples,samples[1:]) if b>=start and a<=end],reverse=True)
    intervals=[]
    print(folder.name,len(clock),'distinct presentation times',log['visibility'])
    if 'raise/0' in perf:
        marks=[(r['name'],r['t']) for r in log['markers'] if r['name'].startswith(('raise/','settings/','climate/','choose/','close/','trace-end'))]
        runs=[[(f'{i}-{k}',t,next_t)] for i,((k,t),(_,next_t)) in enumerate(zip(marks,marks[1:]))]
    elif 'open-low' in perf:
        marks=[(r['name'],r['t']) for r in log['markers'] if r['name'].startswith(('open-','choose-','close-','trace-end'))]
        runs=[[(f'{i}-{k}',t,next_t)] for i,((k,t),(_,next_t)) in enumerate(zip(marks,marks[1:]))]
    elif 'enter/gym' in perf:
        marks=[(r['name'],r['t']) for r in log['markers'] if r['name'].startswith(('enter/','exit/','menu/','floor/','trace-end'))]
        runs=[[(f'{i}-{k}',t,next_t)] for i,((k,t),(_,next_t)) in enumerate(zip(marks,marks[1:]))]
    elif 'lap/0' in perf:
        # Position keys such as enter/dorm-A intentionally repeat across laps.
        marks=[(r['name'],r['t']) for r in log['markers'] if r['name'].startswith(('enter/','exit/','menu/','trace-end'))]
        runs=[[(f'{i}-{k}',t,next_t)] for i,((k,t),(_,next_t)) in enumerate(zip(marks,marks[1:]))]
    else:
        runs=[[(f'open-{i}',perf[f'open-{i}'],perf[f'close-{i}']),
               (f'close-{i}',perf[f'close-{i}'],perf.get(f'open-{i+1}',perf['trace-end']))] for i in range(3)]
    for group in runs:
        for label,start,end in group:
            frames=gaps(callbacks,start,end)
            feedback=gaps(clock,start,min(start+360,end))
            ui=[v for v in log['ui'] if start<=v['start']<end]
            segments=[]
            for gap,x,y in frames[:4]:
                if gap<12:break
                a,b=start+x+shift,start+y+shift
                lanes=defaultdict(list)
                for t,stop,k,n in costs:
                    overlap=min(stop,b)-max(t,a)
                    if overlap<.6:continue
                    pid,_=k
                    lane='main' if k==main else 'gpu' if 'GPU' in processes.get(pid,'') else 'other'
                    lanes[lane].append((round(overlap,2),n,threads.get(k,''),round(t-shift-start,2),round(stop-t,2)))
                by_lane={key:sorted(values,reverse=True)[:90] for key,values in lanes.items()}
                segments.append(dict(gap=gap,begin=x,end=y,lanes=by_lane))
            def prominent(lane):
                if not segments:return ''
                values=segments[0]['lanes'].get(lane,[])
                common={'RunTask','Scheduler::RunTask','GPUTask','CommandBuffer::Flush','WebGL',
                        'GpuChannel::ExecuteDeferredRequest','CommandBufferStub::OnAsyncFlush',
                        'CommandBufferService:PutChanged','v8.callFunction','ThreadControllerImpl::RunTask',
                        'BlinkScheduler_OnTaskCompleted','ProxyMain::BeginMainFrame'}
                rows=[row for row in values if row[1] not in common and row[-1]<2000] or values
                return ','.join(f'{n}={ms}' for ms,n,*_ in rows[:3])
            intervals.append(dict(label=label,start=start,end=end,events=ui,callbacks=frames[:8],
                                  earlyFeedback=feedback[:8],segments=segments))
            print(label,frames[:2],'main',prominent('main'),'gpu',prominent('gpu'))
    (folder/'first-panel.json').write_text(json.dumps(intervals,ensure_ascii=False,indent=2),encoding='utf8')


if __name__=='__main__':
    for name in sys.argv[1:]:analyze(Path(name))
