"""Makes the M2 EVO (model20.yml) and the K110S (model21.yml) GX10 models, for the EdgeTX 2.12.4 it comes with
(RadioMaster's build) and EdgeTX 3.0: what gx10_switches.py does not, as the switches are moved already.
- The link: the GX10's own module (ELRS) off, the 4-in-1 in its back bay (the external module, slot 1) sending what the
  TX16S's internal one did: FrSky X2 LBT (EU) for the M2 EVO, Futaba S-FHSS for the K110S, its Freq tune kept.
- The pack buttons: SW1 to SW6 one group, one always on (the TX16S's 6-position buttons), each kept from one start to
  the next; SW1 on the first time. Unnamed, so the logs call them SW1 to SW6. Lit white when on, dim when off.
- The S1 knob under the name the radio's own settings give it (RADIO/radio.yml): P1 on 2.12, as on the TX16S, SL1 on
  3.0 (in the mixes, the logical switches and the widgets' options), also on a model already changed. The start-up
  check of S1 stays on it: both radios count it first.
- The volume on the S2 knob, always on, for every model (a global function in RADIO/radio.yml), as on the TX16S.
- The top bar takes 5 widgets on the GX10, 6 on the TX16S: the sixth (Date Time) goes.
Skips a model already changed (deploy.sh runs every script each time). Backs the files up first.
Usage: gx10_model.py <card folder> [<backup folder>]"""
import binascii
import re
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None

# The two module slots: the GX10's own (0) and its back bay (1). The TX16S's model has only slot 0, its 4-in-1.
MODULES = re.compile(r'^moduleData: *\n((?:   .*\n)+)', re.M)
# S1 as the model files name it, alone: not CP1 (a curve's name).
KNOB = re.compile(r'(?<![A-Za-z0-9])(?:P1|SL1)(?![0-9A-Za-z])')
# The top bar's sixth widget and its width.
ZONE_SIX = re.compile(r'^      5: *\n(?:         .*\n)+', re.M)
WIDTH_SIX = re.compile(r'^(topbarWidgetWidth: *\n(?:   [0-4]: *\n      val: \d+ *\n)+)   5: *\n      val: \d+ *\n', re.M)


def button(index: int) -> str:
    return (
        f'   SW{index}: \n'
        '      type: 2POS\n'
        '      group: 1\n'
        '      start: START_PREVIOUS\n'
        f'      state: {1 if index == 1 else 0}\n'
        '      name: ""\n'
        '      onColorLuaOverride: OFF\n'
        '      offColorLuaOverride: OFF\n'
        '      onColor: \n         r: 255\n         g: 255\n         b: 255\n'
        '      offColor: \n         r: 24\n         g: 24\n         b: 24\n'
    )


BUTTONS = 'customSwitches: \n' + ''.join(button(index) for index in range(1, 7)) + 'cfsGroupOn: \n   1: \n      v: 1\n'

radio = card / 'RADIO' / 'radio.yml'
settings = radio.read_bytes().decode('utf-8').replace('\r\n', '\n')
pots = re.search(r'^potsConfig: *\n((?:   .*\n)+)', settings, re.M)
assert pots, 'radio.yml: no potsConfig'
KNOBS = ['SL1', 'SL2'] if '   SL1:' in pots.group(1) and '   P1:' not in pots.group(1) else ['P1', 'P2']


def named(text: str) -> tuple[str, int]:
    """The model with S1 under this radio's name, and how many times it changed."""
    changed = sum(found != KNOBS[0] for found in KNOB.findall(text))
    return KNOB.sub(KNOBS[0], text), changed


def keep(file: Path, folder: str) -> None:
    """The file in the backup, unless deploy.sh or an earlier script put it there."""
    if backup and not (backup / folder / file.name).exists():
        (backup / folder).mkdir(parents=True, exist_ok=True)
        shutil.copy2(file, backup / folder / file.name)


for name in ['model20.yml', 'model21.yml']:
    model = card / 'MODELS' / name
    raw = model.read_bytes().decode('utf-8')
    newline = '\r\n' if '\r\n' in raw else '\n'
    text = raw.replace('\r\n', '\n')
    if '\ncustomSwitches:' in text:
        text, changed = named(text)
        if changed:
            keep(model, 'MODELS')
            model.write_bytes(text.replace('\n', newline).encode('utf-8'))
        renamed = f', S1 renamed {KNOBS[0]} {changed} times' if changed else ''
        print(f'{name}: already a GX10 model (link on the back bay, SW1 to SW6){renamed}')
        continue
    assert 'name: "SF arm"' in text or 'name: "SC arm"' in text, f'{name}: run gx10_switches.py first'

    # The link: the 4-in-1's settings move from slot 0 to slot 1, slot 0 (the GX10's ELRS) off.
    modules = MODULES.search(text)
    assert modules, f'{name}: no moduleData'
    slots = modules.group(1)
    assert slots.startswith('   0:') and '\n   1:' not in slots, f'{name}: not one module in slot 0'
    assert '      type: TYPE_MULTIMODULE\n' in slots, f'{name}: its module is not the 4-in-1'
    moved = '   0:\n      type: TYPE_NONE\n' + '   1:' + slots[len('   0:') :]
    text = text[: modules.start(1)] + moved + text[modules.end(1) :]

    text, knobs = named(text)

    # The top bar: five widgets at most.
    topbar = re.search(r'^topbarData: *\n((?:   .*\n)+)', text, re.M)
    assert topbar, f'{name}: no top bar'
    bar, zones = ZONE_SIX.subn('', topbar.group(1))
    text = text[: topbar.start(1)] + bar + text[topbar.end(1) :]
    text, widths = WIDTH_SIX.subn(r'\1', text)
    assert zones == widths <= 1, f'{name}: the top bar is not as expected'

    # SW1 to SW6, after the model's registration ID as the radio writes them.
    registration = re.search(r'^modelRegistrationID: .*\n', text, re.M)
    assert registration, f'{name}: no modelRegistrationID'
    text = text[: registration.end()] + BUTTONS + text[registration.end() :]

    keep(model, 'MODELS')
    model.write_bytes(text.replace('\n', newline).encode('utf-8'))
    dropped = ', the top bar Date Time dropped' if zones else ''
    print(f'{name}: the 4-in-1 on the back bay, SW1 to SW6 the pack buttons, S1 renamed {KNOBS[0]} {knobs} times{dropped}')

# The volume on S2. Only on the GX10's own settings: the TX16S's have it already, on its P3.
if 'func: VOLUME' in settings:
    print('radio.yml: the volume is on a knob already')
elif '\nboard: gx10\n' in settings:
    assert '\ncustomFn:' not in settings, 'radio.yml: it has other global functions, add the volume by hand'
    assert settings.count('\nserialPort:') == 1, 'radio.yml: not as expected'
    volume = f'customFn: \n   0:\n      swtch: "ON"\n      func: VOLUME\n      def: "{KNOBS[1]},1"\n'
    settings = settings.replace('\nserialPort:', f'\n{volume}serialPort:')
    keep(radio, 'RADIO')
    # The radio checks the rest of the file against its first line.
    rest = settings.split('\n', 1)[1].replace('\n', '\r\n').encode('utf-8')
    radio.write_bytes(f'checksum: {binascii.crc_hqx(rest, 0xFFFF)}\r\n'.encode() + rest)
    print(f'radio.yml: the volume on the S2 knob ({KNOBS[1]}), for every model')
