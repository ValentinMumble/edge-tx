"""Puts the M2 EVO (model20.yml) and the K110S (model21.yml) on the GX10's switches: throttle hold on SB (a left
toggle, where the TX16S had SF) and arming on SF (SA springs back on the GX10). Every use moves the same way: the
logical switches (hold, disarmed, the "low rates" call), the mixes that send them (the sim's CH10 and CH11), the
sounds, the K110S's log, and the start-up switch check. SB and SF have 3 positions there:
- hold (SB): throttle on only up; middle holds, as down does (L4 over -50 %), and "throttle cut" plays on leaving up;
- arming (SF): armed only down, as SA was (L5 "under 1 %" already counts the middle as disarmed).
gx10_swap.py then swaps them with their neighbours (hold SE, arming SC).
At start-up the radio wants SF up (disarmed) and SB down (hold). Skips a model already changed (deploy.sh runs every
script on the radio each time). Backs the files up first.
Usage: gx10_switches.py <card folder> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None

# A switch inside a quoted value: "SA2", "!SA2", "SF,0", "SA2,!SC0", a mix named "SA arm".
TOKEN = re.compile(r'(?<=["!,])S([AF])(?=[0-2,"]| (?:arm|on)")')
MOVE = {'A': 'F', 'F': 'B'}

for name in ['model20.yml', 'model21.yml']:
    model = card / 'MODELS' / name
    raw = model.read_bytes().decode('utf-8')
    newline = '\r\n' if '\r\n' in raw else '\n'
    text = raw.replace('\r\n', '\n')
    if 'name: "SC arm"' in text or ('"SB0"' in text and 'name: "SF arm"' in text):
        print(f'{name}: already on the GX10 switches')
        continue
    assert not re.search(r'["!,]SB[0-2,"]', text), f'{name}: SB is already used'
    # The ones changed beyond a rename first, each exactly once.
    special = [
        ('      func: FUNC_VPOS\n      def: "SF,0"\n', '      func: FUNC_VPOS\n      def: "SB,-50"\n'),
        ('      swtch: "SF2"\n      func: PLAY_TRACK\n      def: "thrcut,1,1x"\n',
         '      swtch: "!SB0"\n      func: PLAY_TRACK\n      def: "thrcut,1,1x"\n'),
    ]
    for old, new in special:
        assert text.count(old) == 1, f'{name}: not as expected, so not changed: {old!r}'
        text = text.replace(old, new)
    text = TOKEN.sub(lambda found: 'S' + MOVE[found.group(1)], text)
    assert not re.search(r'["!,]SA[0-2,"]', text), f'{name}: an SA use this script does not know'
    # The start-up check: rebuilt in switch order, SB down and SF up.
    check = re.search(r'^switchWarning: *\n((?:   .*\n)*)', text, re.M)
    assert check, f'{name}: no start-up switch check'
    wanted = dict(re.findall(r'^   (S\w): *\n      pos: (\w+) *\n', check.group(1), re.M))
    assert wanted.get('SA') == 'up' and wanted.get('SF') == 'down', f'{name}: SA up and SF down not wanted at start-up'
    wanted.pop('SA')
    wanted['SB'] = 'down'
    wanted['SF'] = 'up'
    block = ''.join(f'   {switch}:\n      pos: {pos}\n' for switch, pos in sorted(wanted.items()))
    text = text[: check.start(1)] + block + text[check.end(1) :]
    if backup:
        (backup / 'MODELS').mkdir(parents=True, exist_ok=True)
        shutil.copy2(model, backup / 'MODELS' / name)
    model.write_bytes(text.replace('\n', newline).encode('utf-8'))
    print(f'{name}: throttle hold on SB (middle holds too), arming on SF')
