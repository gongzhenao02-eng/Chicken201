"""Timing of diagnostic substeps. Exclude skipped pairs and invalid stamps."""
import argparse
import gzip
import json
from pathlib import Path

import numpy as np


def group(rows, labels):
    elapsed = np.diff(rows, axis=1)
    result = {'count': len(rows)}
    for j, key in enumerate(labels[:-1]):
        x = elapsed[(rows[:, j] >= 0) & (rows[:, j+1] >= 0) & (elapsed[:, j] >= 0), j]
        if len(x):
            result[key] = dict(n=len(x), mean=x.mean(), p95=np.quantile(x, .95),
                               p99=np.quantile(x, .99), max=x.max())
    return result


def measure(folder):
    with gzip.open(folder/'stages.json.gz', 'rt', encoding='utf8') as f:
        capture=json.load(f)
    samples={k:np.array(v) for k,v in capture['values'].items()}
    labels=capture['markers']
    for suffix in ['idle','turn','walk','all']:
        samples[suffix]=np.concatenate([a for k,a in samples.items()
                                        if '-' in k and (suffix=='all' or k.endswith('-'+suffix))])
    report={name:group(values,labels) for name,values in samples.items()}
    print(folder.name,'CPU wall microseconds per call')
    print('step'.ljust(14),'idle  turn  walk   all   p99   max')
    for tag in labels[:-1]:
        if tag in report['all']:
            print(tag.ljust(13),*(f"{report[k][tag]['mean']*1000:5.1f}" if tag in report[k] else '    -'
                                  for k in ('idle','turn','walk','all')),
                  *(f"{report['all'][tag][stat]*1000:5.0f}" for stat in ('p99','max')))
    (folder/'stages.json').write_text(json.dumps(report, indent=2), encoding='utf8')


if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('folders', type=Path, nargs='+')
    for folder in p.parse_args().folders:
        measure(folder)
