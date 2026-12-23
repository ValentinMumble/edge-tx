"""Makes "M2 EVO SFHSS" (model23.yml): the M2 EVO on OMPHOBBY's S-FHSS receiver (OSHM2055, the board marked F108-V5) in
the flight controller's SBUS port, for when the R-XSR is out. A copy of model20.yml (the M2 EVO on the GX10's switches):
same channels, mixes, curves and switches, as both receivers speak SBUS to the controller. What differs:
- every channel the heli reads runs the other way: Multi sends S-FHSS upside down compared with FrSky, so CH1, CH4 and
  CH5 are reversed and CH2, CH3 and CH6 are not, the opposite of model20. It is OriginHobbies' own S-FHSS channel map
  for the M1 and M2 EVO, and the K110S's here (model21.yml);
- the failsafe's motor off is at the other end with it: CH3 at -100 % (-1024), the rest hold;
- the 4-in-1 on Futaba S-FHSS (Multi 21, sub 0), Freq tune 5 (the middle found for this module on OMP, 22 Dec 2026: to
  check on the bench with this receiver), another receiver number;
- S-FHSS sends nothing back: no volts, mAh or signal. So timer 1 counts down 3:00 of motor time with a buzz (November
  and December's packs used 128 mAh a minute, the middle one: about 380 mAh), SA says the time left instead of the
  volts, the telemetry warnings are off and the sensors, kept for the widgets to read 0, are not logged (a Curr column
  at 0 all along would read as a motor that never ran).
Made once: skipped when model23.yml is there, so later changes to model20 do not reach it.
Usage: m2evo_sfhss.py <card folder>"""
import re
import sys
from pathlib import Path

PACK_SECONDS = 180
TUNE = 5
RECEIVER = 6
HOLD = 2000
MOTOR_OFF = -1024
# The channels (from 0) the heli reads: aileron, elevator, motor, rudder, self-level, pitch.
REVERSED_ON_FRSKY = {1, 2, 5}
REVERSED_ON_SFHSS = {0, 3, 4}

card = Path(sys.argv[1])
models = card / 'MODELS'
target = models / 'model23.yml'
if target.exists():
    print('model23.yml is there: M2 EVO SFHSS skipped')
    sys.exit(0)

text = (models / 'model20.yml').read_bytes().decode('utf-8').replace('\r\n', '\n')
assert re.search(r'^   name: "M2 EVO" *$', text, re.M), 'model20.yml is not the M2 EVO'
assert 'name: "SC arm"' in text, 'model20.yml is not on the GX10 switches yet'


def once(pattern: str, new: str) -> None:
    """Replaces the one place the pattern matches, or stops."""
    global text
    text, count = re.subn(pattern, lambda _: new, text, flags=re.M)
    assert count == 1, (pattern, count)


def block(key: str) -> str:
    """A top-level block's lines, without its own."""
    found = re.findall(rf'^{key}: *\n((?:[ ].*\n)+)', text, re.M)
    assert len(found) == 1, (key, len(found))
    return found[0]


once(r'^   name: "M2 EVO" *\n   modelId: *\n      0: *\n         val: 3 *$',
     f'   name: "M2 EVO SFHSS"\n   modelId: \n      0:\n         val: {RECEIVER}')

limits = block('limitData')
reversals = {
    int(channel): int(revert)
    for channel, revert in re.findall(r'^   (\d+): *\n(?:      .*\n)*?      revert: (\d)', limits, re.M)
}
assert {channel for channel, revert in reversals.items() if revert} == REVERSED_ON_FRSKY, reversals
text = text.replace(limits, ''.join(
    f'   {channel}:\n      min: 0\n      max: 0\n      ppmCenter: 0\n      offset: 0\n      symetrical: 0\n'
    f'      revert: {1 if channel in REVERSED_ON_SFHSS else 0}\n      curve: 0\n      name: ""\n'
    for channel in range(6)
), 1)

once(r'^      subType: 64,2 *$', '      subType: 21,0')
once(r'^            optionValue: -?\d+ *$', f'            optionValue: {TUNE}')
assert re.search(r'^      failsafeMode: CUSTOM *$', text, re.M), 'the M2 EVO has no failsafe of its own'
failsafe = block('failsafeChannels')
text = text.replace(failsafe, ''.join(
    f'   {channel}:\n      val: {MOTOR_OFF if channel == 2 else HOLD}\n' for channel in range(16)
), 1)

timers = block('timers')
first = timers[: timers.index('   1:')]
wanted = first
for old, new in (
    ('start: 0', f'start: {PACK_SECONDS}'),
    ('countdownBeep: 3', 'countdownBeep: 2'),
    ('extraHaptic: 0', 'extraHaptic: 1'),
    ('name: ""', 'name: "Pack"'),
):
    assert wanted.count(old) == 1, old
    wanted = wanted.replace(old, new)
text = text.replace(first, wanted, 1)
once(r'^      def: "tele\(5\),1,1x" *$', '      def: "Tmr1,1,1x"')

once(r'^disableTelemetryWarning: 0 *$', 'disableTelemetryWarning: 1')
once(r'^   warning: 45 *$', '   warning: 0')
once(r'^   critical: 42 *$', '   critical: 0')
sensors = block('telemetrySensors')
assert sensors.count('      logs: 1') == sensors.count('      label: ') == 7
text = text.replace(sensors, sensors.replace('      logs: 1', '      logs: 0'), 1)
target.write_text(text)

labels = models / 'labels.yml'
listing = labels.read_text()
if 'model23.yml:' not in listing:
    labels.write_text(listing.rstrip('\n') + (
        '\n  model23.yml:\n'
        '    hash: ""\n'
        '    name: "M2 EVO SFHSS"\n'
        f'    mod0id: {RECEIVER}\n'
        '    mod1type: 6\n'
        '    mod1rf: 20\n'
        '    labels: "Favorites"\n'
        '    bitmap: "M2_EVO_o.png"\n'
        '    lastopen: 0\n'
    ))
print(f'M2 EVO SFHSS made (model23.yml), Freq tune {TUNE}')
