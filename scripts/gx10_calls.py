"""Three special functions on the GX10's models, the M2 EVO (model20.yml) and the K110S (model21.yml), picked on
15 Dec 2026:
- a buzz when SC arms, beside the word "armed";
- SA, the top left button, says the pack's volts (VFAS) on the M2 EVO, and the Pack timer's time left on the K110S, which
  has no telemetry;
- the stick lights by arming and rates (SCRIPTS/RGBLED/heli.lua, copied by deploy.sh).
Run after gx10_swap.py. Each is added once (deploy.sh runs every script on the radio each time). Backs the files up first.
Usage: gx10_calls.py <card folder> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None

SAID = {'model20.yml': ('VFAS', 'the pack volts'), 'model21.yml': ('Tmr1', 'the time left')}

for name, (said, words) in SAID.items():
    model = card / 'MODELS' / name
    raw = model.read_bytes().decode('utf-8')
    newline = '\r\n' if '\r\n' in raw else '\n'
    text = raw.replace('\r\n', '\n')
    assert 'name: "SC arm"' in text, f'{name}: run gx10_swap.py first'
    source = said
    if said == 'VFAS':
        # A telemetry sensor goes by its slot.
        sensors = re.search(r'^telemetrySensors: *\n((?:   .*\n)+)', text, re.M)
        slot = sensors and re.search(r'^   (\d+): *\n(?:      .*\n)*?      label: "?VFAS"? *\n', sensors.group(1), re.M)
        assert slot, f'{name}: no VFAS sensor'
        source = f'tele({slot.group(1)})'
    functions = re.search(r'^customFn: *\n((?:   .*\n)+)', text, re.M)
    assert functions, f'{name}: no special functions'
    block = functions.group(1)
    there = set(re.findall(r'      swtch: "([^"]+)" *\n      func: (\w+) *\n', block))
    wanted = [
        ('SC2', 'HAPTIC', '0,1,1x'),
        ('SA2', 'PLAY_VALUE', f'{source},1,1x'),
        ('ON', 'RGB_LED', 'heli,1,On'),
    ]
    missing = [entry for entry in wanted if entry[:2] not in there]
    if not missing:
        print(f'{name}: the arming buzz, the call on SA and the stick lights are there already')
        continue
    following = max(int(index) for index in re.findall(r'^   (\d+): *$', block, re.M)) + 1
    added = ''.join(
        f'   {index}:\n      swtch: "{switch}"\n      func: {func}\n      def: "{setting}"\n'
        for index, (switch, func, setting) in enumerate(missing, following)
    )
    text = text[: functions.end(1)] + added + text[functions.end(1) :]
    if backup and not (backup / 'MODELS' / name).exists():
        (backup / 'MODELS').mkdir(parents=True, exist_ok=True)
        shutil.copy2(model, backup / 'MODELS' / name)
    model.write_bytes(text.replace('\n', newline).encode('utf-8'))
    print(f'{name}: added {", ".join(func for _, func, _ in missing)} (SA says {words})')
