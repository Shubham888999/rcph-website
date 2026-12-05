import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const card = readFileSync(new URL("./EventCard.jsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../../styles/components/events.css", import.meta.url), "utf8");

test("event card shows the caption collapsed with Read more, and no filler line", () => {
  assert.doesNotMatch(card, /Public RCPH event by/);
  assert.match(card, /Read more/);
  assert.match(card, /aria-expanded=\{open\}/);
  assert.match(css, /\.event-card-react__description\.is-collapsed \{[^}]*-webkit-line-clamp: 3/);
  assert.match(css, /\.event-card-react__description \{ white-space: pre-line;/);
});
