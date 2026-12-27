"""Locate every >50 ms gap relative to the measured game callbacks.

The callback is a wall-clock envelope. It can include waiting in the WebGL
driver or being descheduled. The remainder includes browser work, UI, GC,
the GPU queue and ordinary pacing. Neither quantity measures pure CPU time.
"""
import argparse
import csv
import json
from math import isclose
from pathlib import Path
import numpy as np
from analyze import frames, read, submit_clock
from gaps import LABELS

SIDE = {'before': '原版', 'after': '优化版'}
COLUMNS = {
    'group':'分类', 'fromPhase':'上一区段', 'toPhase':'当前区段', 'earlier':'上次提交行',
    'later':'本次提交行', 'startMs':'间隔起点 ms','endMs':'间隔终点 ms',
    'gapMs':'提交间隔 ms','skippedCallbacks':'未提交回调数','insideMs':'帧函数内墙钟 ms',
    'outsideMs':'帧函数外墙钟 ms','previousTailMs':'上次提交后的帧尾 ms',
    'throughMs':'中间回调函数内 ms','lastHeadMs':'当前回调至提交 ms',
    'mainMs':'主通道 ms','reflect47Ms':'室外反射 ms','floorReflectionMs':'地板反射 ms',
    'visibilityMs':'可见性 ms','npcMs':'NPC ms','castMs':'主角 ms','simulationMs':'模拟 ms',
    'hudMs':'HUD ms','compileMs':'编译相关 API ms','uploadMs':'上传相关 API ms',
    'gpuMs':'本次主通道 GPU 样本 ms'
}
PASSES=('mainMs','reflect47Ms','floorReflectionMs','visibilityMs','npcMs','castMs','simulationMs',
        'hudMs','compileMs','uploadMs')


def envelopes(raw,c,f):
    stamps=submit_clock(raw,c,f)
    ids=np.flatnonzero(f['submitted'])
    prev,curr=ids[:-1],ids[1:]
    start=c['atMs']
    end=start+c['frameCpuMs']
    if np.any(start[1:]+.01 < end[:-1]):
        raise ValueError('Overlapping callback spans')
    gaps=stamps[curr]-stamps[prev]
    tail=np.maximum(end[prev]-stamps[prev],0)
    head=np.maximum(stamps[curr]-start[curr],0)
    prefix=np.concatenate(([0.],np.cumsum(c['frameCpuMs'],dtype=np.float64)))
    through=prefix[curr]-prefix[prev+1]
    inside=tail+through+head
    if np.any(inside > gaps+.15) or np.any(through<-.01):
        raise ValueError('A callback crosses a submission by more than the profile tolerance')
    # At the timestamp quantization boundary, leave no negative remainder.
    outside=np.maximum(0,gaps-inside)
    return prev,curr,tail,through,head,outside


def split(path,events):
    raw,c,f=frames(read(path))
    a,b,tail,through,head,outside=envelopes(raw,c,f)
    stamps=submit_clock(raw,c,f)
    slow=np.flatnonzero(stamps[b]-stamps[a]>50)
    if len(slow)!=len(events):
        raise ValueError('Stall count disagrees with gaps.json')
    for i,event in zip(slow,events):
        j,k=int(a[i]),int(b[i])
        assert (j,k)==(event['earlier'],event['later'])
        dt=float(stamps[k]-stamps[j])
        assert isclose(dt,event['gapMs'],abs_tol=.001)
        data=dict(event,insideMs=float(dt-outside[i]),outsideMs=float(outside[i]),
                  previousTailMs=float(tail[i]),throughMs=float(through[i]),lastHeadMs=float(head[i]))
        assert isclose(data['insideMs'],data['previousTailMs']+data['throughMs']+data['lastHeadMs'],abs_tol=.15)
        # Spans for callbacks AFTER the preceding submission, including the
        # incoming callback. Wall time of GL calls is nested inside passes.
        for field in PASSES:
            data[field]=float(c[field][j+1:k+1].sum())
        data['gpuMs']=float(c['gpuMs'][k]) or None
        yield data


def between(path):
    # This is outside the profile ring, after readout and before changing
    # documents. It includes capture overhead and any deliberate SW wait.
    # It is intentionally distinct from both FPS and warm boot time.
    f=path.with_name(path.name.replace('.json.gz','-warm.json.gz'))
    if not f.exists():
        return None
    cold=read(path)
    warm=read(f)
    end=next((r for r in reversed(cold['log']['memory']) if r['label']=='end'),None)
    if not end:
        return None
    a=cold['start']['originMs']+end['t']
    b=warm['start']['originMs']
    return dict(fromMs=a,toMs=b,betweenMs=b-a,warmReadyMs=warm['start']['ready'],
                afterToReadyMs=b-a+warm['start']['ready'],controlled=end['sw'])


def report(folder):
    source=json.loads((folder/'gaps.json').read_bytes())
    out={}
    for side,edition in SIDE.items():
        out[side]=[]
        for run in source[side]:
            file=run['file']
            events=list(split(folder/side/file,run['stalls']))
            events.sort(key=lambda e:e['gapMs'],reverse=True)
            audit={}
            for group in LABELS:
                subset=[e for e in events if group=='all' or e['group']==group]
                rows=run['buckets'][group]
                assert len(subset)==rows['over50']
                audit[group]={'n':len(subset),'seconds':rows['s'],
                    'insideMs':sum(e['insideMs'] for e in subset),
                    'outsideMs':sum(e['outsideMs'] for e in subset),
                    'largestMs':subset[0]['gapMs'] if subset else None}
            print(edition,file,len(events),'play',audit['play']['n'],'worst',
                  round(audit['play']['largestMs'] or 0,1))
            bridge=between(folder/side/file)
            out[side].append(dict(file=file,summary=audit,stalls=events,bridge=bridge))
    (folder/'tails.json').write_text(json.dumps(out,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    with (folder/'tails.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.writer(f)
        writer.writerow(['版本','文件',*COLUMNS.values()])
        for k,label in SIDE.items():
            for run in out[k]:
                for r in run['stalls']:
                    row=dict(r,group=LABELS[r['group']])
                    writer.writerow([label,run['file'],*[row[field] for field in COLUMNS]])
    return out


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders',type=Path,nargs='+')
    for item in parser.parse_args().folders:
        print(item.name)
        report(item)
