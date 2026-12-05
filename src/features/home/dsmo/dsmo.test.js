import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { SECTION_ID, calendarFile, countdownFor, featuredEventBadge, hostClubs } from "./dsmoData.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sectionSource = read("./DsmoHostSection.jsx");
const homePageSource = read("../../../pages/public/HomePage.jsx");
const layoutSource = read("../../../components/layout/PublicLayout.jsx");

test("RCPH is listed first and marked as us", () => {
  assert.deepEqual(hostClubs.map((club) => club.name), [
    "Rotaract Club of Pune Heritage",
    "Rotaract Club of Nigdi Pune",
    "Rotaract Club of Pune Camp Pioneers",
  ]);
  assert.deepEqual(hostClubs.map((club) => club.isUs), [true, false, false]);
});

test("countdown counts days in India and stops after the meet", () => {
  assert.deepEqual(countdownFor(new Date("2026-12-05T12:00:00Z")), { key: "Kick-off in", value: "35 days" });
  // 8 Jan 23:00 IST is still the day before.
  assert.deepEqual(countdownFor(new Date("2027-01-08T17:30:00Z")), { key: "Kick-off in", value: "1 day" });
  // 9 Jan 00:30 IST is already day one.
  assert.deepEqual(countdownFor(new Date("2027-01-08T19:00:00Z")), { key: "Happening", value: "Now" });
  assert.deepEqual(countdownFor(new Date("2027-01-10T12:00:00Z")), { key: "Happening", value: "Now" });
  assert.equal(countdownFor(new Date("2027-01-11T00:00:00Z")), null);
});

test("Save the dates gives an all-day entry for 9 and 10 January", () => {
  const ics = decodeURIComponent(calendarFile().split(",").slice(1).join(","));
  assert.match(calendarFile(), /^data:text\/calendar/);
  assert.match(ics, /DTSTART;VALUE=DATE:20270109/);
  assert.match(ics, /DTEND;VALUE=DATE:20270111/);
  assert.match(ics, /\r\n/);
});

test("home page shows DSMO and the header has only the DSMO button", () => {
  assert.equal(SECTION_ID, "dsmo");
  assert.equal(featuredEventBadge.to, "/#dsmo");
  assert.match(homePageSource, /<DsmoHostSection \/>/);
  assert.match(sectionSource, /id=\{SECTION_ID\}/);
  assert.match(layoutSource, /home\/dsmo\/dsmoData/);
  assert.doesNotMatch(layoutSource, /Board Reveal|public-board-link|public-feature-link--notes/);
});

test("no long dashes in visible DSMO copy", () => {
  assert.doesNotMatch(read("./dsmoData.js") + sectionSource, /[–—]/);
});
