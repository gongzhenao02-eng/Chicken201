"""Summarise physical key events, completed ticks, and submitted avatar/camera poses."""
import argparse
from pathlib import Path
import json
import numpy as np
from analyze import read, pct


def report(folder):
    runs=[]
    for path in sorted(folder.glob('motion-*.json.gz')):
        raw=read(path)
        frames=np.asarray(raw['frames'])
        taps=raw['taps']
        air=raw['jumps']
        assert len(taps)==24 and len(air)==6 and raw['board']['n']>0
        assert not raw['info']['errors'] and not raw['info']['crashes']
        assert all(t[key] is not None for key in ['logical','render','camera'] for t in taps)
        out={'run':path.stem,'frames':len(frames),'taps':len(taps),'jumps':len(air),
             'repeatedAir':sum(j['still'] for j in air)/sum(j['n']-1 for j in air),
             'repeatedBoard':raw['board']['ratio'],'jumpHeight':np.mean([j['peak'] for j in air]),
             'jumpDelay':np.mean([j['lag'] for j in air]),'jumpDelay95':pct([j['lag'] for j in air],.95),
             'offscreen':int(np.count_nonzero(frames[:,16]==0))}
        for key in ['logical','render','camera']:
            times=[t[key] for t in taps]
            out[key]=np.mean(times)
            out[key+'P50']=pct(times,.5)
            out[key+'P95']=pct(times,.95)
        marks={m['name']:m['t'] for m in raw['markers']}
        for key,end in [('walk','run'),('run','board'),('board','reset'),('fast-board','turn')]:
            trace=frames[(frames[:,0]>=marks[key])&(frames[:,0]<marks[end])]
            mask=np.hypot(trace[:,13],trace[:,14])> (60 if key=='fast-board' else .35)
            times=np.diff(trace[:,0])
            good=mask[1:]&mask[:-1]&(times>0)
            step=np.linalg.norm(np.diff(trace[:,6:8],axis=0),axis=1)[good]
            if len(step):
                out[key+'Distance']=step.sum()
                out[key+'PeakStep']=step.max()
                out[key+'MedianStep']=pct(step,.5)
                out[key+'Repeat']=float(np.mean(step<1e-6))
        runs.append(out)
    assert runs
    median={key:float(np.median([r[key] for r in runs])) for key in runs[0]
            if key!='run' and all(key in r for r in runs)}
    (folder/'summary.json').write_text(json.dumps({'runs':runs,'median':median},indent=2),encoding='utf-8')
    print(folder.name,'rounds',len(runs),*[round(median[k],4) for k in
       ('repeatedAir','repeatedBoard','jumpHeight','jumpDelay','logical','render','camera','renderP95','fast-boardPeakStep')])
    return median


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folders',nargs='+',type=Path)
    for f in p.parse_args().folders:report(f)
