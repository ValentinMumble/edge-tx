-- The GX10's stick lights for the helis, run all the time by a special function of both models (gx10_calls.py):
-- the left stick says what the motor may do: green disarmed and in hold, orange one switch away from spinning (armed in
-- hold, or disarmed with the throttle on), red when it can spin;
-- the right stick the same, but blue on the low rates (SF middle, or down with self-level).
-- The strip: the left ring (0 to 9), the right ring (10 to 19), then 8 lights on the board, which follow the left one.
-- The pack buttons' lights come after and are left to the radio.
local SAFE = {0, 50, 0}
local HALF = {180, 60, 0}
local LIVE = {180, 0, 0}
local LOW_RATES = {0, 0, 180}
local RIGHT_FIRST, RIGHT_LAST, LAST = 10, 19, 27
-- Painted again this often (ticks of 10 ms) even with nothing changed.
local AGAIN = 50

local shownLeft, shownRight, shownAt

local function init()
  shownLeft = nil
end

local function run()
  local armed = getValue('sc') == 1024
  local throttle = getValue('se') == -1024
  local left = armed and throttle and LIVE or (armed or throttle) and HALF or SAFE
  local right = getValue('sf') > -1024 and LOW_RATES or left
  local now = getTime()
  if left == shownLeft and right == shownRight and now - shownAt < AGAIN then return end
  for index = 0, LAST do
    local color = (index >= RIGHT_FIRST and index <= RIGHT_LAST) and right or left
    setRGBLedColor(index, color[1], color[2], color[3])
  end
  applyRGBLedColors()
  shownLeft, shownRight, shownAt = left, right, now
end

local function background()
end

return {run = run, background = background, init = init}
