import {
  VISIT_DASHBOARD_PATHS,
  VISIT_DASHBOARD_TYPES,
} from "../auth/accessModel.js";
import {
  compareVisitFolderOrder,
  getVisitFolderGroupRank,
  getVisitFolderPresentation,
} from "../admin/visit/visitPresentationModel.js";
import { joinVisitHolderNames, normalizeVisitHolders } from "./visitHolderModel.js";
import { normalizeVisitLink, visitLinkDocument } from "./visitLinks.js";
import { normalizeVisitDocumentFolderMetadata } from "./visitDocumentFolders.js";

const VISIT_DASHBOARD_NAMES = Object.freeze({
  clubAssembly: "Club Assembly",
  dzrVisit: "DZR Visit",
  drrVisit: "DRR Visit",
});

const VISIT_DASHBOARD_TYPE_SET = new Set(VISIT_DASHBOARD_TYPES);

export const VISIT_SLUG_BY_TYPE = Object.freeze(
  VISIT_DASHBOARD_TYPES.reduce((slugs, visitType) => {
    slugs[visitType] = VISIT_DASHBOARD_PATHS[visitType].split("/").pop();
    return slugs;
  }, {}),
);

export const VISIT_TYPE_BY_SLUG = Object.freeze(
  Object.entries(VISIT_SLUG_BY_TYPE).reduce((types, [visitType, slug]) => {
    types[slug] = visitType;
    return types;
  }, {}),
);

const AVENUE_LABELS = Object.freeze({
  ISD: "International Service",
  CMD: "Community Service",
  CSD: "Club Service",
  PDD: "Professional Development",
  RRRO: "Rotary-Rotaract Relations",
  IRRO: "Interact-Rotaract Relations",
  PRO: "Public Relations",
  DEI: "Diversity, Equity & Inclusion",
  GBM: "General Body Meeting",
  CLUB: "Club",
  OTHER: "Other",
});

const AVENUE_ORDER = Object.freeze(Object.keys(AVENUE_LABELS));
const EVENT_AVENUE_ORDER = Object.freeze([
  "ISD",
  "CMD",
  "CSD",
  "PDD",
  "RRRO",
  "IRRO",
  "PRO",
  "DEI",
]);

const EVENT_AVENUE_CODE_SET = new Set(EVENT_AVENUE_ORDER);
export const VISIT_ATTENDANCE_TABS = Object.freeze([
  { key: "club", label: "Club Attendance" },
  { key: "bod", label: "BOD Attendance" },
  { key: "district", label: "District Events Attendance" },
]);
const VISIT_ATTENDANCE_TAB_KEYS = new Set(VISIT_ATTENDANCE_TABS.map((tab) => tab.key));
const ATTENDANCE_STATUSES = new Set(["present", "absent", "late", "excused", "na", "null", "unknown"]);
const TREASURY_TYPES = new Set(["income", "expense", "unknown"]);
const FINE_STATUSES = new Set(["paid", "pending", "waived", "unknown"]);
const ATTENDANCE_ROLE_CODES = Object.freeze({
  admin: "Admin",
  avenuechair: "Chair",
  ceditor: "Co-Editor",
  ccmd: "Co-CMD",
  ccsd: "Co-CSD",
  ccwd: "Co-CWD",
  cdei: "Co-DEI",
  cisd: "Co-ISD",
  clubservice: "CSD",
  clubservicedirector: "CSD",
  clubwebdirector: "CWD",
  clubwebsitedirector: "CWD",
  cpres: "Co-President",
  cpdd: "Co-PDD",
  cpro: "Co-PRO",
  crrro: "Co-RRRO",
  cirro: "Co-IRRO",
  csd: "CSD",
  csec: "Co-Secretary",
  csaa: "Co-SAA",
  ctreas: "Co-Treasurer",
  cvp: "Co-VP",
  coclubservice: "Co-CSD",
  coclubservicedirector: "Co-CSD",
  cocsd: "Co-CSD",
  cmd: "CMD",
  communityservice: "CMD",
  communityservicedirector: "CMD",
  cocmd: "Co-CMD",
  cocommunityservice: "Co-CMD",
  cocommunityservicedirector: "Co-CMD",
  codei: "Co-DEI",
  codeidirector: "Co-DEI",
  codiversityequityandinclusion: "Co-DEI",
  codiversityequityandinclusiondirector: "Co-DEI",
  coeditor: "Co-Editor",
  cointernationalservice: "Co-ISD",
  cointernationalservicedirector: "Co-ISD",
  coisd: "Co-ISD",
  copdd: "Co-PDD",
  coprofessionaldevelopment: "Co-PDD",
  coprofessionaldevelopmentdirector: "Co-PDD",
  copresident: "Co-President",
  copro: "Co-PRO",
  copublicrelations: "Co-PRO",
  copublicrelationsdirector: "Co-PRO",
  copublicrelationsofficer: "Co-PRO",
  corrro: "Co-RRRO",
  corotaryrotaractrelations: "Co-RRRO",
  corotaryrotaractrelationsdirector: "Co-RRRO",
  corotaryrotaractrelationsofficer: "Co-RRRO",
  coirro: "Co-IRRO",
  cointeractrotaractrelations: "Co-IRRO",
  cointeractrotaractrelationsdirector: "Co-IRRO",
  cointeractrotaractrelationsofficer: "Co-IRRO",
  cosaa: "Co-SAA",
  cosecretary: "Co-Secretary",
  cosergeantatarms: "Co-SAA",
  cotreasurer: "Co-Treasurer",
  cotreas: "Co-Treasurer",
  covicepresident: "Co-VP",
  cowebdirector: "Co-CWD",
  cowebsitedirector: "Co-CWD",
  coclubwebdirector: "Co-CWD",
  coclubwebsitedirector: "Co-CWD",
  cocwd: "Co-CWD",
  cwd: "CWD",
  dei: "DEI",
  deidirector: "DEI",
  diversityequityandinclusion: "DEI",
  diversityequityandinclusiondirector: "DEI",
  districtofficial: "District",
  editor: "Editor",
  generalbodymember: "Member",
  gbm: "Member",
  immedatepastpresident: "IPP",
  immediatepastpresident: "IPP",
  ipp: "IPP",
  isd: "ISD",
  internationalservice: "ISD",
  internationalservicedirector: "ISD",
  jsec: "Joint Secretary",
  jointsecretary: "Joint Secretary",
  member: "Member",
  president: "President",
  pres: "President",
  pdd: "PDD",
  professionaldevelopment: "PDD",
  professionaldevelopmentdirector: "PDD",
  prospect: "Prospect",
  pro: "PRO",
  publicrelations: "PRO",
  publicrelationsofficer: "PRO",
  publicrelationsdirector: "PRO",
  rrro: "RRRO",
  rotaryrotaractrelations: "RRRO",
  rotaryrotaractrelationsofficer: "RRRO",
  rotaryrotaractrelationsdirector: "RRRO",
  irro: "IRRO",
  interactrotaractrelations: "IRRO",
  interactrotaractrelationsofficer: "IRRO",
  interactrotaractrelationsdirector: "IRRO",
  saa: "SAA",
  secretary: "Secretary",
  sec: "Secretary",
  sergeantatarms: "SAA",
  treas: "Treasurer",
  treasurer: "Treasurer",
  vicepresident: "VP",
  vp: "VP",
  webdirector: "CWD",
  websitedirector: "CWD",
});

const ATTENDANCE_ROLE_FAMILIES = Object.freeze([
  { patterns: ["internationalservice"], code: "ISD" },
  { patterns: ["communityservice"], code: "CMD" },
  { patterns: ["clubservice"], code: "CSD" },
  { patterns: ["professionaldevelopment"], code: "PDD" },
  { patterns: ["rotaryrotaractrelations"], code: "RRRO" },
  { patterns: ["interactrotaractrelations"], code: "IRRO" },
  { patterns: ["publicrelations"], code: "PRO" },
  { patterns: ["diversityequityandinclusion"], code: "DEI" },
  { patterns: ["websitedirector", "webdirector"], code: "CWD" },
  { patterns: ["sergeantatarms"], code: "SAA" },
]);

function text(value, max = 200) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

function roleLookupKey(value) {
  return text(value, 120)
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "");
}

const AVENUE_CODE_ALIASES = Object.freeze({
  internationalservice: "ISD",
  internationalserviceavenue: "ISD",
  communityservice: "CMD",
  communityserviceavenue: "CMD",
  clubservice: "CSD",
  clubserviceavenue: "CSD",
  professionaldevelopment: "PDD",
  professionaldevelopmentavenue: "PDD",
  rotaryrotaractrelations: "RRRO",
  rotaryrotaractrelationsavenue: "RRRO",
  interactrotaractrelations: "IRRO",
  interactrotaractrelationsavenue: "IRRO",
  publicrelations: "PRO",
  publicrelationsavenue: "PRO",
  diversityequityandinclusion: "DEI",
  diversityequityandinclusionavenue: "DEI",
  generalbodymeeting: "GBM",
  club: "CLUB",
  other: "OTHER",
});

function hasCoRolePrefix(value) {
  const raw = text(value, 120).trim();
  if (/^co[-_\s]+/i.test(raw)) return true;
  if (raw.slice(0, 2).toLowerCase() !== "co" || raw.length < 3) return false;
  return /[A-Z0-9]/.test(raw[2]) && raw[2] === raw[2].toUpperCase();
}

function compactRolePart(value) {
  const raw = text(value, 120).replace(/\s+/g, " ");
  const key = roleLookupKey(raw);
  if (!raw) return "";
  if (ATTENDANCE_ROLE_CODES[key]) return ATTENDANCE_ROLE_CODES[key];
  const coRole = hasCoRolePrefix(raw);
  const family = ATTENDANCE_ROLE_FAMILIES.find((item) => item.patterns.some((pattern) => key.includes(pattern)));
  if (family) return coRole ? `Co-${family.code}` : family.code;
  if (/^[A-Z0-9]{2,6}$/.test(raw)) return raw;
  if (raw.length <= 12) return raw;
  return raw
    .split(/\s+/)
    .filter((part) => !["and", "of", "the"].includes(part.toLowerCase()))
    .map((part) => part[0]?.toUpperCase() || "")
    .join("")
    .slice(0, 6) || raw;
}

function safeId(value, max = 160) {
  const id = text(value, max);
  return id && !/[\\/]/.test(id) ? id : "";
}

function count(value) {
  const number = Number(value);
  return Number.isInteger(number) && number >= 0 ? number : 0;
}

function money(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : 0;
}

function rowAmount(value) {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? Math.round(number * 100) / 100 : null;
}

function dateOnly(value) {
  const raw = text(value, 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return "";
  const [year, month, day] = raw.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day
    ? raw
    : "";
}

function normalizeGeneratedAt(value) {
  const raw = text(value, 80);
  if (!raw) return "";
  const millis = Date.parse(raw);
  return Number.isFinite(millis) ? new Date(millis).toISOString() : "";
}

function normalizeVisitType(value, fallbackVisitType = "") {
  const incoming = text(value, 40);
  if (VISIT_DASHBOARD_TYPE_SET.has(incoming)) return incoming;
  return VISIT_DASHBOARD_TYPE_SET.has(fallbackVisitType) ? fallbackVisitType : "";
}

function normalizeOfficialDisplayNames(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.flatMap((name) => {
    const clean = text(name, 160);
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) return [];
    seen.add(key);
    return [clean];
  }).slice(0, 12);
}

function normalizeAvenueCode(value) {
  const raw = text(value, 120);
  const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (AVENUE_LABELS[code]) return code;
  return AVENUE_CODE_ALIASES[roleLookupKey(raw)] || "";
}

function normalizeAvenueCodes(value) {
  const selected = new Set();
  const collect = (item) => {
    if (Array.isArray(item)) {
      item.forEach(collect);
      return;
    }

    if (item && typeof item === "object") {
      collect([item.avenueCode, item.code, item.avenue, item.avenueName, item.name, item.label]);
      return;
    }

    const raw = text(item, 240);
    if (!raw) return;

    const directCode = normalizeAvenueCode(raw);
    if (directCode) {
      selected.add(directCode);
      return;
    }

    raw.split(/\s*(?:,|;|\/|\||\+|\band\b)\s*/i).forEach((part) => {
      const partCode = normalizeAvenueCode(part);
      if (partCode) selected.add(partCode);
    });

    raw.toUpperCase().split(/[^A-Z0-9]+/).forEach((token) => {
      if (AVENUE_LABELS[token]) selected.add(token);
    });
  };

  collect(value);
  return AVENUE_ORDER.filter((code) => selected.has(code));
}

function attendanceColumnAvenueCodes(column) {
  return normalizeAvenueCodes([
    column?.avenueCodes,
    column?.associatedAvenueCodes,
    column?.associatedAvenues,
    column?.avenues,
    column?.avenue,
    column?.avenueCode,
    column?.avenueName,
  ]);
}

function avenueNameKey(value) {
  return text(value, 120).replace(/\s+/g, " ").toLowerCase();
}

function normalizeAvenueEventCounts(value) {
  const byCode = new Map(EVENT_AVENUE_ORDER.map((code) => [code, 0]));

  if (Array.isArray(value)) {
    value.forEach((row) => {
      if (!row || typeof row !== "object") return;
      const rowCount = count(row.count);
normalizeAvenueCodes([
  row.avenueCodes,
  row.associatedAvenueCodes,
  row.associatedAvenues,
  row.avenues,
  row.avenue,
  row.avenueCode,
  row.code,
]).forEach((code) => {
  if (!EVENT_AVENUE_CODE_SET.has(code)) return;
  byCode.set(code, (byCode.get(code) || 0) + rowCount);
});
    });
  } else if (value && typeof value === "object") {
    Object.entries(value).forEach(([code, rawCount]) => {
normalizeAvenueCodes(code).forEach((cleanCode) => {
  if (!EVENT_AVENUE_CODE_SET.has(cleanCode)) return;
  byCode.set(cleanCode, (byCode.get(cleanCode) || 0) + count(rawCount));
});
    });
  }

  return EVENT_AVENUE_ORDER.map((avenueCode) => ({
    avenueCode,
    avenueName: AVENUE_LABELS[avenueCode],
    count: byCode.get(avenueCode) || 0,
  }));
}

function normalizeRatio(value) {
  const ratio = text(value, 20);
  return ratio && /^[0-9]+:[0-9]+$|^N\/A$/i.test(ratio) ? ratio.toUpperCase() : "N/A";
}

function normalizeStats(value) {
  const raw = value && typeof value === "object" ? value : {};
  return {
    totalMembers: count(raw.totalMembers),
    maleMembers: count(raw.maleMembers),
    femaleMembers: count(raw.femaleMembers),
    otherGenderMembers: count(raw.otherGenderMembers),
    unknownGenderMembers: count(raw.unknownGenderMembers),
    maleFemaleRatio: normalizeRatio(raw.maleFemaleRatio),
    totalEvents: count(raw.totalEvents),
    avenueEventCounts: normalizeAvenueEventCounts(raw.avenueEventCounts),
    treasuryIncome: money(raw.treasuryIncome),
    treasuryExpense: money(raw.treasuryExpense),
    treasuryNet: money(raw.treasuryNet),
  };
}

function normalizeFileSize(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : 0;
}

function normalizeDocumentFile(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  if (raw.sourceType === "link") {
    const link = normalizeVisitLink({ linkId: raw.linkId, title: raw.title, url: raw.openUrl, documentCategory: raw.documentCategory });
    return link ? visitLinkDocument(link) : null;
  }
  const submissionId = safeId(raw.submissionId);
  const title = text(raw.title || raw.fileName, 180);
  if (!submissionId || !title) return null;
  const fileName = text(raw.fileName, 180);
  const driveFileIds = [raw.driveFileId, raw.fileDriveId, raw.googleDriveFileId, raw.fileId];
  const driveFileUrls = [raw.openUrl, raw.driveFileUrl, raw.fileUrl, raw.webViewLink, raw.previewUrl];
  const safeFileSignal = raw.canOpen === true
    || raw.canPreview === true
    || Boolean(raw.openUrl || raw.previewUrl);
  const openUrl = safeFileSignal
    ? normalizeDriveFileOpenUrlFromCandidates([...driveFileIds, ...driveFileUrls])
    : "";
  const previewUrl = safeFileSignal && raw.canPreview !== false && isPreviewableDocument(raw, fileName)
    ? normalizeDriveFilePreviewUrlFromCandidates([raw.previewUrl, ...driveFileIds, ...driveFileUrls])
    : "";
  return {
    submissionId,
    title,
    fileName,
    mimeType: text(raw.mimeType, 120).toLowerCase(),
    fileSize: normalizeFileSize(raw.fileSize || raw.sizeBytes),
    uploadedAt: normalizeGeneratedAt(raw.uploadedAt),
    uploadedByName: text(raw.uploadedByName, 120),
    status: text(raw.status, 40).toLowerCase() || "active",
    canOpen: Boolean(openUrl) && raw.canOpen !== false,
    openUrl,
    canPreview: Boolean(previewUrl),
    previewUrl,
    ...(/^(?:inward|outward|inward-register|outward-register|custom-[a-f0-9]{8})$/.test(raw.documentCategory || "") ? { documentCategory: raw.documentCategory } : {}),
  };
}

function normalizePrimaryPresentation(raw, files) {
  const primary = normalizeDocumentFile(raw);
  if (!primary || !primary.canPreview || !primary.previewUrl) return null;
  if (Array.isArray(files) && files.length && !files.some((file) => file.submissionId === primary.submissionId)) return null;
  return primary;
}

function normalizeDriveFolderOpenUrl(value) {
  const raw = text(value, 1000);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" || url.hostname !== "drive.google.com") return "";
    const segments = url.pathname.split("/").filter(Boolean);
    const folderSegmentIndex = segments.indexOf("folders");
    if (folderSegmentIndex < 0) return "";
    const folderId = segments[folderSegmentIndex + 1] || "";
    if (!/^[A-Za-z0-9_-]{5,220}$/.test(folderId)) return "";
    return `https://drive.google.com/drive/folders/${encodeURIComponent(folderId)}`;
  } catch {
    return "";
  }
}

function normalizeDriveFileId(value) {
  const id = text(value, 220);
  return /^[A-Za-z0-9_-]{5,220}$/.test(id) ? id : "";
}

function driveFileIdFromUrl(value) {
  const raw = text(value, 1000);
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return "";
    const segments = url.pathname.split("/").filter(Boolean);
    if (url.hostname === "drive.google.com") {
      const fileSegmentIndex = segments.indexOf("file");
      if (fileSegmentIndex >= 0 && segments[fileSegmentIndex + 1] === "d") {
        return normalizeDriveFileId(segments[fileSegmentIndex + 2]);
      }
      if (segments.length === 1 && segments[0] === "open") {
        return normalizeDriveFileId(url.searchParams.get("id"));
      }
    }
    if (
      url.hostname === "docs.google.com"
      && ["document", "spreadsheets", "presentation"].includes(segments[0])
      && segments[1] === "d"
    ) {
      return normalizeDriveFileId(segments[2]);
    }
  } catch {
    return "";
  }
  return "";
}

function driveFileIdFromCandidates(values) {
  for (const value of Array.isArray(values) ? values : []) {
    const driveFileId = normalizeDriveFileId(value) || driveFileIdFromUrl(value);
    if (driveFileId) return driveFileId;
  }
  return "";
}

function normalizeDriveFileOpenUrlFromCandidates(values) {
  const driveFileId = driveFileIdFromCandidates(values);
  return driveFileId ? `https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/view` : "";
}

function normalizeDriveFilePreviewUrlFromCandidates(values) {
  const driveFileId = driveFileIdFromCandidates(values);
  return driveFileId ? `https://drive.google.com/file/d/${encodeURIComponent(driveFileId)}/preview` : "";
}

const PREVIEWABLE_DOCUMENT_MIME_TYPES = new Set([
  "application/pdf",

  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",

  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",

  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",

  "text/csv",

  "application/vnd.google-apps.document",
  "application/vnd.google-apps.spreadsheet",
  "application/vnd.google-apps.presentation",
]);

const PREVIEWABLE_DOCUMENT_EXTENSIONS = new Set([
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "csv",
]);
function fileExtension(value) {
  const match = text(value, 220).toLowerCase().match(/\.([a-z0-9]{1,12})$/);
  return match ? match[1] : "";
}

function isPreviewableDocument(raw, fileName = "") {
  const mimeType = text(raw?.mimeType, 160).toLowerCase();
  if (PREVIEWABLE_DOCUMENT_MIME_TYPES.has(mimeType)) return true;
  return PREVIEWABLE_DOCUMENT_EXTENSIONS.has(fileExtension(fileName || raw?.fileName || raw?.originalFileName));
}

function normalizeDocumentPanels(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value.flatMap((panel) => {
    if (!panel || typeof panel !== "object" || Array.isArray(panel)) return [];
    const positionKey = safeId(panel.positionKey, 80);
    if (!positionKey || seen.has(positionKey)) return [];
    seen.add(positionKey);
    const positionTitle = text(panel.positionTitle, 180) || positionKey;
    const files = Array.isArray(panel.files)
      ? panel.files.map(normalizeDocumentFile).filter(Boolean)
      : [];
    const openUrl = normalizeDriveFolderOpenUrl(panel.openUrl);
    const primaryPresentation = normalizePrimaryPresentation(panel.primaryPresentation, files);
    return [{
      positionKey,
      positionTitle,
      avenueCode: text(panel.avenueCode, 40).toUpperCase(),
      avenueName: text(panel.avenueName, 80),
      folderLabel: text(panel.folderLabel, 180) || positionTitle,
      fileCount: files.length,
      canOpen: panel.canOpen === true && Boolean(openUrl),
      openUrl,
      primaryPresentation,
      ...(Array.isArray(panel.customFolders) || typeof panel.supportsDocumentCategories === "boolean" ? normalizeVisitDocumentFolderMetadata(panel) : {}),
      files,
      holders: normalizeVisitHolders(panel.holders),
    }];
  });
}

// Groups document panels into one block per role holder, computed at read
// time. Panels follow the admin folders page order (compareVisitFolderOrder),
// which also picks each block's primary role; a shared (2+ holder) panel forms
// its own block so no panel is ever shown twice.
export function groupDocumentPanelsByPerson(panels) {
  const blocks = new Map();
  const orderedPanels = (Array.isArray(panels) ? panels : [])
    .filter((panel) => panel?.positionKey)
    .map((panel, index) => ({ panel, index }))
    .sort((left, right) => compareVisitFolderOrder(left.panel, right.panel) || left.index - right.index)
    .map((entry) => entry.panel);
  orderedPanels.forEach((panel, order) => {
    const holders = Array.isArray(panel.holders) ? panel.holders : [];
    const fileCount = Math.max(0, Number(panel.fileCount) || 0);
    let blockKey;
    let seed;
    if (holders.length === 1) {
      blockKey = `person:${holders[0].personKey}`;
      seed = { title: holders[0].displayName, holderNames: [holders[0].displayName], vacant: false };
    } else if (holders.length > 1) {
      blockKey = `shared:${panel.positionKey}`;
      seed = { title: joinVisitHolderNames(holders), holderNames: holders.map((holder) => holder.displayName), vacant: false };
    } else if (fileCount > 0) {
      blockKey = `vacant:${panel.positionKey}`;
      seed = { title: panel.positionTitle || panel.positionKey, holderNames: [], vacant: true };
    } else {
      return;
    }
    const block = blocks.get(blockKey) || { blockKey, ...seed, order, entries: [] };
    block.entries.push({ order, panel });
    blocks.set(blockKey, block);
  });

  return [...blocks.values()]
    .map((block) => {
      const ordered = block.entries.sort((left, right) => left.order - right.order).map((entry) => entry.panel);
      const section = getVisitFolderPresentation(ordered[0]);
      return {
        order: block.entries[0].order,
        block: {
          blockKey: block.blockKey,
          title: block.title,
          holderNames: block.holderNames,
          vacant: block.vacant,
          panels: ordered,
          roleCount: ordered.length,
          fileCount: ordered.reduce((sum, panel) => sum + Math.max(0, Number(panel.fileCount) || 0), 0),
          sectionKey: section.groupKey,
          sectionLabel: section.groupLabel,
        },
      };
    })
    .sort((left, right) => left.order - right.order)
    .map((entry) => entry.block);
}

// Visit dashboards show role holders only: vacant folders stay in Club Visits
// (files untouched) but never get a tile, so Prev/Next skip them too.
export function groupVisibleDocumentPanelsByPerson(panels) {
  return groupDocumentPanelsByPerson(panels).filter((block) => !block.vacant);
}

// Section headings in the fixed admin group order; blocks keep their order.
export function groupVisitDocumentBlocksBySection(blocks) {
  const sections = new Map();
  (Array.isArray(blocks) ? blocks : []).forEach((block) => {
    const section = sections.get(block.sectionKey) || { key: block.sectionKey, label: block.sectionLabel, blocks: [] };
    section.blocks.push(block);
    sections.set(block.sectionKey, section);
  });
  return [...sections.values()]
    .sort((left, right) => getVisitFolderGroupRank(left.key) - getVisitFolderGroupRank(right.key));
}

// Short code for a role chip; skipped when it would only repeat the title.
export function resolveVisitDocumentRoleCode(panel, roleCode) {
  const title = text(panel?.positionTitle, 180).toLowerCase();
  const code = text(roleCode, 40);
  if (code && code.toLowerCase() !== title) return code;
  const avenueCode = text(panel?.avenueCode, 40);
  return avenueCode && avenueCode.toLowerCase() !== title ? avenueCode : "";
}

export function formatVisitDocumentBlockFileCount(block) {
  const files = Math.max(0, Number(block?.fileCount) || 0);
  return `${files} ${files === 1 ? "file" : "files"}`;
}

// "Rtr. Name — Role title, Role title — 2 files"; vacant blocks read "Vacant".
export function getVisitDocumentBlockAriaLabel(block) {
  const name = block?.vacant ? "Vacant" : block?.title || "Role holder";
  const roles = (Array.isArray(block?.panels) ? block.panels : [])
    .map((panel) => panel?.positionTitle || panel?.positionKey)
    .filter(Boolean)
    .join(", ");
  return [name, roles, formatVisitDocumentBlockFileCount(block)].filter(Boolean).join(" — ");
}

export function getVisitDocumentRoleCode(panel) {
  return resolveVisitDocumentRoleCode(
    panel,
    formatVisitAttendanceRoleCode(panel?.positionTitle || panel?.positionKey || panel?.avenueCode),
  );
}

export function getVisitDocumentTileAriaLabel(block) {
  const name = block?.vacant ? "Vacant" : block?.title || "Role holder";
  const roles = (Array.isArray(block?.panels) ? block.panels : [])
    .map((panel) => panel?.positionTitle || panel?.positionKey)
    .filter(Boolean)
    .join(", ");
  return `${[name, roles, formatVisitDocumentBlockFileCount(block)].filter(Boolean).join(", ")}. Open documents.`;
}

// "CODE · Title"; the code is skipped when it would only repeat the title.
export function formatVisitDocumentRoleLabel(panel) {
  const code = getVisitDocumentRoleCode(panel);
  const title = panel?.positionTitle || panel?.positionKey || "";
  return [code, title].filter(Boolean).join(" · ");
}

export function isVisitDocumentMainPresentation(panel, file) {
  return Boolean(file?.submissionId && panel?.primaryPresentation?.submissionId === file.submissionId);
}

// Main presentation first, then the folder's other files in their order.
export function orderVisitDocumentPanelFiles(panel) {
  const files = Array.isArray(panel?.files) ? panel.files : [];
  const main = files.filter((file) => isVisitDocumentMainPresentation(panel, file));
  return [...main, ...files.filter((file) => !isVisitDocumentMainPresentation(panel, file))];
}

export function getVisitDocumentMainPresentations(block) {
  return (Array.isArray(block?.panels) ? block.panels : [])
    .map((panel) => panel?.primaryPresentation)
    .filter(Boolean);
}

export function getVisitDocumentFileKey(panel, file) {
  return `${panel?.positionKey || ""}:${file?.submissionId || ""}`;
}

// First main presentation, else first previewable file, else first file.
export function pickDefaultVisitDocumentFileKey(block) {
  const entries = (Array.isArray(block?.panels) ? block.panels : [])
    .flatMap((panel) => orderVisitDocumentPanelFiles(panel).map((file) => ({ panel, file })));
  const pick = entries.find(({ panel, file }) => isVisitDocumentMainPresentation(panel, file))
    || entries.find(({ file }) => file.canPreview && file.previewUrl)
    || entries[0];
  return pick ? getVisitDocumentFileKey(pick.panel, pick.file) : "";
}

const DOCUMENT_TYPE_BY_EXTENSION = Object.freeze({
  pdf: "PDF",
  ppt: "PPTX",
  pptx: "PPTX",
  doc: "DOCX",
  docx: "DOCX",
  xls: "XLSX",
  xlsx: "XLSX",
  csv: "XLSX",
  png: "IMG",
  jpg: "IMG",
  jpeg: "IMG",
  gif: "IMG",
  webp: "IMG",
  heic: "IMG",
  svg: "IMG",
});

export function getVisitDocumentFileType(file) {
  const mimeType = text(file?.mimeType, 160).toLowerCase();
  if (mimeType === "application/pdf") return "PDF";
  if (mimeType.startsWith("image/")) return "IMG";
  if (/presentation|powerpoint/.test(mimeType)) return "PPTX";
  if (/spreadsheet|excel|text\/csv/.test(mimeType)) return "XLSX";
  if (/wordprocessing|msword|google-apps\.document/.test(mimeType)) return "DOCX";
  return DOCUMENT_TYPE_BY_EXTENSION[fileExtension(file?.fileName) || fileExtension(file?.title)] || (file?.sourceType === "link" ? "LINK" : "FILE");
}

function normalizeAttendanceStatus(value) {
  const raw = text(value, 40).toLowerCase();
  return ATTENDANCE_STATUSES.has(raw) ? raw : "unknown";
}

function nullablePercentage(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= 100 ? Math.round(number) : null;
}

function attendanceMetricsFromStatuses(statuses) {
  let attendedCount = 0;
  let eligibleCount = 0;
  (Array.isArray(statuses) ? statuses : []).forEach((value) => {
    const status = normalizeAttendanceStatus(value);
    if (status === "present" || status === "late") {
      attendedCount += 1;
      eligibleCount += 1;
    } else if (status === "absent") {
      eligibleCount += 1;
    }
  });
  const attendanceRate = eligibleCount ? Math.round((attendedCount / eligibleCount) * 100) : null;
  return { attendedCount, eligibleCount, attendanceRate };
}

function averageNullablePercentage(items) {
  const rates = (Array.isArray(items) ? items : [])
    .map((item) => nullablePercentage(item?.attendanceRate))
    .filter((rate) => rate !== null);
  if (!rates.length) return null;
  return Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length);
}

function attendanceRateLabel(value) {
  const rate = nullablePercentage(value);
  return rate === null ? "N/A" : `${rate}%`;
}

function isGbmAttendanceColumn(column) {
  return column?.avenueCode === "GBM"
    || (Array.isArray(column?.avenueCodes) && column.avenueCodes.includes("GBM"));
}

function attendanceViewStatuses(view, columnFilter) {
  const columns = (Array.isArray(view?.columns) ? view.columns : []).filter(columnFilter);
  const rows = Array.isArray(view?.rows) ? view.rows : [];
  return rows.flatMap((row) => columns.map((column) => row?.cells?.[column.eventId]));
}

function attendanceTreeNode(attended, eligible) {
  const rate = eligible ? Math.round((attended / eligible) * 100) : null;
  return { attended, eligible, rate, label: rate === null ? "—" : `${rate}%` };
}

function sumAttendanceTreeNodes(...nodes) {
  return attendanceTreeNode(
    nodes.reduce((sum, node) => sum + node.attended, 0),
    nodes.reduce((sum, node) => sum + node.eligible, 0),
  );
}

// Pooled by marks from the row cells, using the same rule as
// attendanceMetricsFromStatuses. District attendance is not included.
export function buildVisitAttendanceTree(attendance) {
  const fromStatuses = (statuses) => {
    const metrics = attendanceMetricsFromStatuses(statuses);
    return attendanceTreeNode(metrics.attendedCount, metrics.eligibleCount);
  };
  const gbm = fromStatuses(attendanceViewStatuses(attendance?.club, isGbmAttendanceColumn));
  const events = fromStatuses(attendanceViewStatuses(attendance?.club, (column) => !isGbmAttendanceColumn(column)));
  const bod = fromStatuses(attendanceViewStatuses(attendance?.bod, () => true));
  const club = sumAttendanceTreeNodes(gbm, events);
  return { overall: sumAttendanceTreeNodes(club, bod), club, bod, gbm, events };
}

function normalizeAttendanceColumn(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const eventId = safeId(raw.eventId, 160);
  const title = text(raw.title, 180);
  if (!eventId || !title) return null;
  const avenueCodes = attendanceColumnAvenueCodes(raw);
  return {
    eventId,
    title,
    date: text(raw.date, 20),
    avenueCode: normalizeAvenueCode(raw.avenueCode) || avenueCodes[0] || text(raw.avenueCode, 40).toUpperCase(),
    avenueCodes,
    avenueName: text(raw.avenueName, 80) || AVENUE_LABELS[avenueCodes[0]] || "",
    attendedCount: count(raw.attendedCount),
    eligibleCount: count(raw.eligibleCount),
    attendanceRate: nullablePercentage(raw.attendanceRate),
    attendanceLabel: attendanceRateLabel(raw.attendanceRate),
  };
}

function normalizeAttendanceRow(raw, columns) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const personId = safeId(raw.personId, 160);
  const name = text(raw.name, 160);
  if (!personId || !name) return null;
  const incomingCells = raw.cells && typeof raw.cells === "object" && !Array.isArray(raw.cells)
    ? raw.cells
    : {};
  const cells = columns.reduce((result, column) => {
    result[column.eventId] = normalizeAttendanceStatus(incomingCells[column.eventId]);
    return result;
  }, {});
  const metrics = attendanceMetricsFromStatuses(Object.values(cells));
  return {
    personId,
    name,
    roleOrPosition: text(raw.roleOrPosition, 120),
    isProspect: raw.isProspect === true || text(raw.roleOrPosition, 120).toLowerCase() === "prospect",
    attendedCount: metrics.attendedCount,
    eligibleCount: metrics.eligibleCount,
    attendanceRate: metrics.attendanceRate,
    attendanceLabel: attendanceRateLabel(metrics.attendanceRate),
    cells,
  };
}

function normalizeAttendanceView(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const columns = Array.isArray(source.columns)
    ? source.columns.map(normalizeAttendanceColumn).filter(Boolean)
    : [];
  const rows = Array.isArray(source.rows)
    ? source.rows.map((row) => normalizeAttendanceRow(row, columns)).filter(Boolean)
    : [];
  const columnsWithMetrics = columns.map((column) => {
    const metrics = attendanceMetricsFromStatuses(rows.map((row) => row.cells[column.eventId]));
    const attendanceRate = nullablePercentage(column.attendanceRate ?? metrics.attendanceRate);
    return {
      ...column,
      attendedCount: column.eligibleCount ? column.attendedCount : metrics.attendedCount,
      eligibleCount: column.eligibleCount || metrics.eligibleCount,
      attendanceRate,
      attendanceLabel: attendanceRateLabel(attendanceRate),
    };
  });
  const overallMetrics = attendanceMetricsFromStatuses(
    rows.flatMap((row) => columnsWithMetrics.map((column) => row.cells[column.eventId])),
  );
  const summary = source.summary && typeof source.summary === "object" ? source.summary : {};
  const averageAttendanceRate = nullablePercentage(summary.averageAttendanceRate ?? overallMetrics.attendanceRate) ?? 0;
  const averageEventAttendanceRate = nullablePercentage(summary.averageEventAttendanceRate)
    ?? averageNullablePercentage(columnsWithMetrics);
  const averageMemberAttendanceRate = nullablePercentage(summary.averageMemberAttendanceRate)
    ?? averageNullablePercentage(rows);
  return {
    summary: {
      totalEvents: count(summary.totalEvents) || columnsWithMetrics.length,
      totalPeople: count(summary.totalPeople) || rows.length,
      averageAttendanceRate,
      averageAttendanceLabel: attendanceRateLabel(averageAttendanceRate),
      averageEventAttendanceRate,
      averageEventAttendanceLabel: attendanceRateLabel(averageEventAttendanceRate),
      averageMemberAttendanceRate,
      averageMemberAttendanceLabel: attendanceRateLabel(averageMemberAttendanceRate),
    },
    columns: columnsWithMetrics,
    rows,
  };
}

// Filter copies only; stored attendance and server row order stay intact.
export function filterVisitAttendance(attendance, includeProspects = false) {
  if (includeProspects) return attendance;
  return Object.fromEntries(VISIT_ATTENDANCE_TABS.map(({ key }) => {
    const view = attendance?.[key] || { columns: [], rows: [] };
    return [key, normalizeAttendanceView({
      columns: view.columns.map(column => ({ ...column, attendedCount: 0, eligibleCount: 0, attendanceRate: null })),
      rows: view.rows.filter(row => !row.isProspect),
    })];
  }));
}

function normalizeAttendance(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  return VISIT_ATTENDANCE_TABS.reduce((attendance, tab) => {
    attendance[tab.key] = normalizeAttendanceView(source[tab.key]);
    return attendance;
  }, {});
}

function normalizeTreasuryType(value) {
  const type = text(value, 20).toLowerCase();
  return TREASURY_TYPES.has(type) ? type : "unknown";
}

function normalizeBankProofOpenUrl(value) {
  const file = normalizeDriveFileOpenUrlFromCandidates([value]);
  if (file) return file;
  const folder = normalizeDriveFolderOpenUrl(value);
  if (folder) return folder;
  try {
    const url = new URL(text(value, 1000));
    if (url.protocol !== "https:" || url.username || url.password) return "";
    if (["drive.google.com", "docs.google.com"].includes(url.hostname)) return "";
    return url.toString();
  } catch {
    return "";
  }
}

function normalizeTreasuryRow(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const transactionId = safeId(raw.transactionId, 180);
  const title = text(raw.title, 180);
  const date = dateOnly(raw.date);
  const amount = rowAmount(raw.amount);
  if (!transactionId || !title || !date || amount === null) return null;
  const billOpenUrl = normalizeDriveFileOpenUrlFromCandidates([
    raw.billDriveFileId,
    raw.billFileId,
    raw.billOpenUrl,
    raw.billUrl,
    raw.driveFileUrl,
    raw.fileUrl,
  ]);
  return {
    transactionId,
    date,
    title,
    description: text(raw.description, 500),
    type: normalizeTreasuryType(raw.type),
    amount,
    category: text(raw.category, 120),
    avenueCode: text(raw.avenueCode, 40).toUpperCase(),
    avenueName: text(raw.avenueName, 80),
    notes: text(raw.notes, 500),
    // Repaid reimbursements are dated by repayment; this is the day the money was spent.
    spentDate: dateOnly(raw.spentDate) !== date ? dateOnly(raw.spentDate) : "",
    billCanOpen: Boolean(billOpenUrl) && raw.billCanOpen !== false,
    billOpenUrl,
    bankProofs: (Array.isArray(raw.bankProofs) ? raw.bankProofs : [])
      .map((proof) => ({ label: text(proof?.label, 180) || "Bank proof", openUrl: normalizeBankProofOpenUrl(proof?.openUrl) }))
      .filter((proof) => proof.openUrl)
      .slice(0, 10),
    eventId: safeId(raw.eventId, 128),
    eventSource: text(raw.eventSource, 40),
    eventName: text(raw.eventName, 180),
    eventDate: dateOnly(raw.eventDate),
    paymentMode: text(raw.paymentMode, 80),
    referenceNumber: text(raw.referenceNumber, 180),
    reimbursementStatus: text(raw.reimbursementStatus, 80),
    // Fines collected from members: shown in the ledgers, kept out of Avenue wise.
    isFine: raw.isFine === true,
  };
}

function summarizeTreasuryRows(rows) {
  const summary = rows.reduce((total, row) => {
    if (row.type === "income") total.income += row.amount;
    if (row.type === "expense") total.expense += row.amount;
    return total;
  }, { income: 0, expense: 0 });
  summary.income = money(summary.income);
  summary.expense = money(summary.expense);
  return {
    income: summary.income,
    expense: summary.expense,
    net: money(summary.income - summary.expense),
    transactionCount: rows.length,
  };
}

function normalizeTreasury(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const rows = Array.isArray(source.rows)
    ? source.rows.map(normalizeTreasuryRow).filter(Boolean)
    : [];
  const derived = summarizeTreasuryRows(rows);
  const summary = source.summary && typeof source.summary === "object" ? source.summary : {};
  return {
    summary: {
      income: money(summary.income ?? derived.income),
      expense: money(summary.expense ?? derived.expense),
      net: money(summary.net ?? derived.net),
      transactionCount: count(summary.transactionCount ?? derived.transactionCount),
    },
    rows,
  };
}

function fineReasonLabel(value) {
  const reason = text(value, 180);
  const key = reason.toLowerCase();
  if (key === "missing_badge") return "Missing badge";
  if (key === "late") return "Late to event/meeting";
  return reason
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function normalizeFineStatus(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const statusText = [
    source.status,
    source.paymentStatus,
    source.fineStatus,
    source.collectionStatus,
    source.paidStatus,
  ].map((value) => text(value, 80).toLowerCase()).filter(Boolean).join(" ");

  if (source.waived === true || /\b(waived|forgiven|cancelled|canceled)\b/.test(statusText)) return "waived";
  if (/\b(pending|unpaid|due|open|outstanding)\b/.test(statusText)) return "pending";
  if (/\b(paid|collected|settled|complete|completed|closed)\b/.test(statusText)) return "paid";
  if (source.paid === true || source.collected === true || source.settled === true || text(source.treasuryEntryId, 128)) return "paid";
  if (source.paid === false || source.collected === false || source.settled === false) return "pending";

  const direct = text(source.status, 20).toLowerCase();
  return FINE_STATUSES.has(direct) ? direct : "unknown";
}

function normalizeFineRow(raw, index = 0) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const amount = rowAmount(raw.amount);
  const date = dateOnly(raw.date || raw.fineDate || raw.eventDate);
  const memberName = text(raw.memberName || raw.member || raw.name, 160);
  const reason = fineReasonLabel(raw.reason || raw.title || raw.description || raw.eventName);
  if (amount === null || !date || !memberName || !reason) return null;
  return {
    fineKey: safeId(raw.fineKey, 180) || `fine-${index + 1}`,
    memberName,
    reason,
    title: text(raw.title || raw.eventName, 180),
    amount,
    status: normalizeFineStatus(raw),
    date,
    notes: text(raw.notes || raw.note || raw.remarks, 500),
    ...fineProof(raw),
  };
}

// Payment screenshot, the same file as the fine's Treasury entry bill.
function fineProof(raw) {
  const proofOpenUrl = normalizeDriveFileOpenUrlFromCandidates([raw.proofOpenUrl]);
  return { proofCanOpen: Boolean(proofOpenUrl) && raw.proofCanOpen !== false, proofOpenUrl };
}

function summarizeFineRows(rows) {
  const summary = rows.reduce((totals, row) => {
    totals.totalAmount += row.amount;
    if (row.status === "paid") {
      totals.paidFines += 1;
      totals.collectedAmount += row.amount;
    } else if (row.status !== "waived") {
      totals.pendingFines += 1;
      totals.pendingAmount += row.amount;
    }
    return totals;
  }, {
    paidFines: 0,
    pendingFines: 0,
    totalAmount: 0,
    collectedAmount: 0,
    pendingAmount: 0,
  });

  return {
    totalFines: rows.length,
    paidFines: summary.paidFines,
    pendingFines: summary.pendingFines,
    totalAmount: money(summary.totalAmount),
    collectedAmount: money(summary.collectedAmount),
    pendingAmount: money(summary.pendingAmount),
  };
}

function normalizeFines(raw) {
  const source = raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
  const rows = Array.isArray(source.rows)
    ? source.rows.map(normalizeFineRow).filter(Boolean)
    : [];
  const derived = summarizeFineRows(rows);
  const summary = source.summary && typeof source.summary === "object" ? source.summary : {};
  return {
    summary: {
      totalFines: count(summary.totalFines ?? derived.totalFines),
      paidFines: count(summary.paidFines ?? derived.paidFines),
      pendingFines: count(summary.pendingFines ?? derived.pendingFines),
      totalAmount: money(summary.totalAmount ?? derived.totalAmount),
      collectedAmount: money(summary.collectedAmount ?? derived.collectedAmount),
      pendingAmount: money(summary.pendingAmount ?? derived.pendingAmount),
    },
    rows,
  };
}

const MAX_LETTERHEAD_EXCHANGES = 100;
const MAX_LETTERHEAD_PARTICIPANTS = 20;

function normalizeLetterheadExchange(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const exchangeId = safeId(raw.exchangeId, 128);
  const exchangeDate = dateOnly(raw.exchangeDate);
  if (!exchangeId || !exchangeDate) return null;
  const externalParticipants = (Array.isArray(raw.externalParticipants) ? raw.externalParticipants : [])
    .flatMap((row) => {
      const clubName = text(row?.clubName, 150);
      const rotaractorName = text(row?.rotaractorName, 120);
      return clubName || rotaractorName ? [{ clubName, rotaractorName, position: text(row?.position, 120) }] : [];
    })
    .slice(0, MAX_LETTERHEAD_PARTICIPANTS);
  const rcphRepresentatives = (Array.isArray(raw.rcphRepresentatives) ? raw.rcphRepresentatives : [])
    .map((name) => text(name, 160))
    .filter(Boolean)
    .slice(0, MAX_LETTERHEAD_PARTICIPANTS);
  const eventName = text(raw.associatedEvent?.name, 180);
  return {
    exchangeId,
    exchangeDate,
    externalParticipants,
    rcphRepresentatives,
    associatedEvent: eventName ? { name: eventName, date: dateOnly(raw.associatedEvent?.date) } : null,
    imageCount: count(raw.imageCount),
  };
}

export function normalizeLetterheadExchanges(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  return value
    .map(normalizeLetterheadExchange)
    .filter((row) => row && !seen.has(row.exchangeId) && seen.add(row.exchangeId))
    .sort((left, right) => right.exchangeDate.localeCompare(left.exchangeDate))
    .slice(0, MAX_LETTERHEAD_EXCHANGES);
}

// Uses the backend summary (it counts beyond the 100-row cap) and falls back
// to counting the rows that arrived.
export function summarizeLetterheadExchanges(rows, rawSummary) {
  const list = Array.isArray(rows) ? rows : [];
  const clubs = new Set();
  list.forEach((row) => row.externalParticipants.forEach((participant) => {
    const key = participant.clubName.toLowerCase();
    if (key) clubs.add(key);
  }));
  const summary = rawSummary && typeof rawSummary === "object" && !Array.isArray(rawSummary) ? rawSummary : {};
  return {
    count: Math.max(count(summary.count), list.length),
    clubCount: Math.max(count(summary.clubCount), clubs.size),
  };
}

const COLLABORATION_ROLES = new Set(["host", "cohost", "collaborator", "participant"]);
const MAX_COLLABORATIONS = 200;
const MAX_COLLABORATION_PARTNERS = 20;

function normalizeCollaborationPartners(value) {
  const seen = new Set();
  return (Array.isArray(value) ? value : [])
    .map((partner) => ({
      name: text(partner?.name, 180).replace(/\s+/g, " "),
      relation: partner?.relation === "host" ? "host" : "collaborator",
    }))
    .filter((partner) => {
      const key = partner.name.toLowerCase();
      if (!partner.name || seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, MAX_COLLABORATION_PARTNERS);
}

function normalizeCollaboration(raw) {
  const date = dateOnly(raw?.date);
  const partners = normalizeCollaborationPartners(raw?.partners);
  if (!date || !partners.length) return null;
  const role = text(raw?.rcphRole, 40).toLowerCase();
  return {
    eventId: safeId(raw?.eventId) || `${date}-${partners[0].name}`,
    name: text(raw?.name, 180) || "Club event",
    date,
    avenueCodes: normalizeAvenueCodes(raw?.avenueCodes),
    rcphRole: COLLABORATION_ROLES.has(role) ? role : "host",
    partners,
  };
}

// Absent on older function versions: the section stays hidden until the backend sends it.
function normalizeCollaborationsSection(source) {
  if (!Array.isArray(source.collaborations)) return null;
  const rows = source.collaborations
    .map(normalizeCollaboration)
    .filter(Boolean)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, MAX_COLLABORATIONS);
  return { rows };
}

function normalizeLetterheadSection(source) {
  if (!Array.isArray(source.letterheadExchanges)) return null;
  const rows = normalizeLetterheadExchanges(source.letterheadExchanges);
  return { rows, summary: summarizeLetterheadExchanges(rows, source.letterheadExchangeSummary) };
}

// "Rtr. Asha Kulkarni | District Zonal Representative" -> { name, role }.
export function parseOfficialDisplayName(value) {
  const line = text(value, 160);
  const divider = line.indexOf("|");
  if (divider < 0) return { name: line, role: "" };
  return { name: line.slice(0, divider).trim(), role: line.slice(divider + 1).trim() };
}

export function finesHasNotes(rows) {
  return (Array.isArray(rows) ? rows : []).some((row) => text(row?.notes, 500));
}

function toPaise(value) {
  const number = Number(value);
  return Number.isFinite(number) ? Math.round(number * 100) : 0;
}

const LEDGER_MONTHS = Object.freeze(["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"]);

// Oldest first, running balance from 0 (receipts - payments), month groups.
export function buildTreasuryLedger(rows) {
  const ordered = (Array.isArray(rows) ? rows : [])
    .filter((row) => row && dateOnly(row.date))
    .map((row, index) => ({ row, index }))
    .sort((left, right) => (
      left.row.date.localeCompare(right.row.date)
      || String(left.row.title || "").localeCompare(String(right.row.title || ""))
      || String(left.row.transactionId || "").localeCompare(String(right.row.transactionId || ""))
      || left.index - right.index
    ))
    .map((entry) => entry.row);
  let balance = 0;
  let receipts = 0;
  let payments = 0;
  const groups = [];
  ordered.forEach((row) => {
    const amount = toPaise(row.amount);
    const receipt = row.type === "income" ? amount : 0;
    const payment = row.type === "expense" ? amount : 0;
    receipts += receipt;
    payments += payment;
    balance += receipt - payment;
    const monthKey = row.date.slice(0, 7);
    let group = groups[groups.length - 1];
    if (!group || group.monthKey !== monthKey) {
      const [year, month] = monthKey.split("-").map(Number);
      group = {
        monthKey,
        label: `${LEDGER_MONTHS[month - 1]} ${year}`,
        rows: [],
      };
      groups.push(group);
    }
    group.rows.push({
      ...row,
      receipt: receipt ? receipt / 100 : null,
      payment: payment ? payment / 100 : null,
      balance: balance / 100,
    });
  });
  return {
    groups,
    entryCount: ordered.length,
    totals: { receipts: receipts / 100, payments: payments / 100, closing: balance / 100 },
  };
}

const LEDGER_AMOUNT_FORMATTER = new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatVisitLedgerAmount(value) {
  return LEDGER_AMOUNT_FORMATTER.format(toPaise(value) / 100);
}

function plural(value, singular, pluralLabel = `${singular}s`) {
  return `${value} ${value === 1 ? singular : pluralLabel}`;
}

function percentShare(part, total) {
  return total > 0 ? Math.round((part / total) * 1000) / 10 : 0;
}

export function buildGlanceStats({ stats, treasury } = {}) {
  const source = stats || normalizeStats(null);
  const male = count(source.maleMembers);
  const female = count(source.femaleMembers);
  const other = count(source.otherGenderMembers);
  const genderTotal = male + female + other;
  const memberSegments = [
    { key: "male", label: "Male", value: male, share: percentShare(male, genderTotal) },
    { key: "female", label: "Female", value: female, share: percentShare(female, genderTotal) },
  ];
  if (other > 0) memberSegments.push({ key: "other", label: "Other", value: other, share: percentShare(other, genderTotal) });

  const avenueRows = (Array.isArray(source.avenueEventCounts) ? source.avenueEventCounts : [])
    .filter((row) => row.avenueCode !== "GBM" && count(row.count) > 0)
    .sort((left, right) => right.count - left.count || left.avenueCode.localeCompare(right.avenueCode));
  const maxAvenueCount = avenueRows.length ? avenueRows[0].count : 0;

  const ledger = buildTreasuryLedger(treasury?.rows);
  const flowTotal = ledger.totals.receipts + ledger.totals.payments;

  return {
    members: {
      total: count(source.totalMembers),
      segments: memberSegments,
      line: [
        `${male} male`,
        `${female} female`,
        ...(other > 0 ? [`${other} other`] : []),
        `ratio ${source.maleFemaleRatio || "N/A"}`,
      ].join(" · "),
    },
    events: {
      total: count(source.totalEvents),
      bars: avenueRows.slice(0, 6).map((row) => ({
        avenueCode: row.avenueCode,
        avenueName: row.avenueName,
        count: row.count,
        share: percentShare(row.count, maxAvenueCount),
      })),
      line: avenueRows.length
        ? `across ${plural(avenueRows.length, "avenue")} · most active: ${avenueRows[0].avenueName || avenueRows[0].avenueCode}`
        : "No avenue-wise events yet",
    },
    treasury: {
      net: ledger.totals.closing,
      negative: ledger.totals.closing < 0,
      income: ledger.totals.receipts,
      expense: ledger.totals.payments,
      entryCount: ledger.entryCount,
      segments: [
        { key: "income", label: "In", value: ledger.totals.receipts, share: percentShare(ledger.totals.receipts, flowTotal) },
        { key: "expense", label: "Out", value: ledger.totals.payments, share: percentShare(ledger.totals.payments, flowTotal) },
      ],
      line: `In ${formatVisitDashboardMoney(ledger.totals.receipts)} · Out ${formatVisitDashboardMoney(ledger.totals.payments)} · ${plural(ledger.entryCount, "entry", "entries")}`,
    },
  };
}

export function visitTypeFromSlug(slug) {
  return VISIT_TYPE_BY_SLUG[text(slug, 80)] || "";
}

export function visitSlugFromType(visitType) {
  return VISIT_SLUG_BY_TYPE[visitType] || "";
}

export function visitDashboardName(visitType) {
  return VISIT_DASHBOARD_NAMES[visitType] || "Visit";
}

// Only the DZR visit is themed; every other visit keeps the shared look.
export function getVisitDashboardTheme(visitType) {
  return visitType === "dzrVisit" ? "carrot" : "";
}

// "DZR Visit Dashboard" -> { lead: "DZR Visit", tail: "Dashboard" }; a title
// that does not end with the word "Dashboard" stays whole.
export function splitVisitDashboardTitle(title) {
  const value = text(title, 160);
  const match = /^(.*\S)\s+(Dashboard)$/.exec(value);
  return match ? { lead: match[1], tail: match[2] } : { lead: value, tail: "" };
}

export function getVisitAttendanceEventsForAvenue(attendance, row) {
  const columns = Array.isArray(attendance?.club?.columns) ? attendance.club.columns : [];
  const avenueCode = normalizeAvenueCode(row?.avenueCode || row?.code || row?.avenue || row?.avenueName);
  const avenueName = avenueNameKey(row?.avenueName);
  const seen = new Set();

  return columns.flatMap((column) => {
    const columnCodes = attendanceColumnAvenueCodes(column);
    const columnName = avenueNameKey(column?.avenueName);
    const matchesAvenue = Boolean(
      (avenueCode && columnCodes.includes(avenueCode))
      || (avenueName && columnName === avenueName),
    );
    if (!matchesAvenue) return [];

    const eventKey = safeId(column.eventId, 160) || text(column.title, 180).toLowerCase();
    if (seen.has(eventKey)) return [];
    seen.add(eventKey);

    return [{
      eventId: column.eventId,
      title: column.title,
      date: formatVisitDashboardDate(column.date) || column.date || "Date unavailable",
      isoDate: column.date,
    }];
  });
}

export function normalizeVisitDashboardData(raw, fallbackVisitType = "") {
  const source = raw && typeof raw === "object" ? raw : {};
  const visitSource = source.visit && typeof source.visit === "object" ? source.visit : {};
  const visitType = normalizeVisitType(visitSource.visitType, fallbackVisitType);
  const visitName = text(visitSource.visitName, 120) || visitDashboardName(visitType);
  const title = text(visitSource.title, 160) || `${visitName} Dashboard`;

  return {
    visit: {
      visitType,
      visitName,
      title,
      officialDisplayNames: normalizeOfficialDisplayNames(visitSource.officialDisplayNames),
      dashboardVisible: visitSource.dashboardVisible === true,
    },
    stats: normalizeStats(source.stats),
    documentPanels: normalizeDocumentPanels(source.documentPanels),
    attendance: normalizeAttendance(source.attendance),
    fines: normalizeFines(source.fines),
    treasury: normalizeTreasury(source.treasury),
    letterhead: normalizeLetterheadSection(source),
    collaborations: normalizeCollaborationsSection(source),
    generatedAt: normalizeGeneratedAt(source.generatedAt),
  };
}

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export function formatVisitDashboardMoney(value) {
  return INR_FORMATTER.format(money(value));
}

export function formatVisitAttendanceName(value) {
  const name = text(value, 160).replace(/\s+/g, " ");
  if (!name) return "";
  if (/^Rtr(?:\.|\b)/i.test(name)) return name.replace(/^Rtr(?:\.|\b)\s*/i, "Rtr. ");
  return `Rtr. ${name}`;
}

export function formatVisitAttendanceRoleCode(value) {
  const raw = text(value, 120).replace(/\s+/g, " ");
  if (!raw) return "Member";
  const wholeKey = roleLookupKey(raw);
  if (ATTENDANCE_ROLE_CODES[wholeKey]) return ATTENDANCE_ROLE_CODES[wholeKey];
  const parts = raw
    .split(/\s*(?:,|;|\/)\s*/)
    .map(compactRolePart)
    .filter(Boolean);
  if (parts.length > 1) return [...new Set(parts)].join(", ");
  return compactRolePart(raw) || raw;
}

export function getVisitDocumentPanelActionLabel(panel) {
  return panel?.canOpen === true && panel.openUrl ? "Open folder" : "";
}

export function formatVisitDashboardFileSize(value) {
  const bytes = normalizeFileSize(value);
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 102.4) / 10} KB`;
  return `${Math.round(bytes / 104857.6) / 10} MB`;
}

export function formatVisitDashboardDateTime(value) {
  const iso = normalizeGeneratedAt(value);
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}

export function formatVisitDashboardDate(value) {
  const date = dateOnly(value);
  if (!date) return "";
  const [year, month, day] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

export function attendanceStatusLabel(value) {
  const labels = {
    present: "Present",
    absent: "Absent",
    late: "Late",
    excused: "Excused",
    na: "NA — granted absence",
    null: "Null — before membership",
    unknown: "Unknown",
  };
  return labels[normalizeAttendanceStatus(value)] || labels.unknown;
}

export function validVisitAttendanceTab(value) {
  return VISIT_ATTENDANCE_TAB_KEYS.has(value) ? value : VISIT_ATTENDANCE_TABS[0].key;
}

export function getVisitDashboardErrorMessage() {
  return "This visit dashboard could not be loaded. Please retry the protected request.";
}
