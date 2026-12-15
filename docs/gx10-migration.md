# Moving to the RadioMaster GX10

The plan for replacing the TX16S with a RadioMaster GX10, written on 16 November 2026 before buying it, brought up to
date on 2 December 2026 (the standard GX10, not the MAX; the switch uses added since 16 Nov; an offer of 230 for the
TX16S) and bought on 7 December 2026.

## The radio: the standard GX10

The standard GX10 ($129.99 at RadioMaster, €141.59 at Rotorama, shipping from 9 Dec 2026), not the MAX ($40 more, AG01
Mini gimbals). It comes with RadioMaster's build of EdgeTX 2.12.4 (15 Dec 2026), which EdgeTX's own 2.12 releases do
not have (2.12.6 included); EdgeTX's own GX10 firmware starts at 3.0 (v3.0.0-rc1, 29 Nov 2026). 3.0 reads the TX16S's 2.12 model files as they are (it only added keys), and its Lua API is the same for the widgets. Its sticks are X4-V2 Hall gimbals, smaller than the TX16S's AG01: calibrate them on arrival, and expect
the rates and expo to feel different at first (check them on the sim before a flight). It takes 2 × 18650 cells (not
included), charged over USB-C. The screen is a 2.8" colour touchscreen, 320 × 240. Its STM32 H7 makes menus and Lua
widgets quicker than the TX16S's F4; the link speed stays the same, set by FrSky X2 and S-FHSS.

## The link: keep FrSky, add a Nano 4-in-1

The M2 EVO flies on a FrSky R-XSR receiver (ACCST D16 v2.1, LBT EU) wired to the flight controller over SBUS, with
OriginHobbies' Juice Gauge on the power lead: a FrSky FAS40 ADV inside, sending VFAS and Curr over SmartPort (ID 0x22).
The TX16S drives it through its internal 4-in-1 module, Multi protocol FrSky X2, LBT (EU).

The GX10's internal module is ExpressLRS only, and no ELRS receiver reads the Juice Gauge (SmartPort and FBUS only,
and discontinued). So a 4-in-1 module goes in the GX10's back bay, which takes Nano modules: the R-XSR and the Juice
Gauge stay as they are, the sensors keep their names, and the K110S (Futaba S-FHSS, built-in receiver) binds too.

| Module                     | Price seen (Nov 2026)                       | Fit                                                                   |
| -------------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| iRangeX IRX4 Lite          | £47.80 at Flying Tech, about $32 Banggood   | Made for FrSky's Lite bay, the same small bay: not yet seen in a GX10 |
| RadioMaster RM 4IN1 (Nano) | $59.99 at RadioMaster, €72 to €80 in the EU | Made for RadioMaster's Nano bay                                       |

Both only need their CC2500 chip here (FrSky X2 and S-FHSS). Used ones sell for €20 to €35. An RM 4IN1 must be the FCC
version: the EU LBT one keeps only FrSky X LBT, HoTT and DSMX, so it would lose the K110S's S-FHSS.

The module chosen (7 Dec 2026): the **IRX4 Lite**. The RM 4IN1 is out of stock everywhere in Europe (Flying Tech lists it
as discontinued), Banggood has no IRX4 Lite left, and no French shop has either (studioSPORT dropped the RM 4IN1;
Drone-FPV-Racer, Flash RC and Miniplanes have none). Every IRX4 Lite on eBay.fr and eBay.de (the same sellers), checked
on 7 Dec 2026, delivered to 72000:

| Seller                                 | From      | Total, delivered                | Arrives (eBay)   | Returns              |
| -------------------------------------- | --------- | ------------------------------- | ---------------- | -------------------- |
| [STASRC][stasrc] (shop, 1.3K, 99.5%)   | Shenzhen  | €58, duties and VAT paid        | 18 to 30 Dec     | 30 days, buyer pays  |
| [5starhobby][5star] (shop, 33K, 99.5%) | Shenzhen  | €63, duties and VAT paid        | 18 to 30 Dec     | 14 days, buyer pays  |
| [5starhobby][5star2] (other listing)   | Shenzhen  | €61, duties and VAT paid        | 18 Dec to 6 Jan  | 14 days, buyer pays  |
| [midlandhelicopters][midland] (29K)    | UK        | €62, plus VAT on arrival maybe  | 15 to 22 Dec     | 30 days, buyer pays  |
| [Pincei_us][pincei] (shop, 5.2K)       | Shenzhen  | €65 to €81, duties and VAT paid | 21 Dec to 1 Jan  | 30 days, seller pays |
| [2eran-shop][2eran] (private, 3)       | Rome      | €69, inside the EU              | 10 to 18 Dec     | 30 days, buyer pays  |
| [fatsharkfactory][fatshark] (private)  | Hong Kong | €51, free postage               | 28 Dec to 28 Jan | private seller       |

STASRC is the pick: the cheapest shop with taxes paid, tracked, 30 days to send it back (the fit in the GX10 is still
unproven), before the end of December. 5starhobby is the same for €5 more from a much bigger shop. midlandhelicopters
comes soonest from a shop, but eBay does not collect the VAT on it: the carrier may ask for about €12 VAT plus a fee.
2eran-shop is the quickest, but its listing details are copied from clothing and it has 3 reviews. AliExpress (Dec 2026) has a few IRX4 Lites at €56 to €59 from stores with almost no sales, and an "ARM" one at €51: none better. Avoid
any listing sold as "ARM": Banggood says its next batch is "ARM" instead of the STM32 the Multi firmware is built for.

Second-hand ones on Leboncoin and Vinted (Dec 2026) were JR-size modules (an IRX4+ and a FrSky ARM, for the Taranis bay,
too big for the GX10), most already being sold: check the photo for "IRX4 Lite" before buying one used.

[stasrc]: https://www.ebay.fr/itm/127132739053
[5star]: https://www.ebay.fr/itm/167729661629
[5star2]: https://www.ebay.fr/itm/396851799961
[midland]: https://www.ebay.fr/itm/377110569835
[pincei]: https://www.ebay.fr/itm/358098217758
[2eran]: https://www.ebay.fr/itm/128158442309
[fatshark]: https://www.ebay.fr/itm/287307161588

Will the IRX4 Lite work in the GX10 (checked 16 Nov 2026)? Very likely; only the physical fit is unproven:

- EdgeTX builds the GX10 with Multi module support on and an external module with its send, receive and telemetry
  lines (`targets/gx10`), and marks its bay "small" (`MODULE_SIZE_SML`), as on the FrSky X9 Lite and X-Lite (the radios
  the IRX4 Lite was made for) and the RadioMaster Pocket, Zorro and MT12 (Nano bay).
- Shops sell Nano and Lite modules as one size (BetaFPV's adapter: "Nano module bay (Lite module bay)"), and Flying
  Tech's questions and answers say that the IRX4 Lite works in the Pocket and other RadioMaster Nano bays with EdgeTX.
- The Multi project lists the IRX4 Lite as a genuine module. It warns against the Vantac MPM Lite and URUAV TMX5 Lite
  (the wrong processor): avoid those, however cheap.
- No one has reported one in a GX10 yet (it is only just out, still on pre-order at RadioMaster), and the GX10's bay
  cover is bolted: buy it where it can go back, and try it with the cover on.

Going ELRS instead would lose the current, and with it the mAh count, the fuel gauge, the amps and power readouts and
the low battery alarm (it counts only under load): an ER6 or Matek R24-P6 on the SBUS port gives the pack voltage only.

## What changes for the models and widgets

Both radios run EdgeTX 2.12 with the same Lua API, and the GX10 has a vibration motor. Its controls (EdgeTX's
`gx10.json`): SA, SD (momentary, on top), SG, SH (momentary, at the back), SB, SC, SE, SF (3 positions), SW1 to SW6
(the RGB buttons), sliders S1 and S2, no 6-position switch; a 320 × 240 screen.

| What                              | Effort | Change                                                                                |
| --------------------------------- | ------ | ------------------------------------------------------------------------------------- |
| Mixes, timers, sounds             | None   | The mixes only read logical switches                                                  |
| SC gyro, SE idle up, SH rescue    | None   | Same names (SH is a back momentary, as now; the K110S's rescue call plays on SH too)  |
| Hold on SB                        | Done   | `gx10_switches.py` (8 Dec): a left toggle, as SF was on the TX16S; its middle holds   |
| Arming on SF                      | Done   | SA is a momentary on the GX10: arm on SF (`gx10_switches.py`, the widgets, Flightdown) |
| The K110S's log (L8)              | None   | Since 2 Dec it runs while not disarmed (L5, read from SA): it follows the arming move |
| Sim switches (CH10, CH11)         | Done   | Arming (SF) on CH10, hold (SB) on CH11; Flightdown's sim takes either era's mixes      |
| K110S Low RPM                     | None   | On SE's IU1 since `k110s_iu1_low.py`: SB was free for hold                            |
| Calibration marks on SB           | Done   | Flightdown reads them from SD (momentary, on top) on the GX10's logs                  |
| Practice rates                    | Done   | On SC with the self-level since 7 Dec (`practice_on_sc.py`): up full, middle, down    |
| Switch reads in Flightdown        | Done   | Practice on SC, marks on SD, the sim's feed, the Radio tab: names by radio (10 Dec)    |
| The link                          | Done   | `gx10_model.py`: internal module off, the 4-in-1 on the external module               |
| Pack buttons (`6pos`, P2 in logs) | Done   | SW1 to SW6 one group (`gx10_model.py`), read by the widgets and Flightdown            |
| Cockpit and K110Cockpit widgets   | Done   | A compact panel on a 320-wide zone (`COMPACT`); the pack from SW1 to SW6, else `6pos` |
| Other widgets, top bar            | Check  | They size to their zone, but the top bar is narrower: Timers and FMStatus may not fit |
| Deploy                            | Done   | `deploy.sh /Volumes/<drive>`: a first install on a new GX10; never copies `radio.yml` |
| Flightdown's Radio tab            | Done   | TX16S or GX10 picked there, the sim's screen too (`radios.ts`)                        |

## Checklist

Before buying:

- [x] Find out what is in the M2 EVO: an R-XSR and a Juice Gauge.
- [x] Check the IRX4 Lite works in the GX10: very likely, only its fit is unproven (see above).
- [x] Check a Nano 4-in-1 is in stock: the RM 4IN1 is not, the IRX4 Lite is (STASRC on eBay.fr, see above).
- [x] Buy the IRX4 Lite: on eBay.fr on 8 Dec 2026 (€62.76 delivered), sent from Shenzhen on 9 Dec, expected 21 to 30 Dec.
      The Banggood order of 4 Dec (117021781, €40.70, no stock, an "ARM" batch next) is cancelled.
- [x] Buy the standard GX10 (X4-V2 Hall gimbals; not the MAX), on 7 Dec 2026; two 18650 cells and the 4-in-1 still to get.

In this repo and Flightdown, before it arrives:

- [x] The Cockpit and K110Cockpit drawn again for the GX10: a compact panel when the zone is 320 wide (7 Dec).
- [x] Practice rates on SC with the self-level (`practice_on_sc.py`, 7 Dec): no SW button needed for them.
- [x] Flightdown reads the practice rates from SC (middle or down) on the GX10's logs (`onPractice` in
      `src/model/flying.ts`), the Radio tab's roles and the sim's feed and legend too (10 Dec). `practice_on_sc.py` goes
      on the radio with the first deploy (the TX16S flew its last on 8 Dec 2026 without it).
- [x] Throttle hold on SB (left), arming on SF, in the models, widgets and Flightdown (`gx10_switches.py`, 8 Dec).
- [x] The Pack, Cockpit and K110Cockpit widgets read the pack from SW1 to SW6 (the one on), else from the TX16S's
      `6pos` (10 Dec): each radio reads the other's names as 0.
- [ ] The other widgets checked at the GX10's zone sizes and in its five-slot top bar, in Flightdown's Radio tab.
- [x] `gx10_model.py` (10 Dec, run on `sd-card/`): the GX10's own ELRS module off and the 4-in-1 in the back bay (slot 1)
      with the TX16S's settings (FrSky X2 LBT for the M2 EVO, S-FHSS with Freq tune 34 for the K110S); SW1 to SW6 one
      group, one always on, each kept from one start to the next, unnamed (so the logs call them SW1 to SW6); S1 renamed
      SL1, as the GX10's model files name it; the top bar's sixth widget (Date Time) dropped, five fit. The Low RPM and
      the practice rates need no SW buttons (SE and SC).
- [x] `deploy.sh /Volumes/<the GX10's drive>`: on a radio with no M2 EVO it first copies the two models, their
      pictures, the sounds they play and mAhRe's sounds (never `radio.yml`); the TX16S-only scripts are skipped once the
      models are on the GX10's switches. Tried on a pretend new drive (10 Dec).
- [x] Flightdown: the pack from SW1 to SW6 in the GX10's logs, S1 from SL1, calibration marks on SD, the sim's radio
      feed (SC's three positions, SW1 to SW6) and the Radio tab (SW1 to SW6 follow its 6-position control; a GX10 model
      file's SL1 read as S1). (The GX10's screen is in the Radio tab and the sim since 7 Dec.)
- [x] How EdgeTX 3.0 logs SW1 to SW6: one column each, named SW1 to SW6 (unnamed switches), -1 off and 1 on, read from
      its source (`logs.cpp`). Check it on the first real log.

When the radio arrives:

- [x] Switches swapped with the radio in hand (15 Dec, `gx10_swap.py`, widgets and Flightdown too): hold SB to SE, idle
      ups SE to SB, arming SF to SC, low rates and self-level SC to SF. The table and the steps above give the first
      layout.
- [x] The date and time back in the top bar (15 Dec, `gx10_clock.py`), the M2 EVO's link quality out: five fit.
- [x] A buzz on arming, SA saying the volts (M2 EVO) or the time left (K110S), the stick lights (15 Dec,
      `gx10_calls.py`).
- [x] Its EdgeTX: RadioMaster's 2.12.4 (15 Dec), which names the knobs P1 and P2 (SL1 and SL2 on 3.0). No SD card: it
      has 512 MB built in, which mounted as `NO NAME`, renamed `GX10`; its files as received are in `backups/2026-12-15-gx10-as-received`.
- [ ] Fit the 4-in-1 and update its Multi firmware.
- [x] Deploy (15 Dec, each file read back after a remount), with the volume on the S2 knob and the Cockpit theme.
- [x] The cockpits under EdgeTX's limit of 20,000 Lua steps a call: moving every part to the compact panel in create()
      stopped them ("error in create() CPU limit"), so a refresh now builds 8 objects at a time (15 Dec).
- [ ] On the radio, check SW1 to SW6 pick the pack (one always on) and the
      4-in-1 is the module in use (Model settings, External RF).
- [ ] Bind the M2 EVO: the R-XSR's button held while the pack goes in, then bind from the radio; its blue LED steady
      (SBUS mode).
- [ ] Bind the K110S on Futaba S-FHSS: radio on, pack in, then the button on the heli's board (its light goes off; the
      radio's Bind does nothing on S-FHSS). If it won't bind, sweep Freq tune in steps of 5 while it listens, then set
      the middle of the range it flies in (the TX16S's module bound at 15, flew from -24 to 92, set at 34).
- [ ] Discover the sensors, then `sensor_ids.py` so VFAS, Curr and mAh are back in their slots.
- [ ] On the bench, blades off: arming, hold, idle ups, gyro, rescue (and its call), failsafe (no pulses), the low
      battery buzz, the "battery 50 %" call, the logs (one file per pack while armed).
- [ ] Sticks calibrated, then the rates tried on the sim (smaller gimbals than the TX16S's).
- [ ] A hover, then the first logs into Flightdown.

Selling the TX16S (offer of 230 on 2 Dec 2026, sold for €240 on 8 Dec). It flew its last on 8 Dec 2026 (M2 EVO and K110S):

- [x] Its whole card into `backups/2026-12-08-before-sale` (8 Dec, 1828 files, checked against the card).
- [x] Reset: the card wiped and the stock EdgeTX pack put on (c480x272 2.12.3 and the English voices, checked file by
      file). On the radio: start it, let it make fresh settings, calibrate the sticks.
- [x] In Flightdown, the GX10 added (€167.50) and the TX16S marked sold for €240 (8 Dec).

## Sources

- [M2 Juice Gauge user guide](https://originhobbies.com/m2-juice-gauge-telemetry-user-guide/) and
  [product page](https://originhobbies.com/shop/radio-control/radio-receivers/frsky-protocol/m2-juice-gauge-telemetry-set-battery-voltage-and-current-sensor/)
  (OriginHobbies)
- [ELRS on the M1 and M2](https://originhobbies.com/expresslrs-sbus-with-omphobby-m1-m2-helicopter/) (OriginHobbies):
  the original M2 EVO takes ELRS over SBUS only
- GX10 reviews: [Oscar Liang](https://oscarliang.com/radiomaster-gx10/),
  [RC-SOAR](https://rc-soar.blogspot.com/2026/11/radiomaster-gx10-review.html) (the Nano bay, SA and SD momentary)
- [EdgeTX's GX10 hardware definition](https://github.com/EdgeTX/edgetx/blob/main/radio/src/boards/hw_defs/gx10.json)
- [MULTI-Module hardware](https://www.multi-module.org/basics/module-hardware) (genuine modules and the clones to avoid),
  [BetaFPV Nano/Lite adapter](https://betafpv.com/products/micro-nano-module-adapter)
- [iRangeX IRX4 Lite at Flying Tech](https://www.flyingtech.co.uk/product/irangex-irx4-lite-2-4ghz-4-in-1-stm32-multiprotocol-tx-module/),
  [RadioMaster RM 4IN1](https://radiomasterrc.com/products/rm-4in1-module)
