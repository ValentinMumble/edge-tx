const name = 'K110Cockpit';

/**
 * The K110S's whole screen (480 × 227, under the top bar), laid out exactly as the M2 EVO's Cockpit so nothing moves
 * when switching models: each place shows the same thing, or the K110S's nearest one, as it has no telemetry.
 * - The warning lights in the Cockpit's slots: SAFE (green) or ARMED (SC down), THR ON or OFF (SE), LOW RATE (SF middle,
 *   practice rates) or LEVEL (SF down, 6G on them), RESCUE while SH is held (k110s_rescue.py: 6G, then a climb), TELE always dark (it has no
 *   telemetry), LOW BATT once the Pack timer has under 30 s left; "battery 50 %" and two buzzes once it is past half;
 *   the panel turns dark red while the motor can spin.
 * - The throttle as a quadrant: a detent per idle up (LOW, IU2, IU3, at the throttle each gives at mid stick, from the
 *   model's curves), CUT at its foot guarded in hold, the lever at the motor output (CH3); the collective at CH6
 *   against a degree scale.
 * - The Pack timer (timer 1, counting down from 4:00 as fast as CH9 says: a second a second at 90 % throttle) as the
 *   fuel gauge, the time left in its window and how fast it counts under it; the pack the 6-position buttons pick
 *   under the gauge, as on the Cockpit (the sortie's time is in the top bar).
 * - The data plate; the throttle curves where the Cockpit draws its pitch curve (Low RPM, IU2 and IU3, the one SB
 *   picks lit, with a dot at the throttle stick), and that idle up's pitch curve over them in blue (CPL in Low RPM,
 *   the stick straight in IU2 and IU3), with a dot at the pitch sent; the idle ups as three tiles where the Cockpit
 *   has its cell gauge, in SB's order (LOW up, IU2 middle, IU3 down), the one picked lit; the cyclic and the rudder.
 * Built as the Cockpit is, from EdgeTX's LVGL objects over two pictures of what never moves (scripts/cockpit-panel.mjs
 * draws both widgets' panels at the same positions); the curves are read again once a second, so a change made on the
 * radio shows.
 */
const options: any[] = [['PitchRange', VALUE, 12, 1, 20]];

type Options = {PitchRange: number};
type Light = {word: string; on: boolean; color: number; ink: number};
/** An idle up as SB picks it: its word, the curve its CH3 line flies (by name in the model) and the level if none. */
/**
 * An idle up: its word, its throttle curve by name (and the throttle drawn when the model has none), and its pitch
 * curve by name, none for the collective stick straight through (the model's Pitch line on CH6).
 */
type Mode = {word: string; curve: string; fallback: number; pitch?: string};
/** What an idle up's curve gives, worked out when the curves are read: the objects read it. */
type Shape = {
  curve?: Curve;
  /** The curve across its plot, and where its label sits (y). */
  points: [number, number][];
  /** Its pitch curve across the same plot (the collective stick across, the pitch up). */
  pitch: [number, number][];
  labelY: number;
  /** Its throttle (0 to 100 %) at mid stick, and its lowest and highest. */
  level: number;
  low: number;
  high: number;
};
/** What the screen shows, worked out once a refresh: the objects read it. */
type View = {
  live: boolean;
  motorOff: boolean;
  hold: boolean;
  /** The idle up SB picks, 1 (up, Low RPM) to 3. */
  idle: number;
  throttle: number;
  /** The throttle stick (-1024 to 1024). */
  stick: number;
  degrees: number;
  /** The pitch sent (CH6, -100 to 100 %). */
  collective: number;
  /**
   * The right stick and the left one across, and the aileron, elevator and rudder sent (CH1, CH2, CH4: after rates and
   * expo), -1024 to 1024.
   */
  aileron: number;
  elevator: number;
  rudder: number;
  sentAileron: number;
  sentElevator: number;
  sentRudder: number;
  /** The Pack timer: seconds left (below 0 once past), seconds it starts from, how fast it counts now (0 to 1). */
  left: number;
  start: number;
  rate: number;
  /** The 6-position button pressed, 1 to 6: the pack plugged in (PACKS). */
  button: number;
  lights: Light[];
  /** Practice rates on (SF middle or down, practice_on_sc.py): calmer cyclic and rudder, the pitch on CPP but in Low RPM. */
  practice: boolean;
  /** The practice rates' share of the cyclic, %, while they are on (0 when the model does not say). */
  practiceRate: number;
  /**
   * The arming switch as drawn, moving towards what SC and SE say (swing): its guard from closed (0) to open (1), its
   * lever from down (-1) to up (1), and when they last moved (getTime, -1 before the first look).
   */
  guard: number;
  lever: number;
  swung: number;
};
type Widget = {
  zone: Zone;
  options: Options;
  /** The idle ups' curves, as MODES orders them. */
  shapes: Shape[];
  /** The practice pitch curve (CPP, SF middle or down in IU2 and IU3) across the plot. */
  practice: [number, number][];
  /** When the curves were last read (getTime, tens of ms). */
  since: number;
  /** "Battery 50 %" said on this pack: said once the Pack timer is past half, again after it is reset. */
  halfSaid: boolean;
  /** The screen's objects still to build (buildNext), and how many of them are. */
  waiting: Waiting[];
  built: number;
  view: View;
};

/** SB up, middle, down: the curves are the model's CH3 and CH6 lines' (k110s_iu1_low.py, k110s_idle_pitch.py). */
const MODES: Mode[] = [
  {word: 'LOW', curve: 'Low', fallback: 55, pitch: 'CPL'},
  {word: 'IU2', curve: 'IU2', fallback: 70, pitch: 'CP2'},
  {word: 'IU3', curve: 'IU3', fallback: 90, pitch: 'CP3'},
];
/** The packs by 6-position button, as Flightdown has them for the K110S: the three XK 1S 450 mAh on 1, 2 and 3. */
const PACKS = ['XK 1', 'XK 2', 'XK 3'];
const PACK_MAH = 450;
/** mAhRe's battery calls, as the Cockpit says them on the M2 EVO: "battery 50 %" at HALF_FLOWN. */
const HALF_SOUND = '/WIDGETS/mAhRe/sounds/Bat50L.wav';
/**
 * Seconds flown (on the Pack timer) when a pack is half used: its resting volts after landing, 8 packs on 24 to 26 Nov
 * 2026, used 10.6 to 15.3 % a minute of flying, half by about 3:20 flown hard and 4:30 gently.
 */
const HALF_FLOWN = 210;
/** Under this many seconds left on the Pack timer, LOW BATT lights (it has no telemetry to tell). */
const LOW_TIME = 30;

const rgb = (color: number) => lcd.RGB(color);
const INK = rgb(0xe9ecef);
const MUTED = rgb(0x9aa3ad);
const DIM = rgb(0x6b737c);
const LABEL = rgb(0xc9ced3);
const DIGITS = rgb(0x7cffb2);
const GREEN = rgb(0x4fd18b);
/** The pitch curve and its dot, over the green throttle curves. */
const BLUE = rgb(0x6cb4ff);
const AMBER = 0xffb020;
const RED = 0xff4d4f;
const UNLIT = rgb(0x4d5257);
const EDGE = rgb(0x3a3d40);
const DARK_INK = 0x141414;

/** The lever gates run from y 42 (top) to 198 (bottom), as in the panel picture. */
const TOP = 55;
const BOTTOM = 198;
/** The idle up tiles, as in the panel picture: one over the other where the Cockpit has its cell gauge. */
const TILE_X = 412;
const TILE_Y = 92;
const TILE_W = 60;
const TILE_H = 19;
const TILE_STEP = 21;

/** A channel's output (from 0), its reversal undone (the K110S reverses none of CH3, CH6 and CH9). */
function output(index: number): number {
  const value = getOutputValue(index);
  return model.getOutput(index)?.revert === 1 ? -value : value;
}
const clamp = (value: number, low: number, high: number) => math.max(low, math.min(high, value));

/**
 * The pack button pressed, 1 to 6: on the GX10 the one of SW1 to SW6 that is on (one group, one always on), on the
 * TX16S its 6-position buttons ("6pos" in Lua, "P2" in its logs, -1024 to 1024 in six steps). Each radio reads the
 * other's names as 0.
 */
function button(): number {
  for (let index = 1; index <= 6; index += 1) {
    if (getValue(`SW${index}`) > 0) return index;
  }
  return clamp(math.floor((getValue('6pos') + 1024) / 409.6 + 0.5) + 1, 1, 6);
}

/**
 * The arming switch's moves (swing, armSwitch): the guard swings open or shut in GUARD_SWING s, turning GUARD_TURN
 * radians on its hinge (y HINGE), GUARD_LONG px long; the lever flips in LEVER_FLIP s, its ball LEVER_LONG px from the
 * nut's centre (y NUT).
 */
const GUARD_SWING = 0.3;
const GUARD_TURN = (108.5 * math.pi) / 180;
const GUARD_LONG = 22;
const HINGE = 12;
const LEVER_FLIP = 0.15;
const LEVER_LONG = 9;
const NUT = 23;
/** Slow in, slow out: a share of a move (0 to 1) as drawn. */
const ease = (share: number) => share * share * (3 - 2 * share);
/** A step from `from` towards `to`, at most `step`. */
const toward = (from: number, to: number, step: number) =>
  from < to ? math.min(to, from + step) : math.max(to, from - step);
const round = (value: number) => math.floor(value + 0.5);

/** A timer's seconds as the radio shows them: 3:42, -0:12 once past zero, 1h07 past an hour. */
function clock(seconds: number): string {
  const whole = math.floor(math.abs(seconds));
  const hours = math.floor(whole / 3600);
  const minutes = math.floor((whole % 3600) / 60);
  const sign = seconds < 0 ? '-' : '';
  return hours > 0
    ? `${sign}${hours}h${string.format('%02d', minutes)}`
    : `${sign}${minutes}:${string.format('%02d', whole % 60)}`;
}

/** Works out what the screen shows now, once, for the objects to read. */
function look(widget: Widget): void {
  const view = widget.view;
  const armed = getValue('sc') === 1024;
  view.hold = getValue('se') !== -1024;
  const mode = getValue('sb');
  view.idle = mode <= -512 ? 1 : mode >= 512 ? 3 : 2;
  view.motorOff = view.hold || !armed;
  view.live = !view.motorOff;
  view.stick = getValue('thr');
  view.throttle = ((output(2) + 1024) / 2048) * 100;
  view.degrees = (output(5) / 1024) * (widget.options.PitchRange || 12);
  view.collective = (output(5) / 1024) * 100;
  view.practice = getValue('sf') > -1024;
  view.practiceRate = view.practice ? practiceRate() : 0;
  view.aileron = getValue('ail');
  view.elevator = getValue('ele');
  view.sentAileron = output(0);
  view.sentElevator = output(1);
  view.rudder = getValue('rud');
  view.sentRudder = output(3);
  const pack = model.getTimer(0);
  view.start = (pack?.start ?? 0) > 0 ? (pack?.start as number) : 240;
  view.left = pack?.value ?? view.start;
  view.button = button();
  // The Pack timer counts relative to CH9 (THR_REL): from nothing at -100 % to a second a second at 100 %, only while
  // the motor may run (its switch, !L10). The radio reads CH9 after its reversal, as getOutputValue gives it.
  view.rate = view.live ? clamp((getOutputValue(8) + 1024) / 2048, 0, 1) : 0;

  // The Cockpit's lights, slot for slot: RESCUE while SH is held, TELE dark (no telemetry, which is normal here).
  const lights = view.lights;
  const set = (index: number, word: string, on: boolean, color: number, ink = DARK_INK) => {
    const light = lights[index];
    light.word = word;
    light.on = on;
    light.color = color;
    light.ink = ink;
  };
  if (armed) set(0, 'ARMED', true, AMBER);
  else set(0, 'SAFE', true, 0x4fd18b);
  set(1, view.hold ? 'THR OFF' : 'THR ON', !view.hold, AMBER);
  // LOW RATE lights while the practice rates fly (SF middle), LEVEL in 6G on them (SF down).
  const rescue = getValue('sh') > 0;
  set(2, getValue('sf') >= 1024 ? 'LEVEL' : 'LOW RATE', view.practice, 0x3b75a9, 0xffffff);
  set(3, 'RESCUE', rescue, 0x8a1c20, 0xffffff);
  set(4, 'LOW BATT', view.left < LOW_TIME, RED);
  set(5, 'TELE', false, 0x8a1c20, 0xffffff);
  swing(view, armed);
}

/** A point at `radius` from a centre, at `angle` degrees clockwise from 12 o'clock. */
function at(centerX: number, centerY: number, radius: number, angle: number): [number, number] {
  const radians = (angle * math.pi) / 180;
  return [
    math.floor(centerX + math.sin(radians) * radius + 0.5),
    math.floor(centerY - math.cos(radians) * radius + 0.5),
  ];
}

/** EdgeTX's line heights on the TX16S (its fonts' line_height): a label's box is this tall. */
function lineHeight(font: number): number {
  return font === TINSIZE ? 12 : font === SMLSIZE ? 17 : font === BOLD ? 20 : 21;
}

/**
 * Moves the arming switch as drawn towards what SC and SE say, by the time since the last look: the guard open while
 * armed, the lever up while the throttle is on. At once on the first look, or after a gap (the screen hidden): it
 * opens as things are, not replaying a move.
 */
function swing(view: View, armed: boolean): void {
  const now = getTime();
  const guard = armed ? 1 : 0;
  const lever = view.lights[1].on ? 1 : -1;
  const seconds = (now - view.swung) / 100;
  if (view.swung < 0 || seconds > 0.5) {
    view.guard = guard;
    view.lever = lever;
  } else {
    view.guard = toward(view.guard, guard, seconds / GUARD_SWING);
    view.lever = toward(view.lever, lever, (2 * seconds) / LEVER_FLIP);
  }
  view.swung = now;
}

/**
 * Arming (SC) and the throttle (SE) as one guarded toggle switch, as on an aircraft's switch panel, in its box across
 * the top left, the box lit as a warning light: green SAFE, amber ARMED, red THR ON (the motor can spin). On a black
 * plate, a chrome bat lever on its nut, up ON (throttle on), down OFF; the red guard closed over it while SAFE (its
 * hinge bar and pivots on top, a ridge down its middle), flipped up off it once ARMED; disarmed with the throttle on,
 * UNARMED with THR ON small under it, in amber, not safe, the lever's ball peeking over the closed guard. The word
 * after it. The guard swings and the lever flips (swing): the guard turns on its hinge towards the eye, its face
 * shortening and darkening, edge-on halfway, then its inside rising above the hinge; the lever's bat shortens into the
 * nut and grows out of its other side. Only rectangles, circles and labels, shown, hidden, moved and sized.
 */
function armSwitch(view: View): LvglObject[] {
  const lights = view.lights;
  const armed = () => lights[0].word === 'ARMED';
  const live = () => armed() && lights[1].on;
  const safeOn = () => !armed() && lights[1].on;
  const x = 40;
  const outline = rgb(0x2a2d30);
  const chrome = rgb(0xc9ced3);
  const shine = rgb(0xf4f6f8);
  const pivot = rgb(0xb9bec3);
  const edge = rgb(0x3d080a);
  const inside = rgb(0x6e1013);
  // The guard as drawn: closed, open, or on its way, facing the eye (before edge-on) or flipped (past it), so many px
  // of it seen.
  const closed = () => view.guard <= 0.02;
  const open = () => view.guard >= 0.98;
  const turn = () => ease(view.guard) * GUARD_TURN;
  const reach = () => GUARD_LONG * math.cos(turn());
  const facing = () => !closed() && !open() && reach() >= 0;
  const flipped = () => !closed() && !open() && reach() < 0;
  const seen = () => math.max(2, math.floor(math.abs(reach()) + 0.5));
  // Its face darkens as it turns from the light.
  const face = () => {
    const light = 0.55 + 0.45 * math.cos(turn());
    return lcd.RGB(math.floor(0xc8 * light), math.floor(0x26 * light), math.floor(0x2b * light));
  };
  // The lever's ball, under the nut (down) to over it (up), through it as it flips; its bat between.
  const tip = () => math.floor(NUT - LEVER_LONG * (ease((view.lever + 1) / 2) * 2 - 1) + 0.5);
  const top = () => math.min(tip(), NUT);
  const length = () => math.abs(tip() - NUT);
  return [
    {
      type: 'rectangle',
      x: 16,
      y: 5,
      w: 146,
      h: 31,
      filled: true,
      // Annunciator colours: a true green, the panel's amber, a deep red.
      color: () => rgb(live() ? 0xd6282e : armed() || safeOn() ? AMBER : 0x34a853),
    },
    {type: 'rectangle', x: 16, y: 5, w: 146, h: 31, color: EDGE},
    // The guard flipped up off the switch, its inside seen, hinged at the plate's top.
    {type: 'rectangle', x: 29, y: 5, w: 23, h: 8, filled: true, color: inside, visible: open},
    {type: 'rectangle', x: 31, y: 6, w: 19, h: 5, filled: true, color: rgb(0x8f191e), visible: open},
    {type: 'rectangle', x: 29, y: 5, w: 23, h: 1, filled: true, color: rgb(0xec7276), visible: open},
    {type: 'rectangle', x: 29, y: 5, w: 23, h: 8, color: edge, visible: open},
    // Swinging, past edge-on: its inside, rising above the hinge, behind the lever as when open.
    {
      type: 'rectangle',
      x: 29,
      y: HINGE - 7,
      w: 23,
      h: 8,
      filled: true,
      color: inside,
      pos: () => $multi(29, HINGE - seen()),
      size: () => $multi(23, seen() + 1),
      visible: flipped,
    },
    {
      type: 'rectangle',
      x: 29,
      y: HINGE - 7,
      w: 23,
      h: 8,
      color: edge,
      pos: () => $multi(29, HINGE - seen()),
      size: () => $multi(23, seen() + 1),
      visible: flipped,
    },
    {type: 'circle', x: 31, y: HINGE, radius: 2, filled: true, color: pivot, visible: () => open() || flipped()},
    {type: 'circle', x: 49, y: HINGE, radius: 2, filled: true, color: pivot, visible: () => open() || flipped()},
    // The black plate, the nut, the lever.
    {type: 'rectangle', x: 30, y: 13, w: 21, h: 21, filled: true, color: rgb(0x15181b)},
    {type: 'rectangle', x: 30, y: 13, w: 21, h: 21, color: rgb(0x3a3e42)},
    {type: 'circle', x, y: NUT, radius: 6, filled: true, color: outline},
    {type: 'circle', x, y: NUT, radius: 5, filled: true, color: rgb(0xb9bec3)},
    {type: 'circle', x, y: NUT, radius: 3, filled: true, color: rgb(0x5d6268)},
    {type: 'circle', x: x - 2, y: NUT - 2, radius: 1, filled: true, color: shine},
    {
      type: 'rectangle',
      x: x - 3,
      y: NUT - 1,
      w: 6,
      h: LEVER_LONG + 2,
      filled: true,
      color: outline,
      pos: () => $multi(x - 3, top() - 1),
      size: () => $multi(6, length() + 2),
      visible: () => length() >= 1,
    },
    {
      type: 'rectangle',
      x: x - 2,
      y: NUT,
      w: 4,
      h: LEVER_LONG,
      filled: true,
      color: chrome,
      pos: () => $multi(x - 2, top()),
      size: () => $multi(4, length()),
      visible: () => length() >= 1,
    },
    {
      type: 'rectangle',
      x: x - 1,
      y: NUT + 2,
      w: 1,
      h: LEVER_LONG - 4,
      filled: true,
      color: shine,
      pos: () => $multi(x - 1, top() + 2),
      size: () => $multi(1, length() - 4),
      visible: () => length() > 4,
    },
    {type: 'circle', x, y: NUT + LEVER_LONG, radius: 4, filled: true, color: outline, pos: () => $multi(x, tip())},
    {
      type: 'circle',
      x,
      y: NUT + LEVER_LONG,
      radius: 3,
      filled: true,
      color: rgb(0xdfe3e7),
      pos: () => $multi(x, tip()),
    },
    {
      type: 'circle',
      x: x - 1,
      y: NUT + LEVER_LONG - 1,
      radius: 1,
      filled: true,
      color: rgb(0xffffff),
      pos: () => $multi(x - 1, tip() - 1),
    },
    // The guard closed over it all: a red cap, its hinge bar and pivots, a ridge, a shine, a lip.
    {type: 'rectangle', x: 29, y: 9, w: 23, h: 25, filled: true, color: rgb(0xc8262b), visible: closed},
    {type: 'rectangle', x: 29, y: 9, w: 23, h: 4, filled: true, color: rgb(0x7d1418), visible: closed},
    {type: 'circle', x: 31, y: 11, radius: 2, filled: true, color: pivot, visible: closed},
    {type: 'circle', x: 49, y: 11, radius: 2, filled: true, color: pivot, visible: closed},
    {type: 'rectangle', x: 38, y: 14, w: 5, h: 18, filled: true, color: rgb(0xa31d22), visible: closed},
    {type: 'rectangle', x: 39, y: 14, w: 3, h: 18, filled: true, color: rgb(0xd8383d), visible: closed},
    {type: 'rectangle', x: 31, y: 14, w: 2, h: 18, filled: true, color: rgb(0xef8084), visible: closed},
    {type: 'rectangle', x: 29, y: 32, w: 23, h: 2, filled: true, color: rgb(0x8f191e), visible: closed},
    {type: 'rectangle', x: 29, y: 9, w: 23, h: 25, color: edge, visible: closed},
    // Swinging, before edge-on: its face, shortening and darkening, over the lever, its hinge bar and pivots on top.
    {
      type: 'rectangle',
      x: 29,
      y: HINGE - 2,
      w: 23,
      h: GUARD_LONG + 2,
      filled: true,
      color: face,
      size: () => $multi(23, seen() + 2),
      visible: facing,
    },
    {type: 'rectangle', x: 29, y: HINGE - 2, w: 23, h: 3, filled: true, color: rgb(0x7d1418), visible: facing},
    {
      type: 'rectangle',
      x: 29,
      y: HINGE - 2,
      w: 23,
      h: GUARD_LONG + 2,
      color: edge,
      size: () => $multi(23, seen() + 2),
      visible: facing,
    },
    {type: 'circle', x: 31, y: HINGE, radius: 2, filled: true, color: pivot, visible: facing},
    {type: 'circle', x: 49, y: HINGE, radius: 2, filled: true, color: pivot, visible: facing},
    // Closed with the lever up (disarmed, throttle on): not safe, the lever's ball peeking over the guard.
    {type: 'circle', x, y: 9, radius: 4, filled: true, color: outline, visible: () => closed() && view.lever > 0},
    {
      type: 'circle',
      x,
      y: 9,
      radius: 3,
      filled: true,
      color: rgb(0xdfe3e7),
      visible: () => closed() && view.lever > 0,
    },
    {
      type: 'circle',
      x: x - 1,
      y: 8,
      radius: 1,
      filled: true,
      color: rgb(0xffffff),
      visible: () => closed() && view.lever > 0,
    },
    {
      ...label(
        106,
        21,
        () => (live() ? 'THR ON' : armed() ? 'ARMED' : 'SAFE'),
        BOLD,
        () => rgb(live() ? 0xffffff : 0x0d1a12),
        CENTER,
      ),
      visible: () => !safeOn(),
    },
    // UNARMED, and THR ON small under it.
    {...label(106, 16, 'UNARMED', BOLD, rgb(0x0d1a12), CENTER), visible: safeOn},
    {...label(106, 29, 'THR ON', TINSIZE, rgb(0x0d1a12), CENTER), visible: safeOn},
  ];
}

/**
 * A label where lcd.drawText with VCENTER put its text: its box's top half a line above `y`, and `x` its left, its
 * centre (CENTER) or its right (RIGHT), the box as wide as fits on the screen.
 */
function label(
  x: number,
  y: number,
  text: string | (() => string),
  font: number,
  color: number | (() => number),
  align = 0,
): LvglObject {
  const object: LvglObject = {type: 'label', x, y: y - math.floor(lineHeight(font) / 2), text, font, color};
  if (align === CENTER) {
    const width = 2 * math.min(80, x, 480 - x);
    object.x = x - width / 2;
    object.w = width;
    object.align = CENTER;
  } else if (align === RIGHT) {
    const width = math.min(160, x);
    object.x = x - width;
    object.w = width;
    object.align = RIGHT;
  }
  return object;
}

type Dial = {
  centerX: number;
  centerY: number;
  radius: number;
  title: string;
  value: () => number;
  labels: [number, string][];
};

/** The big round instrument's figures, name, needle and hub (0 to 100): its face and window are in the panel. */
function dial(spec: Dial): LvglObject[] {
  const {centerX: x, centerY: y, radius} = spec;
  const angle = (value: number) => -135 + (clamp(value, 0, 100) / 100) * 270;
  const objects: LvglObject[] = [];
  for (const [value, text] of spec.labels) {
    const [labelX, labelY] = at(x, y, radius - 20, angle(value));
    objects.push(label(labelX, labelY, text, 0, INK, CENTER));
  }
  objects.push(label(x, y - math.floor(radius * 0.32), spec.title, SMLSIZE, MUTED, CENTER));
  // The needle: a thick line from just behind the hub to near the scale, then the hub over it.
  objects.push({
    type: 'line',
    thickness: 3,
    rounded: true,
    color: rgb(0xffffff),
    pts: () => {
      const needle = angle(spec.value());
      return [at(x, y, 9, needle + 180), at(x, y, radius - 5, needle)];
    },
  });
  objects.push({type: 'circle', x, y, radius: 5, filled: true, color: rgb(0x2a2d30)});
  objects.push({type: 'circle', x, y, radius: 5, color: rgb(0x888888)});
  return objects;
}

/** The curves' plot (its box and cross are in the panel picture): centre and half sizes, -100 to 100 each way. */
const PLOT_X = 363;
const PLOT_Y = 157;
const PLOT_W = 38;
const PLOT_H = 44;
const plotAt = (across: number, up: number): [number, number] => [
  PLOT_X + math.floor((clamp(across, -100, 100) / 100) * PLOT_W + 0.5),
  PLOT_Y - math.floor((clamp(up, -100, 100) / 100) * PLOT_H + 0.5),
];

/** Where a curve's points sit across: its own x (ends included), else evenly from -100 to 100. */
function curveXs(curve: Curve): number[] {
  const xs: number[] = [];
  for (let index = 0; index < curve.y.length; index++) {
    xs.push(curve.x ? curve.x[index] : -100 + (200 * index) / (curve.y.length - 1));
  }
  return xs;
}

/** A curve's value at `across` (%): its points joined straight, as the mixer applies it. */
function curveAt(curve: Curve, across: number): number {
  const xs = curveXs(curve);
  for (let index = 1; index < xs.length; index++) {
    if (across <= xs[index] || index === xs.length - 1) {
      const span = xs[index] - xs[index - 1];
      const share = span === 0 ? 1 : clamp((across - xs[index - 1]) / span, 0, 1);
      return curve.y[index - 1] + share * (curve.y[index] - curve.y[index - 1]);
    }
  }
  return 0;
}

/** A motor curve's value (-100 to 100) as throttle (0 to 100 %). */
const percentOf = (value: number) => round((value + 100) / 2);

/**
 * Reads the idle ups' curves from the model (EdgeTX keeps 32, found by name) and works out what the screen draws from
 * them: each curve's line, its level, lowest and highest, and its label, over the highest curve and under the others,
 * where they spread at three quarters of the stick.
 */
function readShapes(widget: Widget): void {
  const curves: Record<string, Curve> = {};
  for (let index = 0; index < 32; index++) {
    const curve = model.getCurve(index);
    if (curve && curve.name !== '' && curve.y.length >= 2) curves[curve.name] = curve;
  }
  let top = 0;
  MODES.forEach((mode, index) => {
    const curve = curves[mode.curve];
    const shape = widget.shapes[index];
    shape.curve = curve;
    if (!curve) {
      shape.points = [plotAt(-100, mode.fallback * 2 - 100), plotAt(100, mode.fallback * 2 - 100)];
      shape.level = mode.fallback;
      shape.low = mode.fallback;
      shape.high = mode.fallback;
    } else {
      const xs = curveXs(curve);
      const points: [number, number][] = [];
      for (let point = 0; point < xs.length; point++) points.push(plotAt(xs[point], curve.y[point]));
      let lowest = curve.y[0];
      let highest = curve.y[0];
      for (const value of curve.y) {
        lowest = math.min(lowest, value);
        highest = math.max(highest, value);
      }
      shape.points = points;
      shape.level = percentOf(curveAt(curve, 0));
      shape.low = percentOf(lowest);
      shape.high = percentOf(highest);
    }
    if (shape.level > widget.shapes[top].level) top = index;
    const pitch = mode.pitch === undefined ? undefined : curves[mode.pitch];
    if (pitch) {
      const xs = curveXs(pitch);
      const points: [number, number][] = [];
      for (let point = 0; point < xs.length; point++) points.push(plotAt(xs[point], pitch.y[point]));
      shape.pitch = points;
    } else {
      shape.pitch = [plotAt(-100, -100), plotAt(100, 100)];
    }
  });
  // The practice pitch line (SF middle or down): CPP across the plot, else the stick straight.
  const practice = curves.CPP;
  widget.practice = practice
    ? curveXs(practice).map((across, point) => plotAt(across, practice.y[point]))
    : [plotAt(-100, -100), plotAt(100, 100)];
  MODES.forEach((mode, index) => {
    const shape = widget.shapes[index];
    const [, lineY] = plotAt(50, shape.curve ? curveAt(shape.curve, 50) : mode.fallback * 2 - 100);
    shape.labelY = clamp(lineY + (index === top ? -8 : 8), PLOT_Y - PLOT_H, PLOT_Y + PLOT_H);
  });
}

/**
 * The GX10's compact panel: 320 × 204 under its top bar, where the TX16S has 480 × 227 (the zone tells which). The same
 * parts as on the TX16S's, each moved and scaled from its place there (its box: from x, y, w, h; to x, y; scale), the
 * curve plot and the cell gauge (the K110S's idle up tiles) left out: the arming box and the four lights at their size
 * across the top, then the levers (small), the big gauge, and the data plate (picture, then name and cells) over the
 * cyclic. The panel's own picture (scripts/cockpit-panel.mjs) pastes its parts at these same places: change them
 * together.
 */
type Place = {fromX: number; fromY: number; w: number; h: number; toX: number; toY: number; scale: number};
const COMPACT: Record<string, Place> = {
  arm: {fromX: 16, fromY: 5, w: 146, h: 31, toX: 4, toY: 6, scale: 1},
  light2: {fromX: 166, fromY: 5, w: 71, h: 17, toX: 164, toY: 3, scale: 1},
  light3: {fromX: 241, fromY: 5, w: 71, h: 17, toX: 239, toY: 3, scale: 1},
  light4: {fromX: 316, fromY: 5, w: 71, h: 17, toX: 164, toY: 22, scale: 1},
  light5: {fromX: 391, fromY: 5, w: 71, h: 17, toX: 239, toY: 22, scale: 1},
  levers: {fromX: 12, fromY: 40, w: 128, h: 181, toX: 3, toY: 58, scale: 0.7},
  gauge: {fromX: 146, fromY: 40, w: 160, h: 177, toX: 94, toY: 46, scale: 0.875},
  platePicture: {fromX: 324, fromY: 33, w: 66, h: 44, toX: 251, toY: 48, scale: 0.8},
  plateText: {fromX: 396, fromY: 30, w: 74, h: 50, toX: 245, toY: 78, scale: 1},
  cyclic: {fromX: 414, fromY: 153, w: 52, h: 67, toX: 256, toY: 134, scale: 1},
};
/** The compact panel's size, and the zone width under which a widget draws it. */
const COMPACT_W = 320;
const COMPACT_H = 204;
const COMPACT_UNDER = 400;

/** An object still to be built, and its part's place on the compact panel (none: where it is). */
type Waiting = {object: LvglObject; place?: Place};
/**
 * How many objects a refresh builds. EdgeTX stops a widget at 20,000 Lua steps a call ("CPU limit"), and moving every
 * object to the compact panel and building it in create() took over that: update() lists them, refresh() builds a few.
 */
const BATCH = 8;

/**
 * An object moved to its part's place on the compact panel: its position, size, radius, line width and points, now or
 * as its functions give them; a box's children (placed inside it) only scaled.
 */
function moved(object: LvglObject, place: Place, inside = false): LvglObject {
  const scale = place.scale;
  const across = (x: number) => math.floor((inside ? x * scale : place.toX + (x - place.fromX) * scale) + 0.5);
  const down = (y: number) => math.floor((inside ? y * scale : place.toY + (y - place.fromY) * scale) + 0.5);
  const length = (size: number) => (size <= 1 ? size : math.max(1, math.floor(size * scale + 0.5)));
  const copy: LvglObject = {...object};
  if (object.x !== undefined) copy.x = across(object.x);
  if (object.y !== undefined) copy.y = down(object.y);
  if (object.w !== undefined) copy.w = length(object.w);
  if (object.h !== undefined) copy.h = length(object.h);
  if (object.thickness !== undefined) copy.thickness = length(object.thickness);
  // A label's box is wider than its text (label()): kept on the screen, its text where it was.
  if (object.type === 'label' && !inside && copy.x !== undefined && copy.w !== undefined) {
    if (object.align === CENTER) {
      const over = math.max(-copy.x, copy.x + copy.w - COMPACT_W, 0);
      copy.x = copy.x + over;
      copy.w = copy.w - 2 * over;
    } else if (object.align === RIGHT && copy.x < 0) {
      copy.w = copy.w + copy.x;
      copy.x = 0;
    }
  }
  const radius = object.radius;
  if (typeof radius === 'function') copy.radius = () => length(radius());
  else if (radius !== undefined) copy.radius = length(radius);
  const points = object.pts;
  const movePoints = (given: [number, number][]) => {
    const result: [number, number][] = [];
    for (const [x, y] of given) result.push([across(x), down(y)]);
    return result;
  };
  if (typeof points === 'function') copy.pts = () => movePoints(points());
  else if (points !== undefined) copy.pts = movePoints(points);
  const pos = object.pos;
  if (pos) {
    copy.pos = () => {
      const [x, y] = pos();
      return $multi(across(x), down(y));
    };
  }
  const size = object.size;
  if (size) {
    copy.size = () => {
      const [w, h] = size();
      return $multi(length(w), length(h));
    };
  }
  if (object.children) {
    const children: LvglObject[] = [];
    for (const child of object.children) children.push(moved(child, place, true));
    copy.children = children;
  }
  return copy;
}

/** Every object of the screen, in drawing order, for buildNext to build. */
function objects(widget: Widget): Waiting[] {
  const view = widget.view;
  const compact = widget.zone.w < COMPACT_UNDER;
  const shapes = widget.shapes;
  const list: Waiting[] = [];
  const panels: LvglObject[] = [
    // The panel's fixed parts, grey, or dark red while live (armed, throttle on: the motor can spin), on full rates.
    {
      type: 'image',
      x: 0,
      y: 0,
      w: compact ? COMPACT_W : 480,
      h: compact ? COMPACT_H : 227,
      file: compact ? '/WIDGETS/K110Cockpit/panel-gx10.png' : '/WIDGETS/K110Cockpit/panel.png',
    },
    {
      type: 'image',
      x: 0,
      y: 0,
      w: compact ? COMPACT_W : 480,
      h: compact ? COMPACT_H : 227,
      file: compact ? '/WIDGETS/K110Cockpit/panel-live-gx10.png' : '/WIDGETS/K110Cockpit/panel-live.png',
      visible: () => view.live && !view.practice,
    },
    // Dark blue on practice rates (SF middle or down), live or not: the whole screen says which rates fly.
    {
      type: 'image',
      x: 0,
      y: 0,
      w: compact ? COMPACT_W : 480,
      h: compact ? COMPACT_H : 227,
      file: compact ? '/WIDGETS/K110Cockpit/panel-practice-gx10.png' : '/WIDGETS/K110Cockpit/panel-practice.png',
      visible: () => view.practice,
    },
  ];
  for (const object of panels) list.push({object});
  // Each part's objects, with its place on the GX10's compact panel; a part it leaves out, left out.
  const put = (part: string, ...objects: LvglObject[]) => {
    if (!compact) {
      for (const object of objects) list.push({object});
      return;
    }
    const place = COMPACT[part];
    if (place !== undefined) for (const object of objects) list.push({object, place});
  };

  // The warning lights: their boxes are in the panel picture, dark; a lit light fills its own.
  // Arming and the throttle: one guarded switch across the first two lights' boxes.
  put('arm', ...armSwitch(view));
  view.lights.forEach((light, index) => {
    if (index < 2) return;
    const x = 16 + index * 75;
    put(
      `light${index}`,
      {type: 'rectangle', x, y: 5, w: 71, h: 17, filled: true, color: () => rgb(light.color), visible: () => light.on},
      {type: 'rectangle', x, y: 5, w: 71, h: 17, color: EDGE, visible: () => light.on},
      label(
        x + 35,
        13,
        () => light.word,
        SMLSIZE,
        () => (light.on ? rgb(light.ink) : UNLIT),
        CENTER,
      ),
    );
  });

  // The throttle quadrant: a detent for each idle up, evenly spaced up the gate whatever their throttles, CUT at the
  // foot. The lever stands at the motor output, in proportion between the detents: in Low RPM it rides the ramp
  // between CUT and LOW.
  const stopY = (index: number) => math.floor(BOTTOM - (index / 4) * (BOTTOM - TOP));
  const throttleY = (percent: number) => {
    const stops = [0, shapes[0].level, shapes[1].level, shapes[2].level, 100];
    for (let index = 1; index < stops.length; index++) {
      if (percent <= stops[index] || index === stops.length - 1) {
        const span = stops[index] - stops[index - 1];
        const share = span > 0 ? clamp((percent - stops[index - 1]) / span, 0, 1) : 1;
        return math.floor(stopY(index - 1) - share * (stopY(index - 1) - stopY(index)));
      }
    }
    return BOTTOM;
  };
  put(
    'levers',
    label(44, 47, 'THROTTLE', TINSIZE, LABEL, CENTER),
    label(108, 47, 'PITCH', TINSIZE, LABEL, CENTER),
    label(26, stopY(0) - 5, 'CUT', TINSIZE, rgb(RED), RIGHT),
  );
  MODES.forEach((mode, index) => {
    const y = stopY(index + 1);
    const current = () => view.idle === index + 1 && !view.motorOff;
    // The gate's notch is in the panel picture, its edges lit green at the idle up flown; its placard: IU2 / 70.
    put(
      'levers',
      {type: 'hline', x: 33, y: y - 3, w: 7, h: 1, color: GREEN, visible: current},
      {type: 'hline', x: 33, y: y + 3, w: 7, h: 1, color: GREEN, visible: current},
      label(30, y - 5, mode.word, TINSIZE, () => (current() ? GREEN : MUTED), RIGHT),
      label(30, y + 5, () => `${shapes[index].level}`, TINSIZE, DIM, RIGHT),
    );
  });
  // The throttle's T-handle across its gate: a stem out of the slot, a knob lit along its top edge and shaded along
  // its foot, grey when the motor cannot run (the K110S has no head speed knob to show on it).
  put('levers', {
    type: 'box',
    x: 21,
    y: BOTTOM - 10,
    w: 46,
    h: 23,
    pos: () => $multi(21, throttleY(view.throttle) - 10),
    children: [
      {type: 'rectangle', x: 21, y: 17, w: 4, h: 6, filled: true, color: rgb(0x5a5f64)},
      {type: 'rectangle', x: 0, y: 0, w: 46, h: 20, filled: true, color: rgb(0x020303)},
      {
        type: 'rectangle',
        x: 2,
        y: 2,
        w: 42,
        h: 16,
        filled: true,
        color: () => (view.motorOff ? rgb(0x7b8189) : rgb(0xdfe3e7)),
      },
      {type: 'hline', x: 2, y: 2, w: 42, h: 1, color: () => (view.motorOff ? rgb(0x9aa0a6) : rgb(0xffffff))},
      {type: 'hline', x: 2, y: 17, w: 42, h: 1, color: rgb(0x4a4f55)},
    ],
  });
  // The guard in hold: a striped bar across the gate above CUT, as on a real quadrant.
  const stripes: LvglObject[] = [];
  for (let stripe = 0; stripe < 4; stripe++) {
    stripes.push({
      type: 'rectangle',
      x: 2 + stripe * 4,
      y: 1,
      w: 2,
      h: 5,
      filled: true,
      color: rgb(stripe % 2 === 0 ? AMBER : DARK_INK),
    });
  }
  put('levers', {
    type: 'box',
    x: 34,
    y: stopY(0) - 23,
    w: 20,
    h: 7,
    visible: () => view.hold,
    children: [...stripes, {type: 'rectangle', x: 0, y: 0, w: 20, h: 7, color: rgb(AMBER)}],
  });
  put(
    'levers',
    label(
      44,
      BOTTOM + 14,
      () => (view.motorOff ? 'CUT' : `${round(view.throttle)}%`),
      SMLSIZE,
      () => (view.motorOff ? rgb(RED) : DIGITS),
      CENTER,
    ),
  );

  // The collective: its scale's ticks are in the panel picture, evenly spaced whatever the range; its figures every
  // half range, and the grip at the pitch, a thumb switch on its top.
  const range = widget.options.PitchRange || 12;
  const pitchY = (value: number) =>
    math.floor(BOTTOM - ((clamp(value, -range, range) + range) / (2 * range)) * (BOTTOM - TOP));
  for (let step = 0; step <= 4; step++) {
    const mark = -range + (step * range) / 2;
    const text = mark === 0 ? '0' : `${mark > 0 ? '+' : ''}${round(mark)}`;
    put('levers', label(90, pitchY(mark), text, TINSIZE, mark === 0 ? LABEL : MUTED, RIGHT));
  }
  const grip = rgb(0xbfc5cb);
  put('levers', {
    type: 'box',
    x: 82,
    y: pitchY(0) - 9,
    w: 53,
    h: 18,
    pos: () => $multi(82, pitchY(view.degrees) - 9),
    children: [
      {type: 'rectangle', x: 5, y: 0, w: 42, h: 18, filled: true, color: rgb(0x020303)},
      {type: 'rectangle', x: 7, y: 2, w: 38, h: 14, filled: true, color: grip},
      {type: 'circle', x: 7, y: 9, radius: 7, filled: true, color: grip},
      {type: 'circle', x: 45, y: 9, radius: 7, filled: true, color: grip},
      {type: 'hline', x: 9, y: 2, w: 35, h: 1, color: rgb(0xf1f3f5)},
      {type: 'circle', x: 38, y: 8, radius: 3, filled: true, color: rgb(0x2a2d30)},
    ],
  });
  put(
    'levers',
    label(108, BOTTOM + 14, () => `${view.degrees >= 0 ? '+' : ''}${round(view.degrees)}°`, SMLSIZE, DIGITS, CENTER),
  );

  // The Pack timer as the fuel gauge, where the Cockpit has the battery: E to F over the time it starts from, the time
  // left in its window (red under 30 s) and under it how fast it counts now, "stopped" while the motor cannot run.
  put(
    'gauge',
    ...dial({
      centerX: 226,
      centerY: 117,
      radius: 72,
      title: 'PACK',
      value: () => (view.left / view.start) * 100,
      labels: [
        [0, 'E'],
        [50, '1/2'],
        [100, 'F'],
      ],
    }),
    label(
      226,
      147,
      () => clock(view.left),
      0,
      () => (view.left < LOW_TIME ? rgb(RED) : DIGITS),
      CENTER,
    ),
    label(
      226,
      162,
      () => (view.live ? `x${string.format('%.2f', view.rate)}` : 'stopped'),
      SMLSIZE,
      () => (view.live ? DIGITS : MUTED),
      CENTER,
    ),
    // Under it, as on the Cockpit, the pack the buttons pick; a button with no pack on it says so, dimmed.
    label(
      226,
      210,
      () => {
        const pack = PACKS[view.button - 1];
        return pack ? `${pack}, ${PACK_MAH} mAh` : `Button ${view.button}: no pack`;
      },
      SMLSIZE,
      () => (PACKS[view.button - 1] ? LABEL : MUTED),
      CENTER,
    ),
  );

  // The data plate (the plate, its frame and screws, the picture's box are in the panel picture), with the cell count
  // where the M2 EVO's shows it: fixed, as no telemetry tells it, and the K110S only takes 1S packs.
  const info = model.getInfo();
  if (info.bitmap && info.bitmap !== '') {
    put('platePicture', {type: 'image', x: 324, y: 33, w: 66, h: 44, file: `/IMAGES/${info.bitmap}`});
  }
  put(
    'plateText',
    label(398, 40, 'MODEL', TINSIZE, MUTED),
    // EdgeTX's bold font: on a colour radio BOLD is a size of its own, added to another it makes it bigger.
    label(398, 56, info.name ?? '', BOLD, rgb(0xf1f3f5)),
    label(398, 72, '1S', SMLSIZE, MUTED),
  );

  // The throttle curves, in the Cockpit's pitch curve box: the three idle ups' lines dim, the one SB picks lit over
  // them, each named, a dot at the throttle stick on the one flown, and its lowest to highest throttle under them.
  const flown = () => shapes[view.idle - 1];
  put(
    'plot',
    label(326, 99, 'THR', TINSIZE, GREEN),
    label(347, 99, 'PITCH', TINSIZE, BLUE),
    label(402, 99, () => MODES[view.idle - 1].word, TINSIZE, DIGITS, RIGHT),
  );
  // No line has a `visible` function: EdgeTX 2.12.5 makes a line's object only once it has its points, and a line
  // hidden when it is built is hidden through that missing object, which crashes the radio (it froze on its splash).
  // A missing curve draws flat at its idle up's level instead, and the lit line follows SB.
  shapes.forEach(shape => {
    put('plot', {
      type: 'line',
      thickness: 1,
      color: DIM,
      pts: () => shape.points,
    });
  });
  put(
    'plot',
    {
      type: 'line',
      thickness: 2,
      rounded: true,
      color: GREEN,
      pts: () => flown().points,
    },
    // The pitch curve of the idle up flown, over the throttle's.
    {
      type: 'line',
      thickness: 2,
      rounded: true,
      color: BLUE,
      // Practice rates (SF middle or down) fly CPP in IU2 and IU3; Low RPM keeps its own curve.
      pts: () => (view.practice && view.idle !== 1 ? widget.practice : flown().pitch),
    },
  );
  MODES.forEach((mode, index) => {
    const shape = shapes[index];
    const word = label(382, shape.labelY, mode.word, TINSIZE, () => (view.idle === index + 1 ? GREEN : MUTED), CENTER);
    put('plot', {...word, pos: () => $multi(word.x as number, shape.labelY - 6)});
  });
  put(
    'plot',
    {
      type: 'circle',
      x: PLOT_X,
      y: PLOT_Y,
      radius: 3,
      filled: true,
      color: rgb(0xffffff),
      visible: () => flown().curve !== undefined,
      pos: () => {
        const curve = flown().curve;
        const across = (view.stick / 1024) * 100;
        return $multi(...plotAt(across, curve ? curveAt(curve, across) : 0));
      },
    },
    // The pitch sent (CH6) at the collective stick: on its curve, off it while the rescue holds it flat or climbs.
    {
      type: 'circle',
      x: PLOT_X,
      y: PLOT_Y,
      radius: 3,
      filled: true,
      color: BLUE,
      pos: () => $multi(...plotAt((view.stick / 1024) * 100, view.collective)),
    },
    label(
      363,
      213,
      () => {
        if (view.practice) return view.practiceRate > 0 ? `PRACTICE ${view.practiceRate}%` : 'PRACTICE';
        const shape = flown();
        if (!shape.curve) return 'no curve';
        return shape.low === shape.high ? `${shape.level}%` : `${shape.low}-${shape.high}%`;
      },
      TINSIZE,
      () => (view.practice ? BLUE : DIGITS),
      CENTER,
    ),
  );

  // The idle ups as SB sets them, one over the other where the Cockpit has its cell gauge (their boxes are in the
  // panel picture): each one's throttle at mid stick, the one picked lit green.
  MODES.forEach((mode, index) => {
    const y = TILE_Y + index * TILE_STEP;
    const picked = () => view.idle === index + 1;
    put(
      'tiles',
      {type: 'rectangle', x: TILE_X, y, w: TILE_W, h: TILE_H, filled: true, color: GREEN, visible: picked},
      {type: 'rectangle', x: TILE_X, y, w: TILE_W, h: TILE_H, color: EDGE, visible: picked},
      label(TILE_X + 5, y + 9, mode.word, SMLSIZE, () => (picked() ? rgb(DARK_INK) : MUTED)),
      label(
        TILE_X + TILE_W - 4,
        y + 10,
        () => `${shapes[index].level}%`,
        TINSIZE,
        () => (picked() ? rgb(DARK_INK) : DIM),
        RIGHT,
      ),
    );
  });

  // The cyclic: a ring where the right stick is, a dot where the aileron and elevator sent put it (after rates and
  // expo, so in practice the dot trails the ring and stops short of the edge). The rudder under it, the same way
  // across its track: a mark where the left stick is, a bar where the rudder sent puts it. The values sent under them
  // (the box, its cross and ring, and the rudder's track are in the panel picture).
  const percent = (value: number) => `${value >= 0 ? '+' : ''}${round((value / 1024) * 100)}`;
  // A stick's travel from the middle, px: the box is 42 px square, its centre at (442, 175).
  const across = (value: number) => math.floor((clamp(value, -1024, 1024) / 1024) * 18);
  put(
    'cyclic',
    {
      type: 'circle',
      x: 442,
      y: 175,
      radius: 4,
      color: MUTED,
      pos: () => $multi(442 + across(view.aileron), 175 - across(view.elevator)),
    },
    {
      type: 'circle',
      x: 442,
      y: 175,
      radius: 3,
      filled: true,
      color: GREEN,
      pos: () => $multi(442 + across(view.sentAileron), 175 - across(view.sentElevator)),
    },
    {type: 'rectangle', x: 441, y: 197, w: 3, h: 10, color: MUTED, pos: () => $multi(441 + across(view.rudder), 197)},
    {
      type: 'rectangle',
      x: 441,
      y: 200,
      w: 3,
      h: 4,
      filled: true,
      color: GREEN,
      pos: () => $multi(441 + across(view.sentRudder), 200),
    },
    // Ending at the box's right edge, so a long line grows left, away from the corner screw.
    label(
      464,
      213,
      () => `A${percent(view.sentAileron)} E${percent(view.sentElevator)} R${percent(view.sentRudder)}`,
      TINSIZE,
      DIGITS,
      RIGHT,
    ),
  );
  // Practice rates on (SF middle or down): a blue frame round the whole screen.
  list.push({
    object: {
      type: 'rectangle',
      x: 0,
      y: 0,
      w: compact ? COMPACT_W : 480,
      h: compact ? COMPACT_H : 227,
      thickness: 3,
      color: BLUE,
      visible: () => view.practice,
    },
  });
  return list;
}

function create(zone: Zone, options: Options): Widget {
  const lights: Light[] = [];
  for (let index = 0; index < 6; index++) lights.push({word: '', on: false, color: 0, ink: 0});
  const shapes: Shape[] = MODES.map(mode => ({
    points: [],
    pitch: [],
    labelY: PLOT_Y,
    level: mode.fallback,
    low: mode.fallback,
    high: mode.fallback,
  }));
  const widget: Widget = {
    zone,
    options,
    shapes,
    practice: [],
    since: getTime(),
    halfSaid: false,
    waiting: [],
    built: 0,
    view: {
      live: false,
      motorOff: true,
      hold: true,
      idle: 2,
      throttle: 0,
      stick: 0,
      degrees: 0,
      collective: 0,
      aileron: 0,
      elevator: 0,
      sentAileron: 0,
      sentElevator: 0,
      rudder: 0,
      sentRudder: 0,
      left: 240,
      start: 240,
      rate: 0,
      button: 1,
      lights,
      practice: false,
      practiceRate: 0,
      guard: 0,
      lever: -1,
      swung: -1,
    },
  };
  // EdgeTX calls update() right after, which lists the screen's objects.
  return widget;
}

/** New options (the pitch range): the screen built again for them. */
function update(widget: Widget, options: Options): void {
  widget.options = options;
  readShapes(widget);
  look(widget);
  lvgl.clear();
  widget.waiting = objects(widget);
  widget.built = 0;
}

/** The next few objects of the screen, in drawing order, until all are there. */
function buildNext(widget: Widget): void {
  const waiting = widget.waiting;
  if (widget.built >= waiting.length) return;
  const batch: LvglObject[] = [];
  const last = math.min(widget.built + BATCH, waiting.length);
  for (let index = widget.built; index < last; index++) {
    const {object, place} = waiting[index];
    batch.push(place ? moved(object, place) : object);
  }
  widget.built = last;
  // All built: the list is not needed any more.
  if (last === waiting.length) {
    widget.waiting = [];
    widget.built = 0;
  }
  lvgl.build(batch);
}

/**
 * The practice rates' share of the cyclic, %: the weight of the aileron input's practice line (practice_rates.py names
 * it Prac), else 0. Read while practice is on: the sim changes it with its own rates.
 */
function practiceRate() {
  const lines = model.getInputsCount(0);
  for (let line = 0; line < lines; line++) {
    const found = model.getInput(0, line);
    if (found !== undefined && found.name === 'Prac') return found.weight;
  }
  return 0;
}

/**
 * What runs whether the screen shows or not: once the Pack timer has counted HALF_FLOWN, "battery 50 %" and two
 * buzzes, as on the Cockpit; a reset timer (disarmed: a new pack) says it again.
 */
function follow(widget: Widget): void {
  const pack = model.getTimer(0);
  const start = (pack?.start ?? 0) > 0 ? (pack?.start as number) : 240;
  const left = pack?.value ?? start;
  if (start - left < HALF_FLOWN) {
    widget.halfSaid = false;
  } else if (!widget.halfSaid) {
    widget.halfSaid = true;
    playFile(HALF_SOUND);
    for (let index = 0; index < 2; index++) playHaptic(15, 10);
  }
}

function background(widget: Widget): void {
  follow(widget);
}

function refresh(widget: Widget): void {
  follow(widget);
  look(widget);
  buildNext(widget);
  const now = getTime();
  if (now - widget.since >= 100) {
    widget.since = now;
    // Once a second: the curves again, for a change made on the radio.
    readShapes(widget);
  }
}

const useLvgl = true;

export {refresh, background, name, create, update, options, useLvgl};
