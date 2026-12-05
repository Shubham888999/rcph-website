// District Sports Meet Outdoors (DSMO), RIY 2026-27. RCPH is one of the three host clubs.
export const SECTION_ID = "dsmo";

export const featuredEventBadge = {
  label: "DSMO",
  to: `/#${SECTION_ID}`,
  ariaLabel: "District Sports Meet Outdoors: RCPH is a host club, 9 and 10 January 2027",
};

export const sectionDetails = {
  eyebrow: "Rotaract District 3131 · We're hosting",
  title: "District Sports Meet Outdoors",
  riy: "RIY 2026 - 27",
  datesLabel: "9 & 10 Jan 2027",
  note: "Venue, sports and registrations coming soon.",
};

// Our club first, then the co-hosts.
export const hostClubs = Object.freeze([
  { name: "Rotaract Club of Pune Heritage", isUs: true },
  { name: "Rotaract Club of Nigdi Pune", isUs: false },
  { name: "Rotaract Club of Pune Camp Pioneers", isUs: false },
]);

// Dates are calendar days in India (IST).
const FIRST_DAY = "2027-01-09";
const LAST_DAY = "2027-01-10";
const DAY_MS = 86_400_000;

function istDate(now) {
  return new Date(now.getTime() + 330 * 60_000).toISOString().slice(0, 10);
}

function dayNumber(isoDate) {
  return Date.parse(`${isoDate}T00:00:00Z`) / DAY_MS;
}

// What the countdown box shows on a given day, or null once the meet is over.
export function countdownFor(now = new Date()) {
  const today = istDate(now);
  if (today > LAST_DAY) return null;
  if (today >= FIRST_DAY) return { key: "Happening", value: "Now" };
  const days = dayNumber(FIRST_DAY) - dayNumber(today);
  return { key: "Kick-off in", value: days === 1 ? "1 day" : `${days} days` };
}

// An all-day calendar entry for both days (end date is exclusive in iCalendar).
export function calendarFile() {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//RCPH//DSMO//EN",
    "BEGIN:VEVENT",
    "UID:dsmo-2027@rcph3131.org",
    "DTSTAMP:20261205T000000Z",
    "DTSTART;VALUE=DATE:20270109",
    "DTEND;VALUE=DATE:20270111",
    "SUMMARY:District Sports Meet Outdoors (DSMO) - RID 3131",
    "DESCRIPTION:Hosted by Rotaract Club of Pune Heritage\\, Rotaract Club of Nigdi Pune and Rotaract Club of Pune Camp Pioneers. Venue to be announced: https://rcph3131.org/#dsmo",
    "URL:https://rcph3131.org/#dsmo",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return `data:text/calendar;charset=utf-8,${encodeURIComponent(lines.join("\r\n"))}`;
}
