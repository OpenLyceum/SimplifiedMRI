# Simplified MRI — Model

The first two screens follow individual spin flips. The third follows the average magnetization
of a tissue. The [implementation notes](implementation-notes.md) explain how the clocks and
readouts work.

## Overview

**NMR** shows 20 nuclei in a 5 × 4 grid. Select a sample, tune a radio source and watch
the two energy levels and their populations. **MRI** places hydrogen nuclei in a head.
Field gradients select a region, and a detector counts emissions with or without a denser
tumour. **Relaxation** shows a radiofrequency pulse on a Bloch sphere and plots longitudinal
recovery, transverse decay and a simulated signal.

## Quantities and units

| NMR and MRI control | Range | Initial value |
|---|---|---|
| Main field $B_0$ | 0–3 T | 0.75 T |
| Horizontal and vertical field differences (MRI) | 0–0.2 T each | 0 T |
| Source frequency | 1–130 MHz | 64 MHz |
| Power | 0–100%, proportional to a rate of 0–125 photons/s | 0% |

The chamber is $W=24$ cm wide and $H=21$ cm high. Coordinates increase rightward and
upward from the lower left. Each gradient control gives the **total field change**
across the chamber in teslas. The field and local transition frequency are

$$
B(x,y)=B_0+G_x(x/W-1/2)+G_y(y/H-1/2),\qquad
f_0(x,y)=g|B(x,y)|.
$$

The model uses positive $g=|\gamma|/(2\pi)$ in MHz/T. The NMR choices are ¹H (42.577,
the default), ¹⁴N (3.077), ²³Na (11.262), ¹³C (10.708), ¹⁷O (5.772), ³³S (3.272)
and an unknown sample modelled as ⁶⁵Cu (12.103). A reversed local field reverses the
display precession while the frequency stays nonnegative.

## Resonance and counting

For detuning $\Delta f=f-f_0$, the line strength is
$L=\exp[-(\Delta f)^2/(2\sigma^2)]$ with $\sigma=0.35$ MHz.
The NMR indicator requires power above zero and $L\ge 0.5$. By default, releasing
a frequency or main-field slider less than 1.5 MHz from centre resonance snaps it
to resonance if the matching setting is in range. Preferences can disable snapping.

Each photon passing within 1.8 cm of a nucleus has one chance of interaction,
with probability $0.6L$. An aligned nucleus absorbs the photon, flips to the higher
level and starts a relaxation timer. An anti-aligned nucleus flips back and sends
a second photon along the beam by stimulated emission. This cancels any pending timer.

When a timer expires, the nucleus returns to the lower level and emits to the right
at its **current local** frequency. Only these photons reach the MRI detector, 4.8 cm
beyond the chamber. It reports arrivals in the preceding second.

The target aligned fraction is $0.5+0.4B_0/(3\,\mathrm T)$, rounded to a whole
number of nuclei after multiplying by the sample size. Changing the main field or
adding or removing the tumour rebalances the population. Thermal events flip one
random spin toward the target or, at equality, increase the aligned count by one.
They clear that spin's timer without emitting. Both waiting times use Gaussian draws
with standard deviation half the nominal time and a floor of one tenth of it.
The nominal delay is 0.83 s for relaxation and $1.67[1+5B_0/(3\,\mathrm T)]$ s
between thermal events.

## Relaxation

At 1.5 T the hydrogen frequency is approximately 63.9 MHz. Magnetization is in units
of its equilibrium magnitude. A pulse rotates the **current** vector about the
rotating-frame $x'$ axis by 10–180° (initially 90°). Tissue time pauses during the
0.6 s animation and restarts at zero when the pulse ends. Slow, normal and fast
advance by 20, 200 and 1000 ms of tissue time per second of playback.

Between pulses the rotating-frame Bloch solution is

$$
M_{xy}(t)=M_{xy}(0)e^{-t/T_2},\qquad
M_z(t)=1-[1-M_z(0)]e^{-t/T_1}.
$$

Here $M_{xy}=\sqrt{M_x^2+M_y^2}$. Inversion from equilibrium gives a zero crossing
at $T_1\ln 2$. A second pulse before recovery starts from a different vector.

| Tissue at 1.5 T | $T_1$ (ms) | $T_2$ (ms) |
|---|---:|---:|
| Fat | 340 | 60 |
| White matter (default) | 880 | 70 |
| Gray matter | 1120 | 95 |
| Muscle | 1010 | 45 |
| Blood | 1440 | 290 |
| Cerebrospinal fluid | 4000 | 2000 |
| Custom | 50–5000 | 10–3000 |

Editing either time selects Custom, adjusts the other time if needed to keep
$T_2\le T_1$, and returns the vector to equilibrium.

## Changes from PhET's Java model

| Java behaviour | Change and reason |
|---|---|
| Up/down labels and rounded material constants | Aligned and anti-aligned identify the energy ordering. Isotopes have explicit frequency factors. |
| Emission based on the lower magnet alone | The local field includes both coils and gradients, so emission tracks position. |
| Absorption alone | Stimulated emission competes with absorption and promotes saturation. |
| Hard frequency window of about ±3.4 MHz and gradients up to 0.08 T | A narrower Gaussian and larger gradients resolve different regions of the head. |
| Position-dependent collision probability and repeated overlap tests | Uniform peak probability and one trial per crossing reduce sensitivity to position and frame size. |
| 45% aligned at zero field | Equal populations at zero field. The wider radio range also makes low-frequency nuclei accessible. |
| Separate tumour grid | A 1.2 cm lattice skips occupied sites on the 2.4 cm head grid, increasing density without coincident nuclei. |
| Periodic clearing of detector counts | A sliding window avoids abrupt resets. |

## Simplifications and assumptions

- The two-level population model exaggerates the proton excess at 3 T to 80%.
  The equilibrium excess $\tanh[h f_0/(2k_B T)]$ at 310 K is about $10^{-5}$.
  Individual random waits on these screens do not implement Bloch recovery.
- Photons move at 18 cm/s. Wave bands are spaced by $360/f$ cm for $f$ in MHz,
  limited to 2.2–18 cm. Display precession has magnitude $f_0/40$ turns/s.
  The detector counts idealized rays. There is no image reconstruction or tissue
  discrimination beyond the added nuclei.
- Tissue presets are approximate. Lab-frame rotation is slowed to 0.6 turns/s of
  playback. The signal is $M_{xy}(t)\cos(\omega t)$ with 12 cycles per transverse
  chart. Twelve illustrative isochromats use midpoint quantiles of a Lorentzian with
  angular-frequency half-width $1/T_2$. Their static offsets illustrate reversible
  dephasing. The net vector and plots use intrinsic $T_2$ directly, independently
  of the arrows.

## References

- PhET, *Simplified MRI*, Java version 1.08.00, [archived source](../../Baseline/PhET/mri).
- The preset values in `src/SimplifiedMRIConstants.ts` follow the approximate literature
  values credited in `Tissue.ts` to Stanisz et al., *Magnetic Resonance in Medicine*
  **54**, 507 (2005), and Bojorquez et al., *Magnetic Resonance Imaging* **35**, 69 (2017).
