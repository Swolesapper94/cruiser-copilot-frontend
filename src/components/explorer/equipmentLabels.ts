import type { Option } from "./fuelBook";

export const labels: Record<Option, string> = {
  opticsType: "Front lamps",
  beamCircuit: "Beam switching",
  daylight: "Daytime lights",
  levelling: "Levelling",
  foglamp: "Rear fog lamp",
  taildoor: "Rear wiper layout",
  oilDisplay: "Oil indication",
  climatePanel: "HVAC control head",
  fanType: "Blower regulation",
  rearCool: "Rear cooling",
  rearHeat: "Rear heating",
  glassHeat: "Heated glass",
  windows: "Door windows",
  doorLocks: "Central locking",
  mirrorDrive: "Mirror drive",
  aerial: "Antenna",
  frameEarth: "Frame bonding",
  gateType: "Rear closure",
  quarterType: "Cargo quarter glass",
  roofType: "Roof opening",
  seatDrive: "Front seat slide",
  thirdRow: "Third row",
  beltType: "Belt at this position",
  extension: "Wheel opening",
  moulding: "Side moulding",
  bodyLift: "Body supports",
  fasciaSide: "Dash orientation",
  cranking: "Starting circuit",
  charging: "Alternator voltage",
  celltype: "Battery construction",
  outputclass: "Alternator rating",
  brushstyle: "Alternator brush design",
  preheattype: "Preheat design",
  trim: "Suspension height",
  tyreclass: "Tyre group",
  frontbar: "Front stabilizer",
  rearbar: "Rear stabilizer",
  assist: "Steering assist",
  brakebuild: "Brake design",
  padmarket: "Front pad market",
  rearend: "Rear axle design",
  rearbrake: "Rear service brake",
  loadvalve: "Brake load valve",
  manualcode: "Manual gearbox code",
  autocode: "Automatic gearbox version",
  transfercase: "Transfer type",
  rearcarrier: "Rear differential",
  pto: "Power take-off",
  model: "Japanese model code",
  carrier: "Front differential",
  coupling: "Front hub type",
  engine: "Engine",
  chassis: "Chassis",
  tanks: "Tank layout",
  heater: "Filter heater",
  cluster: "Instrument cluster",
  transmission: "Gearbox",
  nozzle: "Nozzle history",
  market: "Pump market",
  bacs: "Boost compensation",
  hac: "Altitude compensation",
  acsd: "Cold start device",
  volts: "Stop solenoid",
};

// Observation prompts only. Assembly pages come from the existing graph.
// Never interpret an unpictured feature as absent or ask for a serial number.
export const inspectionHints: Partial<Record<Option, string>> = {
  rearbrake:
    "Photograph the rear service brake at each wheel. Ask the shop to confirm the parking brake layout separately.",
  rearend:
    "Photograph the center of each rear hub and the axle flange. Confirm the axle design from the axle identification or a shop report.",
  assist:
    "Check the steering gear identification and any visible solenoid or wiring. Confirm the assist type against the matching steering diagram.",
  gateType:
    "Photograph the entire rear closure, including the hinge positions and panel seams.",
  rearcarrier:
    "Check the rear axle code and any differential or locker records. A switch alone cannot identify the internal carrier.",
  cranking:
    "Have an auto electrician verify the starter rating and changeover circuit. Battery count alone cannot establish starter voltage.",
  roofType:
    "Photograph the roof and interior opening. Use build or conversion records to distinguish an original sliding roof from a retrofit.",
  transfercase:
    "Check the transfer case identification and shift controls against the matching manual. Confirm conversions separately.",
  loadvalve:
    "Ask a brake specialist to identify the rear brake proportioning valve and any axle linkage from a clear photo or inspection record.",
  carrier:
    "Check the front axle code and any differential or locker records. Confirm internal hardware with the shop.",
  windows:
    "Photograph window cranks or switches on each door and flag any conversions.",
  preheattype:
    "Match the preheat controller identification and wiring to the applicable market diagram. Have an auto electrician confirm changes.",
  climatePanel:
    "Photograph the full heater and air conditioning control panel, including its switches and levers.",
  thirdRow:
    "Photograph the cargo seating layout and mounting points. Verify removed seats separately in the history.",
  heater:
    "Photograph the filter head, its markings and wiring. Confirm the heater separately from the water warning switch.",
  rearCool:
    "Photograph rear air conditioning controls and vents. Have the shop confirm the rear cooling unit and line routing.",
  tanks:
    "Check tank and selector markings against fuel system records. Verify any auxiliary tank and routing with the shop.",
  brushstyle:
    "Use the alternator model and a matching parts diagram or service report to identify the brush arrangement.",
  quarterType:
    "Photograph both rear quarter windows, including frames, latches and tracks.",
  taildoor:
    "Photograph the rear wiper, its mounting panel and hinge layout together.",
  coupling:
    "Photograph both front hub faces, including any selector dials and markings.",
  glassHeat:
    "Check the glass grid, control and matching timer diagram. A switch alone cannot establish a timed circuit.",
  cluster:
    "Photograph the instrument faces, including the tachometer position. Check records for a replacement cluster.",
  doorLocks:
    "Check door lock controls and actuator evidence against the applicable wiring diagram.",
  frontbar:
    "Ask the shop to document the front stabilizer bar, links and mounts on both sides.",
  opticsType:
    "Photograph both headlamp assemblies and lens markings. Flag replacement housings.",
  rearbar:
    "Ask the shop to document the rear stabilizer bar, links and mounts on both sides.",
  seatDrive:
    "Photograph the front seat slides and controls on both sides. Check for replacement seats.",
  beamCircuit:
    "Have an auto electrician match the headlamp switching circuit and relay layout to the correct wiring diagram.",
  beltType:
    "Identify the exact seating position and photograph the belt label. Have a restraint specialist confirm the retractor type.",
  chassis:
    "Check the model prefix on the identification plate against the catalog. Keep the serial portion private.",
  fanType:
    "Match the blower control unit marking to the heater wiring diagram. The dashboard controls alone may be insufficient.",
  foglamp:
    "Check the rear lamp markings and fog switch against the market lighting diagram.",
  levelling:
    "Photograph the beam levelling control and lamp actuator markings. Check the applicable lighting diagram.",
  mirrorDrive:
    "Photograph the mirror controls and housings. Verify any replacement hardware.",
  rearHeat:
    "Check rear heater controls and unit markings. Have the shop verify heater hose routing separately from air conditioning.",
  acsd: "Photograph the injection pump identification and cold start linkage, including hose routing. Verify the pump revision with a diesel specialist.",
  aerial:
    "Photograph the antenna base and controls. Check replacement or motor records.",
  celltype:
    "Read the complete model and construction label on each battery. Keep terminals covered.",
  daylight:
    "Check the daytime running light controller and market wiring diagram with an auto electrician.",
  extension:
    "Photograph the wheel opening edges and flares at front and rear. Check any body modifications.",
  frameEarth:
    "Have the shop document both endpoints of any frame bonding strap against the grounding diagram.",
  moulding:
    "Photograph the side trim and its visible edges. Confirm attachment method from body or repair records.",
  oilDisplay:
    "Photograph the oil pressure indicator. Verify the corresponding sender or switch using the correct wiring diagram.",
  pto: "Check transfer case markings, equipment records and any power take-off controls with the shop.",
  transmission:
    "Match the transmission code on the plate with the gearbox identification and selector. Check conversion records.",
  engine:
    "Match the engine identification with the build and replacement records. Keep serial numbers private.",
};
