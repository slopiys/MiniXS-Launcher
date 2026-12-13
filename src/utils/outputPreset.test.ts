import assert from "node:assert/strict";
import test from "node:test";

import {
  defaultCustomOutput,
  isCustomOutput,
  isKnownOutputSize,
  KNOWN_OUTPUT_SIZES,
  OUTPUT_SIZE_GROUPS,
  normalizeOutputSize,
  nativeOptionLabel,
  outputHeight,
  windowedOutgrowsDisplay,
  outputPresetLabel,
  outputSizeOptionLabel,
} from "./outputPreset.ts";

test("custom output sizes are told apart from named presets", () => {
  for (const preset of ["native", "1440", "4k", "1080to1440", "", "1440p"]) {
    assert.equal(isCustomOutput(preset), false, preset);
  }
  for (const size of ["2560x1440", "5120X1440", " 3440 x 1440 ", "2560×1600"]) {
    assert.equal(isCustomOutput(size), true, size);
  }
  assert.equal(isCustomOutput("2560x"), false);
  assert.equal(isCustomOutput("0x1440"), false);
  assert.equal(normalizeOutputSize(" 5120X1440 "), "5120x1440");
});

test("only the title's listed outputs are known to MiniXS", () => {
  assert.equal(isKnownOutputSize("5120x1440"), true);
  assert.equal(isKnownOutputSize("2560x1600"), true);
  assert.equal(isKnownOutputSize("1234x567"), false);
  assert.equal(isKnownOutputSize("native"), false);
});

test("labels name presets and show custom sizes as written", () => {
  assert.equal(outputPresetLabel("native"), "Native");
  assert.equal(outputPresetLabel("4k"), "4K");
  assert.equal(outputPresetLabel("1080to1440"), "1080p->1440p");
  assert.equal(outputPresetLabel("1440"), "1440p");
  assert.equal(outputPresetLabel("2560x1440"), "2560x1440");
  assert.equal(outputPresetLabel("5120X1440"), "5120x1440");
});

test("a custom output starts at the display's size when the title lists it", () => {
  assert.equal(defaultCustomOutput({ width: 5120, height: 1440 }), "5120x1440");
  assert.equal(defaultCustomOutput({ width: 1366, height: 768 }), "2560x1440");
  assert.equal(defaultCustomOutput(null), "2560x1440");
});

test("the dropdown groups list every known output exactly once", () => {
  const grouped = OUTPUT_SIZE_GROUPS.flatMap((g) => g.sizes);
  assert.deepEqual([...grouped].sort(), [...KNOWN_OUTPUT_SIZES].sort());
});

test("ultrawide options name their aspect ratio", () => {
  assert.equal(outputSizeOptionLabel("5120x1440"), "5120x1440 (32:9)");
  assert.equal(outputSizeOptionLabel("3440x1440"), "3440x1440 (21:9)");
  assert.equal(outputSizeOptionLabel("2560x1440"), "2560x1440");
  for (const size of OUTPUT_SIZE_GROUPS.find((g) => g.label === "Ultrawide")!.sizes) {
    assert.match(outputSizeOptionLabel(size), /\((21|32):9\)$/, size);
  }
});

test("the native option names the resolution it will pick", () => {
  assert.equal(nativeOptionLabel({ width: 5120, height: 1440 }), "Native / Desktop (5120x1440, 32:9)");
  assert.equal(nativeOptionLabel({ width: 2560, height: 1440 }), "Native / Desktop (2560x1440)");
  assert.equal(
    nativeOptionLabel({ width: 1366, height: 768 }),
    "Native / Desktop (1366x768 unsupported, game default)"
  );
  assert.equal(nativeOptionLabel(null), "Native / Desktop");
});

test("output height follows the preset, a custom size and the display", () => {
  const uw = { width: 5120, height: 1440 };
  const x = (resolution: string) => outputHeight({ console_profile: "series-x", resolution, series_s_res: "" }, uw);
  assert.equal(x("1440"), 1440);
  assert.equal(x("1080to1440"), 1440);
  assert.equal(x("4k"), 2160);
  assert.equal(x("native"), 1440);
  assert.equal(x("1920x1080"), 1080);
  assert.equal(outputHeight({ console_profile: "series-x", resolution: "native", series_s_res: "" }, { width: 1366, height: 768 }), null);
  assert.equal(outputHeight({ console_profile: "series-s", resolution: "", series_s_res: "900" }, uw), 936);
});

test("windowed warns when the output is as tall as the display", () => {
  const uw = { width: 5120, height: 1440 };
  assert.equal(windowedOutgrowsDisplay(1440, uw), true);
  assert.equal(windowedOutgrowsDisplay(2160, uw), true);
  assert.equal(windowedOutgrowsDisplay(1080, uw), false);
  assert.equal(windowedOutgrowsDisplay(null, uw), false);
  assert.equal(windowedOutgrowsDisplay(1440, null), false);
});
