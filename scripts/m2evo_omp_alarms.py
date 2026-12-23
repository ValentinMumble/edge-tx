"""Lowers the low signal warnings of "M2 EVO OMP" (model22.yml) from 45 and 42 to 25 and 15. On OMP the signal is only
the share of telemetry packets that come back, and it sits around 45 whenever the motor runs (22 Dec 2026), so the
usual levels went off in normal flight. The radio only warns: these levels change nothing the heli receives.
Skips a model whose levels are not 45 and 42 (lowered already, or set by hand), and a card with no model22.yml. Backs
the file up first.
Usage: m2evo_omp_alarms.py <card folder> [<backup folder>]"""
import re
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None
model = card / 'MODELS' / 'model22.yml'
if not model.exists():
    print('No model22.yml: the OMP signal warnings skipped')
    sys.exit(0)
# As bytes, so the radio's own line endings stay.
text = model.read_bytes()
assert b'   name: "M2 EVO OMP"' in text, 'model22.yml is not M2 EVO OMP'
levels = re.compile(rb'(rfAlarms: *\r?\n   warning: )45(\r?\n   critical: )42(?=\r?\n)')
if len(levels.findall(text)) != 1:
    print('model22.yml: the signal warnings are not 45 and 42, left as they are')
    sys.exit(0)
if backup:
    (backup / 'MODELS').mkdir(parents=True, exist_ok=True)
    shutil.copy2(model, backup / 'MODELS' / 'model22.yml')
model.write_bytes(levels.sub(rb'\g<1>25\g<2>15', text))
print('model22.yml: the signal warnings lowered to 25 and 15')
