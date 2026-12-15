"""Puts the date and time back in the GX10's top bar (gx10_model.py dropped them: five widgets fit, six did on the
TX16S), as the fourth of the five on both models. On the M2 EVO (model20.yml) the link quality makes room: the Cockpit's
TELE light shows telemetry coming in, and the link alarms stay. The K110S (model21.yml) had the place free.
Skips a model that has them already (deploy.sh runs every script on the radio each time). Backs the files up first.
Usage: gx10_clock.py <card folder> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None

CLOCK = '''         widgetName: "Date Time"
         widgetData: 
            options: 
               0:
                  type: Color
                  value: 
                     color: COLIDX1
'''

for name in ['model20.yml', 'model21.yml']:
    model = card / 'MODELS' / name
    raw = model.read_bytes().decode('utf-8')
    newline = '\r\n' if '\r\n' in raw else '\n'
    text = raw.replace('\r\n', '\n')
    topbar = re.search(r'^topbarData: *\n   zones: *\n((?:      .*\n)+)', text, re.M)
    assert topbar, f'{name}: no top bar'
    if 'Date Time' in topbar.group(1):
        print(f'{name}: the date and time are in the top bar already')
        continue
    # Each place (0 to 4) with its widget's lines.
    parts = re.split(r'^      (\d): *\n', topbar.group(1), flags=re.M)
    assert parts[0] == '', f'{name}: the top bar is not as expected'
    zones = {int(place): lines for place, lines in zip(parts[1::2], parts[2::2])}
    holds = {place: re.search(r'widgetName: "?([^"\n]*?)"? *\n', lines).group(1) for place, lines in zones.items()}
    if holds.get(2) == 'Link' and holds.get(3) == 'Timers':
        zones[2] = zones.pop(3)
    if 3 in zones:
        print(f'{name}: the top bar was changed on the radio, so the date and time are not added: {holds}')
        continue
    zones[3] = CLOCK
    bar = ''.join(f'      {place}:\n{lines}' for place, lines in sorted(zones.items()))
    text = text[: topbar.start(1)] + bar + text[topbar.end(1) :]
    if backup and not (backup / 'MODELS' / name).exists():
        (backup / 'MODELS').mkdir(parents=True, exist_ok=True)
        shutil.copy2(model, backup / 'MODELS' / name)
    model.write_bytes(text.replace('\n', newline).encode('utf-8'))
    print(f'{name}: the date and time in the top bar' + (', in place of the link quality' if holds.get(2) == 'Link' else ''))
