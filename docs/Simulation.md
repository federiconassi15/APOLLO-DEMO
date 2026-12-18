# Flight model and interpretation

## Three kinds of time

The chapter clock follows rounded historical checkpoints, starting on 16 July 1969 at 13:32 UTC. The main mission takes approximately 195 h 18 min. The educational sequences for launch, parking orbit, injection, transposition, coasts, orbital insertion, undocking, shutdown and recovery interpolate selected states between milestones. Their displayed velocities, burns and configurations illustrate each event. No integrated translunar trajectory or mission-wide mass ledger connects them.

The physics exercises advance with fixed 1/120 s steps. Their local clocks begin close to the selected operation, with time acceleration chosen by the user. On a stalled frame the application limits wall time admitted to the integrator. Low frame rates can therefore slow a run. Completing a chapter offers the next one. Skipping deliberately restores the nominal starting state of the destination. The movie has a third, independent editorial clock.

## Eagle

The local axes are east, up and south in metres. The descent solver integrates velocity and then position. Gravity varies with height as μ/(R+h)² with μ = 4.90487 × 10¹² m³/s² and R = 1,737,400 m. Vertical thrust is F cos(pitch) cos(roll). Tilting the vehicle redirects thrust, and the horizontal components rotate with manual heading. The simplified DPS can command 0–45,040 N continuously. The historical throttle restrictions, dead bands and transient response are omitted.

Descent mass equals a 6,720 kg reference mass plus remaining main propellant and RCS propellant. Flow is F/(311 × 9.80665) in kg/s. This mass represents the terminal stack with ascent supplies included. The RCS trainer integrates commanded angular accelerations, rates and attitude. It budgets fuel by control duty and applies bounded translation accelerations. It does not integrate a varying inertia tensor, individual plume torques, slosh, structural flex or sensor noise. Only commanded torques and stabilising feedback change the rates.

Four pads at radius 4.25 m sample the local heightfield. A contact indication precedes touchdown by approximately 1.67 m. Pad contact classifies tilt, differential ground height, vertical speed and drift. Safe training limits are 11° inclination, 1.6 m pad-height spread, 2.6 m/s vertical speed and 1.3 m/s horizontal speed. Landing accuracy is horizontal distance from the reference site. The pedagogic score subtracts penalties for descent speed, drift and distance. It is not a NASA evaluation standard. This model stops on contact and omits leg crushing, post-contact rocking and soil mechanics.

- **Assisted** starts at 92 m. A velocity loop commands descent rate, a second loop reduces drift, and the pilot can override either. Direction input releases automatic target hold. A hands-off landing is possible.
- **Simulation** starts at 150 m with nonzero forward drift. Fixed throttle and angular rates persist. Use short inputs, damp rates, then cancel residual velocity. Sandbox starts in a nominal 250 m hover.
- **Historical** starts at GET 102:42:15. The target curve is constrained by rounded altitude and speed calls in the [Apollo Lunar Surface Journal](https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.landing.html). A feedback controller follows interpolated references. Downrange start position is integrated from the assumed horizontal profile. The curved approach, lateral offset, lift-off mass, remaining fuel and individual control inputs are reconstructions. The flight is not a sample-accurate telemetry replay.

| GET | Historical training event |
| --- | --- |
| 102:42:18 | 1201 executive overflow |
| 102:42:43 and 102:42:58 | 1202 executive overflow |
| 102:43:22 | P66 display and rate-of-descent phase |
| 102:44:11–21 and 102:44:59–45:03 | Intermittent landing radar invalidity |
| 102:44:28 | Low-level event |
| 102:45:40 | Historical landing target |

The alarms use the [mission report, table 5-I](https://sma.nasa.gov/SignificantIncidents/assets/apollo-11-mission-report.pdf#page=62). An input or Manual command lets the pilot depart from the historical profile. The early braking burn is described in the chapter chronology. Only the terminal segment is flown. The computer uses the underlying integrated state when the radar display drops out.

## Further exercises

Ascent integrates planar radial and horizontal velocities including lunar gravity, curvature and radial coupling. It uses a 15.6 kN engine, fixed effective specific impulse and 2,353 kg initial propellant. The educational insertion criterion is 1,660 m/s horizontally above 9 km with radial speed below 160 m/s. The autopilot targets an approximate 18 km low point. An abort is simulated only through separation and initial clearance.

Docking integrates the local circular-orbit relative equations in cross-track X, radial Y and along-track Z. With mean motion n, the unforced accelerations are −n²X, 3n²Y + 2n Z′ and −2n Y′. Scaled RCS thrust, a simplified yaw axis and capture tolerances complete the final approach. The multihour phasing before docking is omitted.

Entry integrates a two-dimensional lifting point mass in Earth's gravity. Air density uses a 7.16 km exponential scale height. Dynamic pressure, reference area and a lift-to-drag ratio of 0.295 set the acceleration. Bank projects the lift into the vertical plane. Drogue and main drag build over several seconds. Heating glow is a visual proxy. Ablation, high-temperature gas chemistry, reefing dynamics, winds and waves are not resolved. The manual envelope and atmospheric model give a different elapsed duration from the real entry.

## Graphics and scales

The orbit chart uses metre-independent kilometre scales with 384,400 km mean lunar distance, an approximate circular lunar orbit and an eccentric-anomaly transfer interpolation anchored to chapter times. The solar view compares mean orbital distances in AU. Phases are illustrative. Markers are enlarged and the map projects the orbital plane obliquely. The globe backdrops use camera-dependent angular sizes for composition.

The interactive rasterizer performs indexed triangle projection, depth testing, UV sampling, normal-dependent highlights and a directional Sun. Local shadows project onto a horizontal surface. The terrain itself uses measured relief and procedural sub-grid texture. Earth has a day/night terminator, limb colour, synthetic cloud cover and a glare term. These effects approximate light transport. The editable Blender scene uses path tracing. Short regolith arcs are ballistic visual effects. No exterior vacuum camera receives direct engine noise. The film adds nondiegetic music and radio.

## Playground

The integrator advances at 120 Hz independently of drawing. The lunar walk, dust grains and thrown samples use a constant downward acceleration of 1.624 m/s². NASA’s [Moon fact sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html) gives 1.62 m/s² to two decimal places. For a takeoff speed of 1.65 m/s, a standing jump on level ground rises 0.838 m and lasts 2.032 s. The chosen launch impulse and stride are gameplay assumptions. The local ground determines the point of contact. The suit can turn while airborne but has no steering force there.

The landing-site mesh uses the [local elevation survey](Terrain.md). Small impact bowls, ejecta, metre-scale undulations, distant ridges and subpixel slopes are illustrative. The walking area extends about 930 m from Eagle. Heading, Sun angle and the displayed equipment can differ between a practice session and the mission. The rover approximates rolling resistance, slope, steering traction and airborne motion with a single centre of mass. It has simplified chassis and wheel contact. Landing gear, the spacecraft and map edges have simplified collision bounds. Decorative rocks do not block travel.

The orbital exercise models a nearby astronaut and Columbia in the same 110 km circular orbit. The axes are along-track x, radial-out y and cross-track z. For mean motion n = √(μ/r³), the relative acceleration before thrust is (−2n vᵧ, 2n vₓ + 3n² y, −n² z). Thrust is camera-relative. The brake commands opposing thrust. A retractable line limits range to 21 m from the anchor until released. The linearised equations are intended for short-range flight. The pack, simplified tension constraint and rover are free-play equipment.

The globe uses a relief-adjusted ray intersection and a local normal map. The EVA camera projects a separate view from orbital altitude. The WebGL 2 surface renderer and software path use the same height, poses and geometry. Resolution, filtering, contact shadows and frame rate depend on the device.
