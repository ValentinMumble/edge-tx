"""Swaps two pairs of switches on the GX10, on the M2 EVO (model20.yml) and the K110S (model21.yml), as picked with the
radio in hand on 15 Dec 2026: SB with SE, and SC with SF, each keeping its positions.
- SE: throttle hold (up runs the motor, middle and down hold);
- SB: the idle ups (up, middle, down: 1 to 3);
- SC: arming (armed only down);
- SF: full rates (up), low rates (middle), self-level on low rates (down).
Every use moves: the logical switches, the inputs and mixes, the sounds, the mixes that send arming and hold to the sim
(CH10 and CH11), the top bar widgets' sources and the start-up switch check (SE down, the others up).
Run after gx10_switches.py. Skips a model already changed (deploy.sh runs every script on the radio each time). Backs
the files up first.
Usage: gx10_swap.py <card folder> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None

SWAP = {'SB': 'SE', 'SE': 'SB', 'SC': 'SF', 'SF': 'SC'}
# A switch in a quoted value ("SF2", "!SC0", "SE,0", "SF2,!SC0", a mix named "SF arm"), a widget's source, and the
# start-up check's lines.
TOKEN = re.compile(
    r'(?<=["!,])S[BCEF](?=[0-2,"]| (?:arm|on)")|(?<=source: )S[BCEF](?= *$)|(?<=^   )S[BCEF](?=: *$)', re.M
)

for name in ['model20.yml', 'model21.yml']:
    model = card / 'MODELS' / name
    raw = model.read_bytes().decode('utf-8')
    newline = '\r\n' if '\r\n' in raw else '\n'
    text = raw.replace('\r\n', '\n')
    if 'name: "SC arm"' in text:
        print(f'{name}: already swapped (hold SE, idle up SB, arming SC, rates SF)')
        continue
    assert text.count('name: "SF arm"') == 1, f'{name}: run gx10_switches.py first'
    uses = len(re.findall(r'\bS[BCEF][0-2]?\b', text))
    text, swapped = TOKEN.subn(lambda found: SWAP[found.group()], text)
    assert swapped == uses, f'{name}: {uses} uses of the four switches, {swapped} known to this script: not changed'
    # The start-up check, back in switch order.
    check = re.search(r'^switchWarning: *\n((?:   .*\n)*)', text, re.M)
    assert check, f'{name}: no start-up switch check'
    wanted = dict(re.findall(r'^   (S\w): *\n      pos: (\w+) *\n', check.group(1), re.M))
    assert wanted == {'SB': 'up', 'SC': 'up', 'SE': 'down', 'SF': 'up'}, f'{name}: start-up check not as expected: {wanted}'
    block = ''.join(f'   {switch}:\n      pos: {pos}\n' for switch, pos in sorted(wanted.items()))
    text = text[: check.start(1)] + block + text[check.end(1) :]
    if backup and not (backup / 'MODELS' / name).exists():
        (backup / 'MODELS').mkdir(parents=True, exist_ok=True)
        shutil.copy2(model, backup / 'MODELS' / name)
    model.write_bytes(text.replace('\n', newline).encode('utf-8'))
    print(f'{name}: {swapped} uses swapped: hold on SE, idle up on SB, arming on SC, rates and self-level on SF')
