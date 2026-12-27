"""Summarize V8 retained buffers in the dedicated test page, no global browser data."""
import argparse
import collections
import gzip
import json
from pathlib import Path

import numpy as np
from scipy.sparse import csr_matrix
from scipy.sparse.csgraph import breadth_first_order


def summarize(path):
    with gzip.open(path, 'rt', encoding='utf8') as stream:
        doc = json.load(stream)
    meta = doc['snapshot']['meta']
    fields = meta['node_fields']
    edge_fields = meta['edge_fields']
    types = meta['node_types'][fields.index('type')]
    edge_types = meta['edge_types'][edge_fields.index('type')]
    labels = doc['strings']
    nodes = np.array(doc.pop('nodes'), dtype=np.int64).reshape(-1, len(fields))
    edges = np.array(doc.pop('edges'), dtype=np.int64).reshape(-1, len(edge_fields))
    sizes = nodes[:, fields.index('self_size')]
    names = nodes[:, fields.index('name')]
    kinds = nodes[:, fields.index('type')]
    degree = nodes[:, fields.index('edge_count')]
    targets = edges[:, edge_fields.index('to_node')] // len(fields)
    modes = edges[:, edge_fields.index('type')]
    names_e = edges[:, edge_fields.index('name_or_index')]
    del doc

    # Shortest non-weak paths from the synthetic root are attribution hints.
    # Do not sum retained sizes of overlapping subtrees or claim dominance.
    strong = modes != edge_types.index('weak')
    src = np.repeat(np.arange(len(sizes), dtype=np.int32), degree)
    graph = csr_matrix((np.ones(np.count_nonzero(strong), dtype=np.bool_),
                        (src[strong], targets[strong])), shape=(len(sizes),)*2)
    _, parent = breadth_first_order(graph, 0, directed=True)
    edge_start = np.append(0, np.cumsum(degree))
    del graph, src

    def code(i):
        kind = types[kinds[i]]
        if 'string' in kind or kind in ['regexp', 'symbol', 'bigint', 'number', 'code']:
            return kind
        return labels[names[i]][:64]

    def path_to(i, limit):
        chain = [code(i)]
        for _ in range(limit):
            p = int(parent[i])
            if p <= 0:
                break
            first, end = edge_start[p:p+2]
            j = first + int(np.flatnonzero((targets[first:end] == i) & strong[first:end])[0])
            mode = edge_types[modes[j]]
            edge = str(names_e[j]) if mode in ('element', 'hidden') else labels[names_e[j]][:50]
            if edge not in ('__proto__', 'map', 'context', 'buffer') and not edge.isidentifier():
                edge = mode
            chain.append(code(p)+'.'+edge)
            i = p
        return chain

    # Count native payload once, even if multiple TypedArray views refer to it.
    payload = [i for i, name in enumerate(labels) if name in ('system / JSArrayBufferData','JSArrayBufferData')]
    mask = np.isin(names, payload) & (kinds == types.index('native'))
    order = np.argsort(-sizes)
    largest = []
    for i in order[:60]:
        largest.append({'bytes': int(sizes[i]), 'type': types[kinds[i]], 'chain': path_to(i, 14)})
    by_name = collections.defaultdict(lambda: [0, 0])
    totals = collections.defaultdict(lambda: [0, 0])
    for i in np.flatnonzero(mask & (sizes >= 32768)):
        key = ' <- '.join(path_to(i, 5)[2:])
        totals[key][0] += 1
        totals[key][1] += int(sizes[i])
    for i in np.flatnonzero((sizes >= 128) | (kinds == types.index('object'))):
        bucket = by_name[code(i)]
        bucket[0] += 1
        bucket[1] += int(sizes[i])

    def leading(data):
        return dict(sorted(data.items(), key=lambda v: -v[1][1])[:60])

    result = dict(nodes=len(nodes), edges=len(edges), totalSelf=int(sizes.sum()), buffers=int(mask.sum()),
                  backingStore=int(sizes[mask].sum()), largeBufferRoutes=leading(totals),
                  sampledNames=leading(by_name), largest=largest)
    target = path.with_suffix('').with_suffix('.json')
    target.write_text(json.dumps(result, indent=2, ensure_ascii=False), encoding='utf8')
    print(path, 'total MiB', round(result['totalSelf']/2**20, 2), 'array buffers',
          result['buffers'], round(result['backingStore']/2**20, 2))
    for name, (n, b) in list(result['largeBufferRoutes'].items())[:14]:
        print(n, round(b/2**20, 2), name)


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('files', nargs='+', type=Path)
    for item in ap.parse_args().files:
        summarize(item)
