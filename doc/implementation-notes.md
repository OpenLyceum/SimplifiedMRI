# Simplified MRI — Implementation Notes

See the [model](model.md) for units, equations and departures from the Java simulation.

## Architecture

`NMRModel` and `MRIModel` extend `ResonanceModel` in `src/common/model/`.
`sampleGeometry.ts` supplies the initial nucleus specifications. MRI adds a detector
and inserts or removes tumour nuclei from the observable collection before rebalancing
the population. NMR leaves the gradient properties at zero. `ResonanceScreenView`
shares coils, chamber, source and clock controls. The wave/photon switch changes
rendering while the same photons continue to interact.

`RelaxationModel` owns a separate rotating-frame vector, lab phase and sample history.
`blochPhysics.ts` supplies pure rotations, exponential evolution and isochromat
offsets. `SimplifiedMRIConstants.ts` groups the rendering scales separately from
the physical inputs. `Tissue` and `NucleusType` key their labels against the English
locale so missing entries surface at compile time.

## Key design decisions

- **Sweep the photon path.** `stepModel` limits elapsed time to 0.1 s, emits from
  accumulated fractional photon counts and then moves the beam. `interactAlongPath`
  sorts circle intersections by entry height. Point sampling misses grazing hits.
  A stimulated twin inherits the parent's encounter set and can interact farther
  along the same segment. Append surviving twins after the traversal so they do
  not also move a second time.
- **Keep the event order.** Relaxation and thermal flips follow beam motion, then
  glyph motion, detector expiry and the count update. Only absorption starts a
  countdown. Incoming and stimulated photons share a path, while relaxation photons
  bypass the collision loop. Inject a seeded `Random` to reproduce draws, including
  the random direction of a glyph kick.
- **Separate spin and display motion.** `Nucleus.step` uses semi-implicit Euler
  substeps of at most 1/120 s for a damped swing (spring 270 s⁻², damping 10.5 s⁻¹,
  kick 9 rad/s). The spin changes immediately. Reset keeps the precession phase.
  If the field or the sample changes while the model is paused, `settle` turns the glyphs at once.
- **Follow the model clock.** The wave bands and the trail on the sphere advance with
  `timer.timeProperty`, not the play state, so Step Forward moves them too.
- **Snap only from pointer drags.** The slider's `endDrag` also fires on key release.
  `createNumberControl` ignores keyboard and interrupted drags before calling `endPointerDrag`.
- **Release peak allocations.** `RadioWavesNode` pools incoming and emitted paths
  separately. `ResonanceScreenView.reset` clears both pools. `NucleiLayer` disposes
  the glyph subtree on removal so tumour toggling releases its paths too.

## Pulse timing and plots

The step button advances 0.04 s of playback. Lab phase advances during a pulse,
but tissue time advances only between pulses. Each animation frame rotates the
saved starting vector through the elapsed fraction of the captured angle. On
completion, clear the old trace and record the new origin. The `settingFromTissue`
guard prevents preset assignments from selecting Custom through the slider listeners.

Each graph uses the smallest available window covering five time constants, capped
at 20,000 ms. The shared buffer accepts samples at least one six-hundredth of the
shorter window apart until the longer window ends. This spacing does **not** cap
the whole array at 600 entries. `RelaxationChartsNode` samples the signal and its envelope analytically
between frames to resolve its carrier at fast playback and short T2.

`RelaxationModel.isochromats` holds each illustrative spin's vector. Pulses rotate the vectors
and `precessIsochromat` turns them between pulses. The sphere clears its trail at equilibrium and
when the frame changes.

`BlochSphereNode` combines the isochromat toggle with the current display state.
Assign visibility to the local layer. Binding its visibility directly to the toggle
would let temporary hiding write back into the user's setting.

## Accessibility

`createLogTimeControl` synchronizes a base-ten logarithmic slider with milliseconds
in both the visible readout and accessible value. NMR announces entering or leaving
resonance using the same power and strength test as the energy diagram. MRI announces
tumour changes and Relaxation announces a pulse. `?snapToResonance=false` disables
slider snapping on NMR and MRI at launch.

## Testing

`tests/resonance.test.ts` exercises the seeded populations, geometry, field reversal,
grazing encounters, local emission frequency, gradient selection, saturation,
detector rate against power, tumour contrast, snapping, tumour changes and glyph motion.
`tests/resonanceView.test.ts` drives the sliders and Step Forward through the views. `tests/relaxation.test.ts`
checks pulse rotations, composition of exact steps, inversion recovery, isochromat
spread, the spin echo, the trail, window selection, repeated custom edits, coupled time limits and carrier
resolution between fast frames.
