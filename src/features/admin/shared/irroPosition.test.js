import test from "node:test";
import assert from "node:assert/strict";
import { POSITION_CATALOG } from "./positionCatalog.js";
import { POSITION_HIERARCHY } from "./positionHierarchy.js";
import { AVENUES } from "./adminModel.js";
import { BOD_SERVICE_AVENUES } from "../../bod-tools/bodEventModel.js";
import { getAvenue } from "../../calendar/avenues.js";

test("IRRO and Co-IRRO are BOD posts placed right after RRRO", () => {
  const keys = POSITION_CATALOG.slice().sort((a, b) => a.sortOrder - b.sortOrder).map((item) => item.key);
  assert.equal(keys[keys.indexOf("rrro") + 1], "irro");
  assert.equal(keys[keys.indexOf("co-rrro") + 1], "co-irro");
  const irro = POSITION_CATALOG.find((item) => item.key === "irro");
  assert.equal(irro.displayTitle, "Interact Rotaract Relations Officer");
  assert.equal(irro.avenueCode, "IRRO");
  assert.equal(irro.effectiveRole, "bod");
  assert.equal(POSITION_HIERARCHY[POSITION_HIERARCHY.indexOf("co-rrro") + 1], "irro");
});

test("IRRO is a reporting avenue with its own calendar colour", () => {
  assert.equal(AVENUES[AVENUES.indexOf("RRRO") + 1], "IRRO");
  assert.equal(BOD_SERVICE_AVENUES[BOD_SERVICE_AVENUES.indexOf("RRRO") + 1], "IRRO");
  assert.equal(getAvenue("IRRO").label, "Interact Rotaract Relations Avenue");
});
