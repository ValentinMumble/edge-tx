"""Gives the K110S (model21.yml) the M2 EVO's rescue call: a special function playing lq.wav once when SH is held down
(the rescue, k110s_rescue.py), as the M2 EVO's function 9 does. On 2 Dec 2026 the K110S's rescue made no sound. It goes
after the model's last special function, so none moves. Skips a model already changed (deploy.sh runs every script on
the radio each time). Backs the file up first.
Usage: k110s_rescue_sound.py <model21.yml> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

CALL = '      swtch: "SH2"\n      func: PLAY_TRACK\n      def: "lq,1,1x"\n'

model = Path(sys.argv[1])
raw = model.read_bytes().decode('utf-8')
newline = '\r\n' if '\r\n' in raw else '\n'
text = raw.replace('\r\n', '\n')
assert re.search(r'^header: ?\n   name: "K110S"\n', text, re.M), 'not the K110S model'

found = re.search(r'^customFn: ?\n', text, re.M)
assert found, 'no customFn'
end = re.compile(r'^[a-zA-Z]\w*:', re.M).search(text, found.end())
assert end, 'customFn is the last block'
block = text[found.end():end.start()]
entries = re.findall(r'^   (\d+):\n((?:      .*\n)*)', block, re.M)
assert entries and ''.join(f'   {number}:\n{body}' for number, body in entries) == block, 'a special function the script cannot read'
if any(body == CALL for _, body in entries):
    print(f'{model}: the rescue is called already')
    sys.exit(0)
assert not any('"SH2"' in body for _, body in entries), 'SH down does something already'
slot = max(int(number) for number, _ in entries) + 1
assert slot < 64, 'no special function left'
text = text[:end.start()] + f'   {slot}:\n{CALL}' + text[end.start():]

if len(sys.argv) > 2:
    backup = Path(sys.argv[2])
    backup.mkdir(parents=True, exist_ok=True)
    shutil.copy2(model, backup / model.name)
model.write_bytes(text.replace('\n', newline).encode('utf-8'))
print(f'{model}: the rescue (SH down) plays lq.wav, special function {slot}')
