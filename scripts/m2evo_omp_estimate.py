"""Runs the mixer script m2omp.lua in "M2 EVO OMP" (model22.yml): it copies OMP's pack volts (A1) into VFAS and sends an
estimated current as Curr, so the model's mAh count, alarms, calls and widgets work as with the Juice Gauge.
Skips a model that runs it already, and a card with no model22.yml. Backs the file up first.
Usage: m2evo_omp_estimate.py <card folder> [<backup folder>]"""
import shutil
import sys
from pathlib import Path

card = Path(sys.argv[1])
backup = Path(sys.argv[2]) if len(sys.argv) > 2 else None
model = card / 'MODELS' / 'model22.yml'
if not model.exists():
    print('No model22.yml: the OMP estimate skipped')
    sys.exit(0)
text = model.read_text()
assert '   name: "M2 EVO OMP"\n' in text, 'model22.yml is not M2 EVO OMP'
if 'file: "m2omp"' in text:
    print('model22.yml: the OMP estimate runs already')
    sys.exit(0)
assert 'scriptsData:' not in text, 'model22.yml has other mixer scripts: not touched'
anchor = '\ninputNames: \n'
assert text.count(anchor) == 1
if backup:
    (backup / 'MODELS').mkdir(parents=True, exist_ok=True)
    shutil.copy2(model, backup / 'MODELS' / 'model22.yml')
script = 'scriptsData: \n   0:\n      file: "m2omp"\n      name: "mAh"\n'
model.write_text(text.replace(anchor, '\n' + script + 'inputNames: \n', 1))
print('model22.yml: the OMP estimate (m2omp.lua) added')
