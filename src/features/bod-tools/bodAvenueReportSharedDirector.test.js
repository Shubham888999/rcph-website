import assert from "node:assert/strict";
import test from "node:test";
import { buildBodAvenueReportModel, clusterAvenuesBySharedDirectors } from "./bodAvenueReportModel.js";
import { buildBodAvenueReportPdfPages } from "./bodAvenueReportPdf.js";

const event = (id, overrides = {}) => ({
  id,
  name: `Event ${id}`,
  startDate: "2026-12-18",
  endDate: "2026-12-18",
  recordKind: "clubEvent",
  isActive: true,
  archived: false,
  avenues: ["RRRO"],
  rcphRole: "host",
  hostClub: "RCPH",
  collaborators: [],
  collaboratorsKnown: true,
  description: "Shared description",
  avenueDescriptions: {},
  ...overrides,
});

const sameDirector = {
  RRRO: [{ name: "Rtr. Director A", positionTitle: "Rotary Rotaract Relations Officer" }],
  IRRO: [{ name: "Rtr. Director A", positionTitle: "Interact Rotaract Relations Officer" }],
};

function build(directorsByAvenue, events) {
  return buildBodAvenueReportModel({
    selectedMonths: ["2026-12"],
    selectedAvenueCodes: ["RRRO", "IRRO"],
    events,
    selectedEventIds: events.map((item) => item.id),
    directorsByAvenue,
    generatedAt: "2026-12-30T12:00:00.000Z",
  });
}

test("avenues with the same director share one section and list each event once", () => {
  const report = build(sameDirector, [
    event("army"),
    event("seed", { name: "Project SEED", startDate: "2026-12-30", endDate: "2026-12-30", avenues: ["RRRO", "IRRO"] }),
  ]);
  assert.equal(report.eventCount, 2);
  assert.equal(report.avenueGroups.length, 1);
  const section = report.avenueGroups[0];
  assert.equal(section.avenueLabel, "Rotary Rotaract Relations & Interact Rotaract Relations Avenue");
  assert.deepEqual(section.avenueCodes, ["RRRO", "IRRO"]);
  assert.equal(section.eventCount, 2);
  const rows = section.months.flatMap((month) => month.events);
  assert.deepEqual(rows.map((row) => row.name), ["Event army", "Project SEED"]);
  assert.deepEqual(rows.map((row) => row.reportAvenueCodes), [["RRRO"], ["RRRO", "IRRO"]]);
  assert.equal(Object.hasOwn(rows[1], "avenueDescriptions"), false);

  const text = JSON.stringify(buildBodAvenueReportPdfPages(report));
  assert.equal(text.split("Project SEED").length - 1, 1);
  assert.match(text, /Avenues:/);
});

test("different directors keep separate avenue sections", () => {
  const report = build({
    RRRO: sameDirector.RRRO,
    IRRO: [{ name: "Rtr. Director B", positionTitle: "Interact Rotaract Relations Officer" }],
  }, [event("seed", { avenues: ["RRRO", "IRRO"] })]);
  assert.deepEqual(report.avenueGroups.map((group) => group.avenueCode), ["RRRO", "IRRO"]);
  assert.equal(report.avenueGroups[0].months[0].events[0].reportAvenueCodes, undefined);
});

test("missing directors never merge avenues", () => {
  assert.deepEqual(clusterAvenuesBySharedDirectors(["RRRO", "IRRO"], new Map([["RRRO", []], ["IRRO", []]])), [["RRRO"], ["IRRO"]]);
});

test("a merged event with different avenue descriptions shows each one labelled", () => {
  const report = build(sameDirector, [event("seed", {
    avenues: ["RRRO", "IRRO"],
    avenueDescriptions: { RRRO: "Rotary side", IRRO: "Interact side" },
  })]);
  const row = report.avenueGroups[0].months[0].events[0];
  assert.deepEqual(row.avenueDescriptions, [
    { code: "RRRO", description: "Rotary side" },
    { code: "IRRO", description: "Interact side" },
  ]);
  const text = JSON.stringify(buildBodAvenueReportPdfPages(report));
  assert.match(text, /RRRO:/);
  assert.match(text, /Interact side/);
});
