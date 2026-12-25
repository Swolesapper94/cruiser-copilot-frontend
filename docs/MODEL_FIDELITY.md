# Land Cruiser 80 model fidelity and reference capture

## How much detail is achievable?

Zoom, anti-aliasing and a larger export improve the picture immediately.
Reading a bolt pattern, seeing inside a housing or measuring a shaft requires
geometry that contains those features. The current viewer uses original,
unitless geometry. The manuals establish relationships and selected reference
points. Never take measurements from the model.

| View | Working reference | What a higher-fidelity version needs |
| --- | --- | --- |
| Complete truck | Assembly positions and a representative 80 Series exterior | Confirmed variant, stock or modified stance, square side, front, back and corner photographs, wheelbase and track measurements |
| Chassis and driveline | RM184E frame datums, transmission and transfer-case families | Transmission and axle codes, steering side, transfer type, suspension changes and measured mount locations |
| Engine bay | RM172E engine, fuel, cooling, charging and starting sections | Top and both side views with visible hose paths, wiring, accessory brackets and engine mounts |
| Pump | VE component groups and outlet locations | Fitted pump tag, matched Toyota and pump-maker part listings, calibration sheet and measured interfaces |
| Injectors | RM172E FU-18 two-stage stack and FU-19 through FU-26 inspection references | Holder and nozzle identifiers, a known-scale view of an already removed sample, section drawing or licensed CAD for internal shapes |
| Wheel and brake | Representative wheel end and one front disc brake | Wheel offset, tyre markings, rotor and caliper identification, wheel-end configuration |

### Useful first photos

1. Photograph the vehicle identification plate and pump tag square-on in diffuse light. Keep these files private. The model, engine, transmission and axle codes matter most. Cover the frame serial if you prefer.
2. Stand back for straight front, rear and side views. Keep the whole vehicle in frame. Use the normal lens and avoid wide-angle distortion. Add four corner views if convenient.
3. With the engine off and cool, take an overhead engine-bay view and one from each side. Include the routing from the filter to the pump and the pump to the nozzles. Keep mounts and neighbouring components visible for orientation.
4. For an already removed part, use a neutral textured background, a ruler in the same plane as the part, and a few square views of the mounting faces. Record bolt spacing centre-to-centre and one independent check dimension. Do not dismantle a fuel system to photograph its internals.

For surface reconstruction, a separate overlapping orbit of photographs at
several heights is useful. Aim for roughly 70–80% overlap with consistent
focus and exposure. Bare metal, glass, black hoses and deep cavities often
need manual modelling. A photograph cannot recover concealed surfaces or
manufacturing tolerances. An already licensed STEP drawing or measured scan
can be more useful than hundreds of pictures of a shiny assembly.

### Next implementation steps for measured assets

- Keep the current graph IDs. Attach each measured representation to an
  assembly and component ID, its source revision, fitment and rights record.
- Retain accurate source geometry separately. Generate a lightweight whole
  truck representation, a more detailed subsystem and individual close-up
  meshes in glTF/GLB. Load close-up assets on demand.
- Register all levels to the same mounting datums, local axes and scale.
  Compare at least one withheld measurement, verify the assembled interfaces,
  and test the separation path, camera fit and click target on a phone.
- Mark each asset as schematic, photo-matched, measured or verified drawing.
  Track part number and production interval separately from visual confidence.
  A replacement unit can differ from the original equipment catalogue.
- For precise mechanical work, use the applicable drawing and specialist
  test plan. Even an excellent exterior scan cannot establish internal
  clearances, preload or operating pressure.
