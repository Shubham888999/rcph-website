import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { EMBED_URL, REEL_URL, SECTION_ID, featuredEventBadge } from "./charterDayData.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const sectionSource = read("./CharterDaySection.jsx");
const homePageSource = read("../../../pages/public/HomePage.jsx");
const layoutSource = read("../../../components/layout/PublicLayout.jsx");

test("home page and the single header button point to the Charter Day film", () => {
  assert.equal(SECTION_ID, "charter-day");
  assert.equal(featuredEventBadge.to, "/#charter-day");
  assert.match(homePageSource, /<CharterDaySection \/>/);
  assert.match(layoutSource, /home\/charter-day\/charterDayData/);
  assert.match(layoutSource, /public-feature-link--onair/);
  assert.equal((layoutSource.match(/public-feature-link--/g) || []).length, 1);
});

test("the film plays on the site in a pop-up, with a link to Instagram", () => {
  assert.equal(REEL_URL, "https://www.instagram.com/reel/DhGXNrkNVk7/");
  assert.equal(EMBED_URL, "https://www.instagram.com/reel/DhGXNrkNVk7/embed/");
  assert.match(sectionSource, /\{open \? <FilmDialog/, "the Instagram player only loads after a tap");
  assert.match(sectionSource, /role="dialog"/);
  assert.match(sectionSource, /useAccessibleDialog/);
  assert.match(sectionSource, /href=\{REEL_URL\} target="_blank" rel="noreferrer"/);
});

test("no long dashes in visible Charter Day copy", () => {
  assert.doesNotMatch(read("./charterDayData.js") + sectionSource, /[\u2013\u2014]/);
});
