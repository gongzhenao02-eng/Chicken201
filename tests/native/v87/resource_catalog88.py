"""Exercise the resource compiler without writing any game or public catalog files."""
import json
from pathlib import Path
import sys
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[3]/'tools/native'))
import life

targets=json.loads(Path('server/src/main/resources/landmarks.json').read_text())
resources=life.rows('data/campus-resources.tsv')
checks=life.rows('shared/life/checks.tsv')
original=life.resource_entries({'targets':targets})
assert len(original)==len(resources)
published=json.loads(Path('server/src/main/resources/static/journal/services.json').read_text())
for row,key,_,check,checked in original:
    assert published[key]['url']==check['url']==row['url']
    assert published[key]['checked']==checked

# Synthetic rows are only ever present in memory. Use the recorded date for
# the original URL; a newly added resource must not inherit a default date.
extra=dict(resources[0],id='local-resource-fixture',category='Local test')
target=dict(targets['resource:'+resources[0]['id']],id='resource:'+extra['id'],resource=extra)
example={'targets':{**targets,target['id']:target}}
key='resource:'+resources[0]['id']
date=published[key]['checked']
updated=[dict(r,checked=date) if r['url']==extra['url'] else r for r in checks]
read=life.rows
def compile_entries(entries,audit):
    values={'data/campus-resources.tsv':entries,'shared/life/checks.tsv':audit}
    with patch.object(life,'rows',lambda p:values[p] if p in values else read(p)):
        return life.resource_entries(example)

assert len(compile_entries([*resources,extra],updated))==len(original)+1
cases=[
    (resources[1:]+[extra],updated),
    (resources+[resources[0]],updated),
    (resources+[extra],[r for r in updated if r['url']!=extra['url']]),
    (resources+[extra],[dict(r,checked='') for r in updated]),
    (resources+[extra],updated+[updated[0]]),
]
for entries,audit in cases:
    try:
        compile_entries(entries,audit)
    except ValueError:
        continue
    raise AssertionError('accepted an incomplete or ambiguous resource directory')
print('Verified',len(original),'public records, one in-memory extension and',len(cases),'invalid cases')
