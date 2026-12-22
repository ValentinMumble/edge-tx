"""Makes "M2 EVO OMP" (model22.yml): the M2 EVO flown on the receiver built into its flight controller, OMPHOBBY's own
protocol (Multi's OMP, number 77), for when the SBUS receiver is out (the R-XSR's antennas broke on 22 Dec 2026).
A copy of model20.yml (the M2 EVO on the GX10's switches), with what OMP wants instead of the SBUS channels:
- CH1 aileron, CH2 elevator, CH4 rudder as in model20 (Multi reverses aileron and rudder itself);
- CH3 the collective stick as it is: the throttle and pitch curves live in the heli on OMP;
- CH5 throttle hold, on above the middle: on with hold (SE) or while not armed (L10, as model20's motor hold);
- CH6 the idle up: -100 normal, 0 idle up 1, +100 idle up 2, from SB (L1 to L3, as model20's motor curves);
- CH7 the flight mode: +100 3D, -100 6G (self-level) with SF's self-level (L7) or SH's rescue (L6);
- no channel reversed (model20 reverses CH2, CH3 and CH6 for the flight controller's SBUS input);
- the 4-in-1 on OMP with the K110S's Freq tune (the same CC2500 chip, the same module), another receiver number.
The sim channels (CH10, CH11), timers, calls, widgets and logs stay as model20's. Made once: skipped when model22.yml is
there, so later changes to model20 do not reach it.
Usage: m2evo_omp.py <card folder>"""
import re
import sys
from pathlib import Path

card = Path(sys.argv[1])
models = card / 'MODELS'
target = models / 'model22.yml'
if target.exists():
    print('model22.yml is there: M2 EVO OMP skipped')
    sys.exit(0)

source = (models / 'model20.yml').read_text()
assert '   name: "M2 EVO"\n' in source, 'model20.yml is not the M2 EVO'
assert 'name: "SC arm"' in source, 'model20.yml is not on the GX10 switches yet'
k110s = (models / 'model21.yml').read_text()
tune = re.search(r'^            optionValue: (-?\d+)$', k110s, re.M).group(1)


def mix(channel: int, source_raw: str, weight: int, switch: str, name: str, multiplex: str = 'ADD') -> str:
    return (
        ' -\n'
        f'   destCh: {channel}\n'
        f'   srcRaw: "{source_raw}"\n'
        '   carryTrim: 0\n'
        '   mixWarn: 0\n'
        f'   mltpx: {multiplex}\n'
        '   delayPrec: 0\n'
        '   speedPrec: 0\n'
        '   flightModes: 000000000\n'
        f'   weight: {weight}\n'
        '   offset: 0\n'
        f'   swtch: "{switch}"\n'
        '   delayUp: 0\n'
        '   delayDown: 0\n'
        '   speedUp: 0\n'
        '   speedDown: 0\n'
        f'   name: "{name}"\n'
    )


block = re.search(r'^mixData: *\n((?: .*\n)+)', source, re.M)
entries = [' -\n' + entry for entry in block.group(1).split(' -\n') if entry.strip()]
kept = [entry for entry in entries if int(re.search(r'destCh: (\d+)', entry).group(1)) in (0, 1, 3, 9, 10)]
assert len(kept) == 10, f'{len(kept)} mixes kept, 10 expected'
added = [
    mix(2, 'I2', 100, 'NONE', 'Coll'),
    mix(4, 'MAX', -100, 'NONE', 'Hold off'),
    mix(4, 'MAX', 100, 'L10', 'Hold', 'REPL'),
    mix(5, 'MAX', -100, 'NONE', 'Normal'),
    mix(5, 'MAX', 0, 'L2', 'Idle1', 'REPL'),
    mix(5, 'MAX', 100, 'L3', 'Idle2', 'REPL'),
    mix(6, 'MAX', 100, 'NONE', '3D'),
    mix(6, 'MAX', -100, 'L7', '6G', 'REPL'),
    mix(6, 'MAX', -100, 'L6', 'Rescue', 'REPL'),
]
ordered = sorted(kept + added, key=lambda entry: int(re.search(r'destCh: (\d+)', entry).group(1)))
text = source.replace(block.group(0), 'mixData: \n' + ''.join(ordered), 1)


def once(text: str, old: str, new: str) -> str:
    assert text.count(old) == 1, (old, text.count(old))
    return text.replace(old, new)


text = once(text, '   name: "M2 EVO"\n   modelId: \n      0:\n         val: 3\n',
            '   name: "M2 EVO OMP"\n   modelId: \n      0:\n         val: 5\n')
limits = re.search(r'^limitData: *\n((?:   .*\n)+)', text, re.M)
text = text.replace(limits.group(0), limits.group(0).replace('      revert: 1\n', '      revert: 0\n'), 1)
text = once(text, '      subType: 64,2\n', '      subType: 77,0\n')
module = re.search(r'^   1:\n      type: TYPE_MULTIMODULE\n(?:      .*\n)+', text, re.M)
assert module and module.group(0).count('optionValue:') == 1
text = text.replace(module.group(0), re.sub(r'optionValue: -?\d+', f'optionValue: {tune}', module.group(0)), 1)
target.write_text(text)

labels = models / 'labels.yml'
listing = labels.read_text()
if 'model22.yml:' not in listing:
    listing = listing.rstrip('\n') + (
        '\n  model22.yml:\n'
        '    hash: ""\n'
        '    name: "M2 EVO OMP"\n'
        '    mod0id: 5\n'
        '    mod1type: 6\n'
        '    mod1rf: 76\n'
        '    labels: "Favorites"\n'
        '    bitmap: "M2_EVO_o.png"\n'
        '    lastopen: 0\n'
    )
    labels.write_text(listing)
print(f'M2 EVO OMP made (model22.yml), Freq tune {tune}')
