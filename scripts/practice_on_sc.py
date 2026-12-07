"""Moves the practice rates (practice_rates.py) from SG up to SC, beside the self-level, on the M2 EVO (model20.yml) and
the K110S (model21.yml): SC up flies full rates, SC middle the practice rates, SC down self-level on practice rates (the
self-level stays on SC down, the K110S's 6G mode too). One 3-way switch for both, so the GX10 (where SG springs back)
needs no button for them. Their four lines (aileron, elevator, rudder, the pitch on CH6) go from "SG0" to "!SC0" (SC not
up), the "low rates" call when arming on them (practice_arm_warning.py) from "SA2,SG0" to "SA2,!SC0", and SG leaves the
start-up switch check (sg_warning.py): SC, already wanted up, covers it. Skips a model already changed (deploy.sh runs
every script on the radio each time). Backs the files up first.
Usage: practice_on_sc.py <card folder> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None
LINES = 4

for name in ['model20.yml', 'model21.yml']:
    model = card / 'MODELS' / name
    raw = model.read_bytes().decode('utf-8')
    newline = '\r\n' if '\r\n' in raw else '\n'
    text = raw.replace('\r\n', '\n')
    if '"SG0"' not in text and 'swtch: "!SC0"' in text:
        print(f'{name}: the practice rates are already on SC')
        continue
    assert text.count('swtch: "SG0"') == LINES, f'{name}: not the {LINES} practice lines on SG0 this script expects'
    assert text.count('def: "SA2,SG0"') == 1, f'{name}: no "low rates" call on SA2,SG0'
    assert text.count('SG0') == LINES + 1, f'{name}: SG0 is used somewhere else too'
    text = text.replace('swtch: "SG0"', 'swtch: "!SC0"').replace('def: "SA2,SG0"', 'def: "SA2,!SC0"')
    check = re.search(r'^switchWarning: *\n((?:   .*\n)*)', text, re.M)
    assert check, f'{name}: no start-up switch check'
    assert re.search(r'^   SC: *\n      pos: up *\n', check.group(1), re.M), f'{name}: SC is not wanted up at start-up'
    sg = re.search(r'^   SG: *\n      pos: \w+ *\n', check.group(1), re.M)
    if sg:
        start = check.start(1) + sg.start()
        text = text[:start] + text[start + len(sg.group(0)) :]
    if backup:
        (backup / 'MODELS').mkdir(parents=True, exist_ok=True)
        shutil.copy2(model, backup / 'MODELS' / name)
    model.write_bytes(text.replace('\n', newline).encode('utf-8'))
    print(f'{name}: practice rates on SC middle and down, self-level still on SC down')
