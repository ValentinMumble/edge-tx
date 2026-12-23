#!/bin/bash
# Makes the radio's card (its SD card mounted as USB storage) what the repo's sd-card/ is:
# - the model changes, by the same scripts that made them in the repo, each skipping a change already there: the M2
#   EVO's low-cell alarm, SA sounds and one cockpit screen; the 6-position buttons freed for the packs ("Lower" on S1,
#   volume and backlight always on, the buttons a 6-position switch again); the mAh count and timer 1 kept through a
#   telemetry dropout; timer 1 counting up; the theme's readable menus (and the M2 EVO's clock); arming down; the
#   sortie timer; the low-cell alarm only with a pack in, then off (the Cockpit warns instead); the receiver's sensors
#   back in their slots; the log kept going while armed; S1 a -20 to +20% knob (10 in idle up 3), with a start warning
#   for it at the middle; the idle ups' head speeds; the K110S model when the card has none, its idle up 1 made Low
#   RPM (SB freed), its log started once the motor may run for 3 s, its one cockpit screen and its cut-out picture;
# - the GX10's switches (gx10_switches.py): throttle hold and arming off SF and SA, then
#   (gx10_swap.py) hold on SE, idle ups on SB, arming on SC, low rates and self-level on SF;
# - the widgets built from src/ (widgets.json says which folder each goes in) and the edited mAhRe, from the repo's
#   card, with their pictures (`npm run build` puts the built ones there, and the cockpits' panel pictures).
# - the GX10's models (gx10_model.py): the 4-in-1 in the back bay, SW1 to SW6 the pack buttons, the date and time in the top
#   bar (gx10_clock.py), S1 under the radio's name
#   for it, the volume on S2 and the Cockpit theme (in RADIO/radio.yml, the only settings of the radio's own it changes);
# - on a radio with no M2 EVO yet (a new GX10), a first install: the repo's two models, their pictures, the sounds they
#   play and the mAhRe widget's sounds, before the rest; the radio's own settings (RADIO/radio.yml) are never copied.
# Backs up the models, the radio settings, the widgets and the picture it replaces first, in backups/<today>, and lists
# at the end any model that still differs from the repo's: changed on the radio since, to bring into the repo.
# Usage: deploy.sh [<the radio's drive>], /Volumes/GX10 when not given (a new radio's is "/Volumes/NO NAME").
set -euo pipefail
card="${1:-/Volumes/GX10}"
here="$(cd "$(dirname "$0")" && pwd)"
repo="$(cd "$here/.." && pwd)"
backup="$repo/backups/$(date +%F)"
test -f "$card/RADIO/radio.yml" || { echo "No radio drive at $card: give its folder, deploy.sh /Volumes/<name>"; exit 1; }
first=""
if [ -f "$card/MODELS/model20.yml" ]; then
  grep -q '   name: "M2 EVO"' "$card/MODELS/model20.yml" || { echo "model20.yml is not the M2 EVO"; exit 1; }
else
  first="yes"
  test ! -e "$card/MODELS/model21.yml" || { echo "model21.yml is there but not model20.yml: not touched"; exit 1; }
fi
test ! -e "$backup/MODELS" || { echo "A backup is already in $backup: move it away first"; exit 1; }

folders="$(python3 -I -c 'import json, sys; print(" ".join(json.load(open(sys.argv[1])).values()))' "$repo/widgets.json") mAhRe"
mkdir -p "$backup"
cp -R "$card/MODELS" "$card/RADIO" "$backup/"
if [ -f "$card/THEMES/FM2M_Concrete/theme.yml" ]; then
  mkdir -p "$backup/THEMES/FM2M_Concrete"
  cp "$card/THEMES/FM2M_Concrete/theme.yml" "$backup/THEMES/FM2M_Concrete/theme.yml"
fi
for folder in $folders; do
  if [ -f "$card/WIDGETS/$folder/main.lua" ]; then
    mkdir -p "$backup/WIDGETS/$folder"
    cp "$card/WIDGETS/$folder/main.lua" "$backup/WIDGETS/$folder/main.lua"
  fi
done

# A first install: the repo's models as they are (already on the GX10's switches), their pictures, the sounds their
# special functions play ("thrcut,1,1x") and the mAhRe widget whole, sounds included (the loop below copies only code
# and pictures).
if [ -n "$first" ]; then
  mkdir -p "$card/MODELS" "$card/IMAGES" "$card/SOUNDS/en" "$card/WIDGETS"
  cp -X "$repo"/sd-card/MODELS/model20.yml "$repo"/sd-card/MODELS/model21.yml "$card/MODELS/"
  cp -X "$repo/sd-card/MODELS/M2_EVO.txt" "$repo/sd-card/MODELS/K110S.txt" "$card/MODELS/"
  cp -X "$repo/sd-card/IMAGES/M2_EVO_o.png" "$repo/sd-card/IMAGES/K110S.png" "$card/IMAGES/"
  for sound in $(sed -n 's/^      def: "\([a-z][a-z0-9-]*\),[0-9],.*/\1/p' "$card"/MODELS/model2[01].yml | sort -u); do
    if [ -f "$repo/sd-card/SOUNDS/en/$sound.wav" ]; then cp -X "$repo/sd-card/SOUNDS/en/$sound.wav" "$card/SOUNDS/en/"; fi
  done
  rm -rf "$card/WIDGETS/mAhRe"
  cp -R -X "$repo/sd-card/WIDGETS/mAhRe" "$card/WIDGETS/"
  echo "First install: the M2 EVO and the K110S copied, with their pictures and sounds"
fi

# The TX16S-era model scripts, run only while the models are still on its switches: once gx10_switches.py has moved
# them, they no longer find what they look for.
if grep -qE 'name: "S[CF] arm"' "$card/MODELS/model20.yml"; then
  echo "The models are on the GX10's switches: the TX16S-era model scripts skipped"
else
  python3 -I "$here/cell_alarm.py" "$card/MODELS/model20.yml"
  python3 -I "$here/m2evo_screen.py" "$card/MODELS/model20.yml"
  python3 -I "$here/cockpit_screen.py" "$card/MODELS/model20.yml"
  python3 -I "$here/six_pos.py" "$card"
  python3 -I "$here/disarmed_reset.py" "$card"
  python3 -I "$here/timer_up.py" "$card"
  python3 -I "$here/readable_menus.py" "$card"
  python3 -I "$here/arm_down.py" "$card/MODELS/model20.yml"
  python3 -I "$here/sortie_timer.py" "$card/MODELS/model20.yml"
  python3 -I "$here/cell_alarm_live.py" "$card/MODELS/model20.yml"
  python3 -I "$here/cell_alarm_sag.py" "$card/MODELS/model20.yml"
  python3 -I "$here/cell_alarm_off.py" "$card/MODELS/model20.yml"
  python3 -I "$here/rescue_delay.py" "$card/MODELS/model20.yml"
  python3 -I "$here/sensor_ids.py" "$card/MODELS/model20.yml"
  python3 -I "$here/topbar_timers.py" "$card/MODELS/model20.yml"
  python3 -I "$here/continuous_log.py" "$card/MODELS/model20.yml"
  python3 -I "$here/s1_knob.py" "$card/MODELS/model20.yml"
  python3 -I "$here/idle_ups.py" "$card/MODELS/model20.yml"
  python3 -I "$here/k110s_model.py" "$card"
  python3 -I "$here/k110s_iu1_low.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_low_speed.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_log.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_rescue.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_screen.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_picture.py" "$card" "$backup/IMAGES"
  python3 -I "$here/m2evo_failsafe.py" "$card/MODELS/model20.yml"
  cp -X "$repo/sd-card/MODELS/M2_EVO.txt" "$repo/sd-card/MODELS/K110S.txt" "$card/MODELS/"
  python3 -I "$here/checklists.py" "$card"
  python3 -I "$here/checklists_off.py" "$card"
  python3 -I "$here/inactivity_alarm.py" "$card"
  python3 -I "$here/practice_rates.py" "$card"
  python3 -I "$here/practice_on_sg.py" "$card"
  python3 -I "$here/sg_warning.py" "$card"
  python3 -I "$here/practice_arm_warning.py" "$card"
  python3 -I "$here/practice_lower.py" "$card"
  python3 -I "$here/practice_sg_up.py" "$card"
  python3 -I "$here/practice_pitch_gentler.py" "$card"
  python3 -I "$here/sim_switches.py" "$card"
  python3 -I "$here/k110s_low_pitch.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_iu2_power.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_low_inverted.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_low_hover.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_low_softer.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_idle_pitch.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_timer_real.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_iu2_lower.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_iu2_softer.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_log_sa.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_rescue_sound.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_low_lower.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_failsafe.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_rescue_softer.py" "$card/MODELS/model21.yml"
  python3 -I "$here/k110s_low_centre.py" "$card/MODELS/model21.yml"
  python3 -I "$here/practice_on_sc.py" "$card"
fi
python3 -I "$here/gx10_switches.py" "$card" "$backup"
python3 -I "$here/gx10_swap.py" "$card" "$backup"
python3 -I "$here/gx10_model.py" "$card" "$backup"
python3 -I "$here/gx10_clock.py" "$card" "$backup"
# The stick lights, then the functions that use them.
mkdir -p "$card/SCRIPTS/RGBLED"
cp -X "$repo/sd-card/SCRIPTS/RGBLED/heli.lua" "$card/SCRIPTS/RGBLED/"
rm -f "$card/SCRIPTS/RGBLED/heli.luac"
python3 -I "$here/gx10_calls.py" "$card" "$backup"
cp -X "$repo/sd-card/MODELS/M2_EVO.txt" "$repo/sd-card/MODELS/K110S.txt" "$card/MODELS/"
python3 -I "$here/cockpit_theme.py" "$card" "$backup"
# The M2 EVO on its built-in OMP receiver, a copy of model20 made once (m2evo_omp.py).
python3 -I "$here/m2evo_omp.py" "$card"
python3 -I "$here/m2evo_omp_estimate.py" "$card" "$backup"
python3 -I "$here/m2evo_omp_alarms.py" "$card" "$backup"
# The M2 EVO on the S-FHSS receiver (OSHM2055), a copy of model20 made once.
python3 -I "$here/m2evo_sfhss.py" "$card"
# The K110S's IU3 at 80 %: its tail blew out at 90 on 22 Dec 2026.
python3 -I "$here/k110s_iu3_lower.py" "$card/MODELS/model21.yml" "$backup"
mkdir -p "$card/SCRIPTS/MIXES"
cp -X "$repo/sd-card/SCRIPTS/MIXES/m2omp.lua" "$card/SCRIPTS/MIXES/"
rm -f "$card/SCRIPTS/MIXES/m2omp.luac"

for folder in $folders; do
  mkdir -p "$card/WIDGETS/$folder"
  # -X: without the Mac's file attributes, which would leave a "._main.lua" beside it on the card.
  cp -X "$repo/sd-card/WIDGETS/$folder/main.lua" "$card/WIDGETS/$folder/main.lua"
  rm -f "$card/WIDGETS/$folder/main.luac"
  # Its pictures too (the cockpits' panels).
  for picture in "$repo/sd-card/WIDGETS/$folder"/*.png; do
    if [ -f "$picture" ]; then cp -X "$picture" "$card/WIDGETS/$folder/"; fi
  done
done
sync

differ=""
for model in "$repo"/sd-card/MODELS/model*.yml; do
  name="$(basename "$model")"
  cmp -s "$model" "$card/MODELS/$name" || differ="$differ $name"
done
echo "Done: the models, the radio settings and the widgets ($folders) updated; the old files in $backup."
if [ -n "$differ" ]; then
  echo "Still different from the repo's card, changed on the radio since:$differ. Copy them into sd-card/MODELS."
fi
echo "Eject the card."
