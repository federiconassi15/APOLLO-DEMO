# Flight manual

Open the mission index to change stations. The simulation pauses under menus and while the film plays. Mission Control follows the active spacecraft. The map scrubber previews elapsed time. **Open chapter** starts at that checkpoint. The long coasts and staging sequences are compressed. Use the speed button to cycle through 1×, 2×, 5×, 10×, 25× and 50×. Return to 1× before a difficult manoeuvre.

## Inputs

| Operation | Keyboard | Touch or mouse | Standard gamepad |
| --- | --- | --- | --- |
| Begin or pause | Space | Start, Pause or Resume | A or Start |
| Translate | Arrow keys | Direction pad | Left stick |
| Thrust or docking vertical | W / S | Hold + or − | Triggers |
| Roll and pitch | A / D and I / K | Select Attitude. Hold R or P | Right stick |
| Yaw | Q / E | Y controls | Bumpers |
| Damp rates | B | Hold B | B |
| Abort | X | Abort or X | Back |
| Enter the cabin | C | Cockpit | Y |
| EVA jump | Space | Jump | A |
| Photo mode | P | Camera, then Save photograph | Use the screen |
| Help and navigation | H or Esc | Controls or Index | Use the screen |

Drag to look around. Outside, pinch or use the wheel to change magnification. On the Moon, drag to turn and look up or down. On touchscreen devices, release every hold to return the controller to neutral. Neutral hand input does not cancel momentum in manual flight. The gamepad uses the standard browser mapping. Real hardware was unavailable for validation.

## Flight deck exercises

The panel, systems and keypad views are projected instrument artwork with local touch regions and live readouts. The 3D station instead renders the machined parts and identifies the actual visible triangles of each actuator. Both modes use the same spacecraft state. **Window** gives an unobstructed view with flight controls. The 3D engineering panel uses fixed modelling glyphs. Read dynamic data from the dedicated flight instruments or the DSKY view.

1. In Eagle, press the RCS switch in 3D. Check that the corresponding breaker is out in Systems. Close it before flying. RCS, engine arm, radio, instrument power, lights and radar affect the simulation or related displays. Breakers and switches for a given subsystem share one electrical state.
2. Choose Guided on the DSKY to reveal the practice card or Advanced to hide the hints. On a keyboard use V, N, numbers, Enter, R and Backspace. The onscreen keyboard also supports signs and KEY REL.
3. Inject a training alarm. Read the stored code, then use RSET. In Historical mode, program and radar events arrive on the mission clock.
4. Use the programme exercise to enter P00. Run the five-second lamp test. Use KEY REL to return to the flight-controlled display.

| Command | Trainer response |
| --- | --- |
| V16 N36 ENTR | Monitor hours, minutes and hundredths of seconds within the minute |
| V06 N36 ENTR | Freeze a time reading |
| V16 N20 ENTR | Monitor angles in hundredths of a degree using a simplified gimbal mapping |
| V16 N60 ENTR | LM horizontal speed and altitude rate in tenths of ft/s, then height in ft |
| V05 N09 ENTR | Display the training alarm registers |
| V25 N36 ENTR | Load three signed time values into a local display offset |
| V37 ENTR, program, ENTR | Select a rehearsal display |
| V35 ENTR | Light test in P00 |
| RSET, CLR, KEY REL | Acknowledge, clear input, or release display ownership |

The rehearsal selection supports 00, 63, 64, 66 and 68 on Eagle, and 00, 11, 30, 40 and 71 on Columbia. It changes instrument context without commanding an actual mission burn. This implementation simulates selected documented DSKY interactions. It does not execute rope-memory code, solve the full guidance equations, duplicate the spacecraft wiring or simulate processor interrupts. The fault injector and hint card are modern teaching aids. The crew stations cover forward panels and controls. The areas behind the seats, full cabin shell and optical instruments are outside this model.

## Other manoeuvres

**Docking** begins 24 m from the target. Use left/right to remove X error, thrust +/− to remove Y error, forward/back to set closing speed and yaw to face the port. Brake damps rotation and translation. Approach under 0.35 m/s within 0.38 m lateral separation, under 0.12 m/s drift and about 6.3° axis error. Auto dock runs the same equations with feedback. Back away with Abort.

**Ascent** uses a fixed-thrust engine. Let auto pitch guide the stage on the first attempt. On a manual attempt, pitch downrange gradually, damp rotation and observe radial velocity as horizontal speed builds. Leaving the simulated envelope ends the exercise.

**Re-entry** uses bank angle to control the vertical lift component. Watch peak g and altitude. Release drogues below 7.8 km and 195 m/s, then deploy mains below 3.2 km and 120 m/s. Auto chute uses a narrower envelope. An early release, skipped entry, excessive deceleration or high-speed impact ends the attempt. These numbers are simulation limits only.

## Playground controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Walk, drive or use jets | W A S D | Left stick |
| Turn and pitch the camera | Arrow keys or drag | Drag the scene |
| Jump or bound | Space or hold Shift while moving | Jump or hold Bound while moving |
| Equipment and sample | G | Gear |
| Throw a rock in practice | T | Throw rock |
| Switch view | C | Helmet icon |
| Rover brake | Space or B | Hold Brake |
| Up and down in orbit | Space and Shift | Hold Up or Down |
| Cancel relative motion | Hold B | Hold Brake |
| Save a clean photograph | F | Camera icon |
| Pause and controls | Esc or P | Pause |
| Reset the current activity | R | Circular arrow or reset in Pause |

On the globe, drag to spin, scroll or pinch to zoom, and move the Sun angle slider to bring out crater rims. At the landing site the amber reticle marks Eagle. In the mission EVA, select **Return to Eagle** to resume the flight at ascent.
