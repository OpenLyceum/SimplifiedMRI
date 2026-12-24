/**
 * Tests of the NMR and MRI controls and drawing through the views: slider snapping by keyboard
 * and pointer, and the wave on Step Forward.
 */

import { BooleanProperty } from "scenerystack/axon";
import { Bounds2, Random, type Range } from "scenerystack/dot";
import { ModelViewTransform2 } from "scenerystack/phetcommon";
import type { Node, SceneryEvent } from "scenerystack/scenery";
import { NumberControl } from "scenerystack/scenery-phet";
import type { HSlider } from "scenerystack/sun";
import { describe, expect, it } from "vitest";
import { NucleusType } from "../src/common/model/NucleusType.js";
import type { ResonanceModel } from "../src/common/model/ResonanceModel.js";
import { TUMOR } from "../src/common/model/sampleGeometry.js";
import { MainMagnetPanel } from "../src/common/view/MainMagnetPanel.js";
import { RadioSourcePanel } from "../src/common/view/RadioSourcePanel.js";
import { RadioWavesNode } from "../src/common/view/RadioWavesNode.js";
import { MRIModel } from "../src/mri/model/MRIModel.js";
import { NMRModel } from "../src/nmr/model/NMRModel.js";
import { CHAMBER, MAGNET, RADIO, RESONANCE } from "../src/SimplifiedMRIConstants.js";

const seeded = (): Random => new Random({ seed: 1 });

/** The slider under a node that covers `range`. */
function findSlider(node: Node, range: Range): HSlider {
  const control = node
    .getSubtreeNodes()
    .filter((n) => n instanceof NumberControl)
    .find((n) => n.slider.enabledRangeProperty.value.equals(range));
  if (!control) {
    throw new Error("Expected a slider");
  }
  return control.slider;
}

const frequencySlider = (model: ResonanceModel): HSlider =>
  findSlider(new RadioSourcePanel(model, new BooleanProperty(true)), RADIO.FREQUENCY_RANGE);
const fieldSlider = (model: ResonanceModel): HSlider =>
  findSlider(new MainMagnetPanel(model, new BooleanProperty(true)), MAGNET.MAIN_FIELD_RANGE);

/** Presses and releases a key on a slider, as the browser would. */
function pressKey(slider: HSlider, code: string, shiftKey = false): void {
  const pointer = {
    type: "pdom",
    addInputListener: () => undefined,
    removeInputListener: () => undefined,
    reserveForKeyboardDrag: () => undefined,
  };
  const event = (type: string): SceneryEvent<KeyboardEvent> =>
    ({
      pointer,
      domEvent: new KeyboardEvent(type, { code, shiftKey }),
      isFromPDOM: () => true,
    }) as unknown as SceneryEvent<KeyboardEvent>;
  slider.handleKeyDown(event("keydown"));
  slider.handleKeyUp(event("keyup"));
}

/** Ends a mouse drag of a slider. */
function releasePointer(slider: HSlider): void {
  slider.endDrag({ isFromPDOM: () => false } as unknown as SceneryEvent);
}

describe("snapping from the sliders", () => {
  it("keeps a small keyboard step away from resonance", () => {
    const model = new NMRModel({ random: seeded() });
    const resonance = model.resonanceFrequencyProperty.value;
    model.frequencyProperty.value = resonance;
    pressKey(frequencySlider(model), "ArrowRight", true);
    expect(model.frequencyProperty.value).toBeCloseTo(resonance + 0.1, 6);
  });

  it("lets every arrow and page key move the field off a low-γ resonance", () => {
    for (const code of ["ArrowRight", "ArrowLeft", "PageUp", "PageDown"]) {
      const model = new NMRModel({ random: seeded() });
      model.nucleusTypeProperty.value = NucleusType.NITROGEN_14;
      model.frequencyProperty.value = 4.6;
      const matchingField = 4.6 / NucleusType.NITROGEN_14.gyromagneticRatio;
      model.mainFieldProperty.value = matchingField;
      pressKey(fieldSlider(model), code);
      expect(Math.abs(model.mainFieldProperty.value - matchingField)).toBeGreaterThan(0.005);
    }
  });

  it("snaps when the pointer is released near resonance", () => {
    const model = new NMRModel({ random: seeded() });
    const resonance = model.resonanceFrequencyProperty.value;
    model.frequencyProperty.value = resonance + RESONANCE.SNAP_WINDOW / 2;
    releasePointer(frequencySlider(model));
    expect(model.frequencyProperty.value).toBe(resonance);
  });

  it("leaves the frequency on the tumour's slice when a gradient is on", () => {
    const model = new MRIModel({ random: seeded() });
    model.horizontalGradientProperty.value = 0.2;
    const tumorFrequency = model.resonanceFrequencyAt(TUMOR.centerX, CHAMBER.HEIGHT / 2);
    model.frequencyProperty.value = tumorFrequency;
    releasePointer(frequencySlider(model));
    expect(model.frequencyProperty.value).toBe(tumorFrequency);
  });
});

describe("RadioWavesNode", () => {
  it("advances the wave with the model clock, on Step Forward too", () => {
    const model = new NMRModel({ random: seeded() });
    model.timer.isPlayingProperty.value = false;
    model.powerProperty.value = 100;
    const transform = ModelViewTransform2.createRectangleInvertedYMapping(
      new Bounds2(0, 0, CHAMBER.WIDTH, CHAMBER.HEIGHT),
      new Bounds2(0, 0, 240, 210),
    );
    const waves = new RadioWavesNode(model, transform, 300);
    const opacities = (): number[] => waves.children[0]?.children.map((band) => band.opacity) ?? [];
    waves.update();
    const before = opacities();
    waves.update();
    expect(opacities()).toEqual(before);
    model.stepOnce();
    waves.update();
    expect(opacities()).not.toEqual(before);
  });
});
