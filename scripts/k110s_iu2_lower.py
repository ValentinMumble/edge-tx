"""Takes the K110S's IU2 (model21.yml, curve "IU2" on CH3) down again, to 70 % at mid stick and 75 % at the ends
(EdgeTX's 40 and 50), from 75 and 80 (k110s_iu2_power.py): on 23 Nov 2026 IU2 still felt too strong to use, with its
pitch softened too (k110s_idle_pitch.py). That day's logs hovered every idle up at about the same pitch, so the head
speed changes little with the throttle and the hover should stay at about +25 % stick. IU3 stays 90 %. Skips a model
already changed (deploy.sh runs every script on the radio each time). Backs the file up first.
Usage: k110s_iu2_lower.py <model21.yml> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

OLD = [60, 50, 50, 50, 60]
NEW = [50, 40, 40, 40, 50]
# k110s_iu2_softer.py lowers it again after.
SOFTER = [40, 30, 30, 30, 40]

model = Path(sys.argv[1])
raw = model.read_bytes().decode('utf-8')
newline = '\r\n' if '\r\n' in raw else '\n'
text = raw.replace('\r\n', '\n')
assert re.search(r'^   name: "K110S" *$', text, re.M), 'not the K110S model'


def section(name: str) -> tuple[int, int]:
    """Where a top-level block sits: from its first entry to the next top-level key."""
    found = re.search(rf'^{name}: *\n', text, re.M)
    assert found, f'no {name} in the model'
    end = re.compile(r'^[a-zA-Z]\w*:', re.M).search(text, found.end())
    return found.end(), end.start() if end else len(text)


start, end = section('curves')
curves = {
    int(number): dict(re.findall(r'^      (\w+): *(.*?) *$', body, re.M))
    for number, body in re.findall(r'^   (\d+): *\n((?:      .*\n)*)', text[start:end], re.M)
}
first = None
offset = 0
for number in range(32):
    curve = curves.get(number, {'type': '0', 'points': '0', 'name': '""'})
    count = int(curve['points']) + 5
    if curve['name'].strip('"') == 'IU2':
        assert curve['type'] == '0' and count == 5, 'the IU2 curve is not a standard curve of 5 points'
        first = offset
    offset += count if curve['type'] == '0' else count * 2 - 2
assert first is not None, 'no IU2 curve'

start, end = section('points')
block = text[start:end]
entries = re.findall(r'^   (\d+): *\n      val: (-?\d+) *\n', block, re.M)
assert len(entries) == block.count('val:'), 'a point the script cannot read'
points = {int(index): int(value) for index, value in entries}
now = [points.get(first + step, 0) for step in range(5)]
if now in (NEW, SOFTER):
    print(f'{model}: IU2 is already 70 %')
    sys.exit(0)
assert now == OLD, f'IU2 is {now}, not the {OLD} this script expects'
for step, value in enumerate(NEW):
    points[first + step] = value
listing = ''.join(f'   {index}:\n      val: {value}\n' for index, value in sorted(points.items()) if value != 0)
text = text[:start] + listing + text[end:]

if len(sys.argv) > 2:
    backup = Path(sys.argv[2])
    backup.mkdir(parents=True, exist_ok=True)
    shutil.copy2(model, backup / model.name)
model.write_bytes(text.replace('\n', newline).encode('utf-8'))
print(f'{model}: IU2 {now} → {NEW}, 70 % (75 at the ends)')
