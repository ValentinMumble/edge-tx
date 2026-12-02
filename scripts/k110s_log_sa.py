"""Makes the K110S (model21.yml) log while it is armed (SA) for 3 s in a row, throttle hold (SF) or not: its log switch L8
(k110s_log.py) was "not in hold (L4) and not disarmed (L5)", so a hold after a crash or to land ended the file and the
pack came in pieces (2 Dec 2026: three files for one pack). It is now "not disarmed" alone, still 3 s late so flipping
SA on the bench makes no log. Skips a model already changed (deploy.sh runs every script on the radio each time).
Backs the file up first.
Usage: k110s_log_sa.py <model21.yml> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

OLD = '      func: FUNC_AND\n      def: "!L4,!L5"\n'
NEW = '      func: FUNC_AND\n      def: "!L5,!L5"\n'

model = Path(sys.argv[1])
raw = model.read_bytes().decode('utf-8')
newline = '\r\n' if '\r\n' in raw else '\n'
text = raw.replace('\r\n', '\n')
assert re.search(r'^header: ?\n   name: "K110S"\n', text, re.M), 'not the K110S model'

# L8 is entry 7 of logicalSw (they count from 0 in the file), and the LOGS special function runs on it.
found = re.search(r'^logicalSw: ?\n', text, re.M)
assert found, 'no logicalSw'
end = re.compile(r'^[a-zA-Z]\w*:', re.M).search(text, found.end())
block = text[found.end():end.start() if end else len(text)]
entry = re.search(r'^   7:\n((?:      .*\n)*)', block, re.M)
assert entry, 'no L8'
assert re.search(r'^      swtch: "L8"\n      func: LOGS\n', text, re.M), 'the log does not run on L8'
if entry.group(1).startswith(NEW):
    print(f'{model}: it logs on SA alone already')
    sys.exit(0)
assert entry.group(1).startswith(OLD), f'L8 is not "!L4,!L5": {entry.group(1)[:60]!r}'
assert '      delay: 30\n' in entry.group(1), 'L8 is not 3 s late'
changed = entry.group(0).replace(OLD, NEW, 1)
start = found.end() + entry.start()
text = text[:start] + changed + text[start + len(entry.group(0)):]

if len(sys.argv) > 2:
    backup = Path(sys.argv[2])
    backup.mkdir(parents=True, exist_ok=True)
    shutil.copy2(model, backup / model.name)
model.write_bytes(text.replace('\n', newline).encode('utf-8'))
print(f'{model}: it logs while armed (SA) for 3 s, throttle hold or not (L8)')
