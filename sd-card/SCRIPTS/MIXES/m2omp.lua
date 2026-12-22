-- The M2 EVO on its built-in OMP receiver (model "M2 EVO OMP", m2evo_omp.py) sends its pack's volts as A1 and no
-- current. This mixer script fills the model's Juice Gauge sensors so its alarms, calls and widgets work as before:
-- - VFAS: A1 as it comes, while the heli answers;
-- - Curr: an estimate, the M2 EVO's average draw in each idle up while the motor may spin (armed on SC, hold off on
--   SE), from 42 flights measured by the Juice Gauge (12 Nov to 8 Dec 2026): 110, 150 and 185 mAh a minute. The
--   model's mAh sensor adds it up (Consumption of Curr) and is reset with the pack, as before.
-- Typically 14% off a flight's real mAh, more on very calm or very hard flights. OMP's own head speeds may differ
-- from the idle ups these came from: check against the charger and change AMPS.
local AMPS = {[-1] = 6.6, [0] = 9.0, [1] = 11.1}
local CURR, VFAS = 0x0200, 0x0210
-- The model's Juice Gauge sensors were read with this instance; a script's value only reaches a sensor with the same.
local INSTANCE = 2
-- The heli counts as there for this long after its last answer (ticks of 10 ms): a short dropout keeps counting.
local LINK_HOLD = 500

local heardAt

local function init()
  heardAt = nil
end

local function run()
  local now = getTime()
  local volts = getValue('A1')
  if getRSSI() > 0 and volts and volts > 1 then
    heardAt = now
    setTelemetryValue(VFAS, 0, INSTANCE, math.floor(volts * 100 + 0.5), UNIT_VOLTS, 2, 'VFAS')
  end
  local there = heardAt ~= nil and now - heardAt < LINK_HOLD
  local driven = there and getValue('sc') == 1024 and getValue('se') == -1024
  local position = getValue('sb')
  local idleUp = position < -512 and -1 or position > 512 and 1 or 0
  local amps = driven and AMPS[idleUp] or 0
  setTelemetryValue(CURR, 0, INSTANCE, math.floor(amps * 10 + 0.5), UNIT_AMPS, 1, 'Curr')
end

return {init = init, run = run}
