import assert from "node:assert/strict";
import test from "node:test";

import { isLocalOrSourceVersion } from "./buildVersion.ts";

test("added local exes (local-<sha>) and source builds count as local", () => {
  for (const v of ["local-3fa9c01b22de", " LOCAL-3FA9C01B22DE ", "local", "dev", "source-main"]) {
    assert.equal(isLocalOrSourceVersion(v), true, v);
  }
});

test("release tags and look-alikes do not count as local", () => {
  for (const v of ["v2.2.0-rc.7", "v2026.12.06.08-test.8", "localized-v2.1.0", "", null, undefined]) {
    assert.equal(isLocalOrSourceVersion(v), false, String(v));
  }
});
