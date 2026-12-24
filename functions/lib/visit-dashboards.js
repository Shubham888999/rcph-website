'use strict';

const defaultPositionHelpers = require('./positions');
const { createAttendanceHierarchyRanker } = require('./attendance-hierarchy');
const positionHolders = require('./position-holders');
const letterheadExchanges = require('./letterhead-exchanges');
const { formatRotaractorName } = require('./member-name');
const { listVisitLinks, visitLinkDocument } = require('./visit-links');
const { listCustomFolders } = require('./visit-custom-folders');

const VISIT_TYPES = Object.freeze({
  clubAssembly: Object.freeze({
    visitType: 'clubAssembly',
    visitName: 'Club Assembly',
    sortOrder: 1,
  }),
  dzrVisit: Object.freeze({
    visitType: 'dzrVisit',
    visitName: 'DZR Visit',
    sortOrder: 2,
  }),
  drrVisit: Object.freeze({
    visitType: 'drrVisit',
    visitName: 'DRR Visit',
    sortOrder: 3,
  }),
});

const VISIT_TYPE_KEYS = Object.freeze(['clubAssembly', 'dzrVisit', 'drrVisit']);
const VISIT_DASHBOARD_PATHS = Object.freeze({
  clubAssembly: '/visits/club-assembly',
  dzrVisit: '/visits/dzr-visit',
  drrVisit: '/visits/drr-visit',
});
const DISTRICT_OFFICIAL_ROLE = 'districtOfficial';
const VISIT_DASHBOARD_ALL_ACCESS_ROLES = new Set(['admin', 'bod', 'president']);
const VISIT_DASHBOARD_ELIGIBLE_ROLES = new Set([
  ...VISIT_DASHBOARD_ALL_ACCESS_ROLES,
  DISTRICT_OFFICIAL_ROLE,
]);
const AVENUE_LABELS = Object.freeze({
  ISD: 'International Service',
  CMD: 'Community Service',
  CSD: 'Club Service',
  PDD: 'Professional Development',
  RRRO: 'Rotary-Rotaract Relations',
  IRRO: 'Interact-Rotaract Relations',
  PRO: 'Public Relations',
  DEI: 'Diversity, Equity & Inclusion',
  GBM: 'General Body Meeting',
  CLUB: 'Club',
  OTHER: 'Other',
});
const EVENT_AVENUE_ORDER = Object.freeze([
  'ISD',
  'CMD',
  'CSD',
  'PDD',
  'RRRO',
  'IRRO',
  'PRO',
  'DEI',
]);

const EVENT_AVENUE_CODE_SET = new Set(EVENT_AVENUE_ORDER);

const EVENT_AVENUE_ALIASES = Object.freeze({
  isd: 'ISD',
  internationalservice: 'ISD',
  internationalserviceavenue: 'ISD',

  cmd: 'CMD',
  communityservice: 'CMD',
  communityserviceavenue: 'CMD',

  csd: 'CSD',
  clubservice: 'CSD',
  clubserviceavenue: 'CSD',

  pdd: 'PDD',
  professionaldevelopment: 'PDD',
  professionaldevelopmentavenue: 'PDD',

  rrro: 'RRRO',
  rotaryrotaractrelations: 'RRRO',
  rotaryrotaractrelationsofficer: 'RRRO',
  rotaryrotaractrelationsavenue: 'RRRO',

  irro: 'IRRO',
  interactrotaractrelations: 'IRRO',
  interactrotaractrelationsofficer: 'IRRO',
  interactrotaractrelationsavenue: 'IRRO',

  pro: 'PRO',
  publicrelations: 'PRO',
  publicrelationsavenue: 'PRO',

  dei: 'DEI',
  diversityequityandinclusion: 'DEI',
  diversityequityandinclusionavenue: 'DEI',
});
const ATTENDANCE_STATUSES = Object.freeze(['present', 'absent', 'late', 'excused', 'na', 'null', 'unknown']);
const MAX_OFFICIAL_NAMES = 12;
const MAX_OFFICIAL_NAME_LENGTH = 160;
const DRIVE_URL_ORIGIN = 'https://drive.google.com';

function clone(value) {
  if (value == null) return value;
  return JSON.parse(JSON.stringify(value));
}

function makeVisitDashboardError(code, message, details) {
  const err = new Error(message);
  err.httpsCode = code;
  err.code = code;
  err.details = details || {};
  return err;
}

function normalizeText(value, max = 1000) {
  if (value == null) return '';
  return String(value).trim().replace(/\s+/g, ' ').slice(0, max);
}

function normalizeSafeId(value, max = 160) {
  const id = normalizeText(value, max);
  if (!id || /[\\/]/.test(id) || /[\u0000-\u001f\u007f]/.test(id)) return '';
  return id;
}

function normalizeDriveFolderId(value) {
  const id = normalizeText(value, 220);
  return /^[A-Za-z0-9_-]{5,220}$/.test(id) ? id : '';
}

function normalizeDriveFileId(value) {
  const id = normalizeText(value, 220);
  return /^[A-Za-z0-9_-]{5,220}$/.test(id) ? id : '';
}

function driveFolderIdFromUrl(value) {
  const raw = normalizeText(value, 1000);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || url.hostname !== 'drive.google.com') return '';
    const segments = url.pathname.split('/').filter(Boolean);
    const folderSegmentIndex = segments.indexOf('folders');
    if (folderSegmentIndex >= 0) {
      return normalizeDriveFolderId(segments[folderSegmentIndex + 1]);
    }
    if (segments.length === 1 && segments[0] === 'open') {
      return normalizeDriveFolderId(url.searchParams.get('id'));
    }
  } catch {
    return '';
  }
  return '';
}

function driveFolderOpenUrl(raw) {
  const driveFolderId = normalizeDriveFolderId(raw?.driveFolderId)
    || driveFolderIdFromUrl(raw?.folderUrl || raw?.driveFolderUrl);
  return driveFolderId ? `${DRIVE_URL_ORIGIN}/drive/folders/${encodeURIComponent(driveFolderId)}` : '';
}

function driveFileIdFromUrl(value) {
  const raw = normalizeText(value, 1000);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:') return '';
    const segments = url.pathname.split('/').filter(Boolean);
    if (url.hostname === 'drive.google.com') {
      const fileSegmentIndex = segments.indexOf('file');
      if (fileSegmentIndex >= 0 && segments[fileSegmentIndex + 1] === 'd') {
        return normalizeDriveFileId(segments[fileSegmentIndex + 2]);
      }
      if (segments.length === 1 && segments[0] === 'open') {
        return normalizeDriveFileId(url.searchParams.get('id'));
      }
    }
    if (
      url.hostname === 'docs.google.com'
      && ['document', 'spreadsheets', 'presentation'].includes(segments[0])
      && segments[1] === 'd'
    ) {
      return normalizeDriveFileId(segments[2]);
    }
  } catch {
    return '';
  }
  return '';
}

function driveFileIdFromCandidates(values) {
  for (const value of Array.isArray(values) ? values : []) {
    const driveFileId = normalizeDriveFileId(value) || driveFileIdFromUrl(value);
    if (driveFileId) return driveFileId;
  }
  return '';
}

function driveFileOpenUrl(raw) {
  const driveFileId = driveFileIdFromCandidates([
    raw?.billDriveFileId,
    raw?.billFileId,
    raw?.driveFileId,
    raw?.billUrl,
    raw?.billDriveFileUrl,
    raw?.driveFileUrl,
    raw?.fileUrl,
    raw?.openUrl,
    raw?.previewUrl,
    raw?.webViewLink,
  ]);
  return driveFileId ? `${DRIVE_URL_ORIGIN}/file/d/${encodeURIComponent(driveFileId)}/view` : '';
}

function driveFilePreviewUrl(raw) {
  const driveFileId = driveFileIdFromCandidates([
    raw?.driveFileId,
    raw?.fileDriveId,
    raw?.googleDriveFileId,
    raw?.fileId,
    raw?.driveFileUrl,
    raw?.fileUrl,
    raw?.openUrl,
    raw?.previewUrl,
    raw?.webViewLink,
  ]);
  return driveFileId ? `${DRIVE_URL_ORIGIN}/file/d/${encodeURIComponent(driveFileId)}/preview` : '';
}

function validDate(value) {
  const raw = normalizeText(value, 20);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return false;
  const [year, month, day] = raw.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function dateOnly(value) {
  const raw = normalizeText(value, 20);
  return validDate(raw) ? raw : '';
}

function timestampToIso(value) {
  if (!value) return '';
  if (typeof value === 'string') {
    const millis = Date.parse(value);
    return Number.isFinite(millis) ? new Date(millis).toISOString() : '';
  }
  if (typeof value === 'number') {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString() : '';
  }
  if (typeof value.toDate === 'function') {
    const date = value.toDate();
    return date && Number.isFinite(date.getTime()) ? date.toISOString() : '';
  }
  if (typeof value.seconds === 'number') {
    const millis = (value.seconds * 1000) + Math.floor(Number(value.nanoseconds || 0) / 1000000);
    const date = new Date(millis);
    return Number.isFinite(date.getTime()) ? date.toISOString() : '';
  }
  return '';
}

function money(value) {
  const amount = Number(value);
  return Number.isFinite(amount) && amount > 0 ? Math.round(amount * 100) / 100 : null;
}

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

const PREVIEWABLE_DOCUMENT_MIME_TYPES = new Set([
  'application/pdf',

  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',

  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',

  'text/csv',

  'application/vnd.google-apps.document',
  'application/vnd.google-apps.spreadsheet',
  'application/vnd.google-apps.presentation',
]);

const PREVIEWABLE_DOCUMENT_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'csv',
]);

const PRIMARY_PRESENTATION_MIME_TYPES = new Set([
  'application/pdf',

  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',

  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',

  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',

  'text/csv',

  'application/vnd.google-apps.document',
  'application/vnd.google-apps.spreadsheet',
  'application/vnd.google-apps.presentation',
]);

const PRIMARY_PRESENTATION_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'csv',
]);

function fileExtension(value) {
  const match = normalizeText(value, 220).toLowerCase().match(/\.([a-z0-9]{1,12})$/);
  return match ? match[1] : '';
}

function isPreviewableDocument(source, fileName = '') {
  const mimeType = normalizeText(source?.mimeType, 160).toLowerCase();
  if (PREVIEWABLE_DOCUMENT_MIME_TYPES.has(mimeType)) return true;
  return PREVIEWABLE_DOCUMENT_EXTENSIONS.has(fileExtension(fileName || source?.fileName || source?.originalFileName));
}

function isPrimaryPresentationDocument(source, fileName = '') {
  const mimeType = normalizeText(source?.mimeType, 160).toLowerCase();
  if (PRIMARY_PRESENTATION_MIME_TYPES.has(mimeType)) return true;
  return PRIMARY_PRESENTATION_EXTENSIONS.has(fileExtension(fileName || source?.fileName || source?.originalFileName));
}

function normalizeVisitType(value) {
  const visitType = String(value || '').trim();
  if (!VISIT_TYPES[visitType]) {
    throw makeVisitDashboardError('invalid-argument', 'Unknown visit type.', { visitType });
  }
  return visitType;
}

function normalizeVisitDashboardRole(value) {
  const role = String(value || '').trim();
  if (role.toLowerCase().replace(/[\s_-]+/g, '') === 'districtofficial') {
    return DISTRICT_OFFICIAL_ROLE;
  }
  return role.toLowerCase();
}

function visitNameForType(value) {
  return VISIT_TYPES[normalizeVisitType(value)].visitName;
}

function createEmptyVisitDashboardAccess() {
  return {
    canAccessVisitDashboards: false,
    visitDashboardAccess: VISIT_TYPE_KEYS.reduce((access, visitType) => {
      access[visitType] = false;
      return access;
    }, {}),
    visitDashboardEntries: [],
  };
}

function visitPositionDocId(visitTypeValue, positionKeyValue, positionHelpers = defaultPositionHelpers) {
  const visitType = normalizeVisitType(visitTypeValue);
  const positionKey = positionHelpers.normalizePositionKey(positionKeyValue);
  if (!positionKey) {
    throw makeVisitDashboardError('invalid-argument', 'Unknown position key.', { positionKey: positionKeyValue });
  }
  return `${visitType}_${positionKey}`;
}

function buildVisitDashboardDefaultConfig(visitTypeValue) {
  const visitType = normalizeVisitType(visitTypeValue);
  return {
    visitType,
    visitName: VISIT_TYPES[visitType].visitName,
    enabled: false,
    signupOpen: false,
    dashboardVisible: false,
    officialDisplayNames: [],
    visiblePositionKeys: [],
    allowDistrictOfficials: false,
    updatedAt: null,
    updatedBy: '',
  };
}

function normalizeOfficialDisplayNames(value) {
  const input = Array.isArray(value) ? value : [];
  const names = [];
  const seen = new Set();
  for (const item of input) {
    const name = normalizeText(item, MAX_OFFICIAL_NAME_LENGTH);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    names.push(name);
    if (names.length >= MAX_OFFICIAL_NAMES) break;
  }
  return names;
}

function normalizeVisiblePositionKeys(value, positionHelpers = defaultPositionHelpers) {
  const input = Array.isArray(value) ? value : [];
  const normalized = positionHelpers.normalizePositionKeys(input);
  if (normalized.unknownValues.length) {
    throw makeVisitDashboardError('invalid-argument', 'visiblePositionKeys contains unknown position values.', {
      unknownValues: normalized.unknownValues.slice(),
    });
  }
  return normalized.positionKeys.slice();
}

function shapeVisitDashboardConfig(raw, visitTypeValue, positionHelpers = defaultPositionHelpers) {
  const visitType = normalizeVisitType(raw?.visitType || visitTypeValue);
  if (visitTypeValue && visitType !== normalizeVisitType(visitTypeValue)) {
    throw makeVisitDashboardError('failed-precondition', 'Visit dashboard config document has a mismatched visit type.');
  }
  return {
    ...buildVisitDashboardDefaultConfig(visitType),
    enabled: raw?.enabled === true,
    signupOpen: raw?.signupOpen === true,
    dashboardVisible: raw?.dashboardVisible === true,
    officialDisplayNames: normalizeOfficialDisplayNames(raw?.officialDisplayNames),
    visiblePositionKeys: normalizeVisiblePositionKeys(raw?.visiblePositionKeys, positionHelpers),
    allowDistrictOfficials: raw?.allowDistrictOfficials === true,
    updatedAt: raw?.updatedAt || null,
    updatedBy: normalizeText(raw?.updatedBy, 128),
  };
}

function normalizeVisitAccessOverride(roleData) {
  const hasOverride = Boolean(
    roleData
      && typeof roleData === 'object'
      && Object.prototype.hasOwnProperty.call(roleData, 'visitAccess')
  );
  const raw = hasOverride && roleData.visitAccess && typeof roleData.visitAccess === 'object' && !Array.isArray(roleData.visitAccess)
    ? roleData.visitAccess
    : {};
  const access = VISIT_TYPE_KEYS.reduce((result, visitType) => {
    result[visitType] = raw[visitType] === true;
    return result;
  }, {});
  return { hasOverride, access };
}

function shapeVisitDashboardEntry(config) {
  const visitType = normalizeVisitType(config?.visitType);
  return {
    visitType,
    visitName: normalizeText(config?.visitName, 120) || visitNameForType(visitType),
    path: VISIT_DASHBOARD_PATHS[visitType],
  };
}

function buildVisitDashboardAccess(configs, options = {}) {
  const role = normalizeVisitDashboardRole(options.role);
  const result = createEmptyVisitDashboardAccess();
  if (!VISIT_DASHBOARD_ELIGIBLE_ROLES.has(role)) return result;

  const inputConfigs = Array.isArray(configs) ? configs : [];
  const configsByType = new Map(inputConfigs.map((config) => {
    try {
      const visitType = normalizeVisitType(config?.visitType);
      return [visitType, config];
    } catch {
      return ['', null];
    }
  }).filter(([visitType]) => visitType));
  const override = normalizeVisitAccessOverride(options.roleData);

  for (const visitType of VISIT_TYPE_KEYS) {
    const config = shapeVisitDashboardConfig(configsByType.get(visitType) || null, visitType);
    if (config.enabled !== true || config.dashboardVisible !== true) continue;

    const allowed = VISIT_DASHBOARD_ALL_ACCESS_ROLES.has(role)
      || (role === DISTRICT_OFFICIAL_ROLE
        && (override.hasOverride ? override.access[visitType] === true : config.allowDistrictOfficials === true));

    if (!allowed) continue;
    result.visitDashboardAccess[visitType] = true;
    result.visitDashboardEntries.push(shapeVisitDashboardEntry(config));
  }

  result.canAccessVisitDashboards = result.visitDashboardEntries.length > 0;
  return result;
}

function isApprovedActiveVisitDashboardAccount(userData, roleData) {
  return Boolean(
    userData
      && typeof userData === 'object'
      && String(userData.status || '').toLowerCase() === 'approved'
      && userData.active !== false
      && roleData
      && typeof roleData === 'object'
      && String(roleData.status || 'approved').toLowerCase() === 'approved'
  );
}

function normalizeGender(value) {
  const raw = normalizeText(value, 80).toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!raw) return 'unknown';
  if (['female', 'f', 'woman', 'girl'].includes(raw)) return 'female';
  if (['male', 'm', 'man', 'boy'].includes(raw)) return 'male';
  if (['other', 'non binary', 'nonbinary', 'self described', 'self-described', 'self describe'].includes(raw)) return 'other';
  if (raw.includes('prefer not') || raw.includes('undisclosed')) return 'unknown';
  return 'unknown';
}

function recordData(record) {
  if (record?.data && typeof record.data === 'object') return record.data;
  return record && typeof record === 'object' ? record : {};
}

function recordId(record) {
  const source = recordData(record);
  return normalizeSafeId(record?.id || source.id || source.uid || source.userId, 160);
}

function nestedObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function genderValueFromSource(source) {
  const profile = nestedObject(source.profile);
  const memberProfile = nestedObject(source.memberProfile);
  const profileData = nestedObject(source.profileData);
  return [
    source.gender,
    source.memberGender,
    source.profileGender,
    source.genderIdentity,
    source.sex,
    profile.gender,
    profile.memberGender,
    profile.profileGender,
    profile.genderIdentity,
    profile.sex,
    memberProfile.gender,
    memberProfile.memberGender,
    memberProfile.profileGender,
    memberProfile.genderIdentity,
    memberProfile.sex,
    profileData.gender,
    profileData.memberGender,
    profileData.profileGender,
    profileData.genderIdentity,
    profileData.sex,
  ].find(value => normalizeText(value, 80)) || '';
}

function indexUserProfiles(rawUsers) {
  const usersById = new Map();
  (Array.isArray(rawUsers) ? rawUsers : []).forEach((record) => {
    const source = recordData(record);
    const ids = [
      recordId(record),
      source.uid,
      source.userId,
      source.linkedUserUid,
      source.linkedProfileUid,
    ].map(value => normalizeSafeId(value, 160)).filter(Boolean);
    ids.forEach(id => usersById.set(id, source));
  });
  return usersById;
}

function userIdsForMember(record) {
  const source = recordData(record);
  const profile = nestedObject(source.profile);
  const memberProfile = nestedObject(source.memberProfile);
  return [
    source.userId,
    source.uid,
    source.linkedUserUid,
    source.linkedProfileUid,
    source.profileUid,
    source.profileUserId,
    profile.userId,
    profile.uid,
    memberProfile.userId,
    memberProfile.uid,
    recordId(record),
  ].map(value => normalizeSafeId(value, 160)).filter(Boolean);
}

function genderForMember(record, usersById) {
  const source = recordData(record);
  const direct = normalizeGender(genderValueFromSource(source));
  if (direct !== 'unknown') return direct;
  for (const userId of userIdsForMember(record)) {
    const user = usersById.get(userId);
    if (!user) continue;
    const linked = normalizeGender(genderValueFromSource(user));
    if (linked !== 'unknown') return linked;
  }
  return direct;
}

function greatestCommonDivisor(a, b) {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) {
    const next = x % y;
    x = y;
    y = next;
  }
  return x || 1;
}

function maleFemaleRatio(male, female) {
  if (!male || !female) return 'N/A';
  const divisor = greatestCommonDivisor(male, female);
  return `${male / divisor}:${female / divisor}`;
}

function summarizeMembers(rawMembers, rawUsers = []) {
  const members = Array.isArray(rawMembers) ? rawMembers : [];
  const usersById = indexUserProfiles(rawUsers);
  const activeMembers = members.filter(member => {
    const source = recordData(member);
    return source && source.active !== false;
  });
  const counts = {
    totalMembers: activeMembers.length,
    maleMembers: 0,
    femaleMembers: 0,
    otherGenderMembers: 0,
    unknownGenderMembers: 0,
  };
  activeMembers.forEach((member) => {
    const gender = genderForMember(member, usersById);
    if (gender === 'male') counts.maleMembers += 1;
    else if (gender === 'female') counts.femaleMembers += 1;
    else if (gender === 'other') counts.otherGenderMembers += 1;
    else counts.unknownGenderMembers += 1;
  });
  return {
    ...counts,
    maleFemaleRatio: maleFemaleRatio(counts.maleMembers, counts.femaleMembers),
  };
}

function normalizeAvenueLookupKey(value) {
  return normalizeText(value, 120)
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '');
}

function normalizeEventAvenueCode(value) {
  const raw = normalizeText(value, 120);
  if (!raw) return '';

  const directCode = raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');

  if (EVENT_AVENUE_CODE_SET.has(directCode)) {
    return directCode;
  }

  return EVENT_AVENUE_ALIASES[normalizeAvenueLookupKey(raw)] || '';
}

function normalizeAvenuesForSummary(value) {
  const selected = new Set();

  const collect = (item) => {
    if (Array.isArray(item)) {
      item.forEach(collect);
      return;
    }

    if (item && typeof item === 'object') {
      collect([
        item.avenueCode,
        item.code,
        item.avenue,
        item.avenueName,
        item.name,
        item.label,
        item.value,
      ]);
      return;
    }

    const raw = normalizeText(item, 240);
    if (!raw) return;

    const directCode = normalizeEventAvenueCode(raw);

    if (directCode) {
      selected.add(directCode);
      return;
    }

    raw
      .split(/\s*(?:,|;|\/|\||\+|\band\b)\s*/i)
      .forEach((part) => {
        const code = normalizeEventAvenueCode(part);
        if (code) selected.add(code);
      });
  };

  collect(value);

  return EVENT_AVENUE_ORDER.filter(
    avenueCode => selected.has(avenueCode)
  );
}

function resolveEventAvenueCodes(event) {
  return normalizeAvenuesForSummary([
    event?.avenueCodes,
    event?.associatedAvenueCodes,
    event?.associatedAvenues,
    event?.avenues,
    event?.avenue,
    event?.avenueCode,
    event?.avenueName,
  ]);
}

function avenueNameForCode(avenueCode) {
  const code = normalizeText(avenueCode, 60);
  return AVENUE_LABELS[code.toUpperCase()] || code || 'Other';
}

function firstAvenueCode(value, fallback = '') {
  const source = Array.isArray(value) ? value[0] : value;
  return normalizeText(source || fallback, 40).toUpperCase();
}

function isDashboardClubEvent(event) {
  return Boolean(
    event
      && event.archived !== true
      && String(event.visibility || 'public').toLowerCase() !== 'internal'
      && String(event.type || 'clubEvent') === 'clubEvent'
  );
}

function summarizeEvents(rawEvents) {
  const events = (Array.isArray(rawEvents) ? rawEvents : []).filter(isDashboardClubEvent);
  const avenueCounts = new Map();
  events.forEach((event) => {
resolveEventAvenueCodes(event).forEach((avenueCode) => {
  avenueCounts.set(
    avenueCode,
    (avenueCounts.get(avenueCode) || 0) + 1
  );
});
  });
  return {
    totalEvents: events.length,
    avenueEventCounts: Array.from(avenueCounts.entries())
      .map(([avenueCode, count]) => ({
        avenueCode,
        avenueName: avenueNameForCode(avenueCode),
        count,
      }))
      .sort((a, b) => b.count - a.count || a.avenueCode.localeCompare(b.avenueCode)),
  };
}

function normalizeTreasuryType(value) {
  const type = normalizeText(value, 20).toLowerCase();
  if (type === 'income' || type === 'expense') return type;
  return 'unknown';
}

function isActiveTreasuryRecord(row) {
  const status = normalizeText(row?.status, 40).toLowerCase();
  const visibility = normalizeText(row?.visibility, 40).toLowerCase();
  return Boolean(
    row
      && row.archived !== true
      && row.deleted !== true
      && row.isDeleted !== true
      && row.active !== false
      && row.isActive !== false
      && row.internal !== true
      && row.private !== true
      && status !== 'archived'
      && status !== 'deleted'
      && status !== 'internal'
      && status !== 'private'
      && visibility !== 'internal'
      && visibility !== 'private'
  );
}

const REIMBURSEMENT_DONE_STATUSES = new Set(['done', 'reimbursed', 'fully reimbursed', 'complete', 'completed']);

// A reimbursement marked Done is listed on the day the club repaid the member, as on
// the bank statement (same rule as treasuryLedgerDate in the Admin Treasury page).
// Everything else, including Pending reimbursements, keeps its own date.
function treasuryLedgerDate(source) {
  const date = dateOnly(source.date);
  const status = normalizeText(source.reimbursementStatus || source.reimburse, 80).toLowerCase();
  if (normalizeTreasuryType(source.type) !== 'expense' || !REIMBURSEMENT_DONE_STATUSES.has(status)) return date;
  return dateOnly(source.reimbursementDate) || date;
}

// Only display links leave this boundary; uploader IDs, account IDs and audit
// metadata on proofs are deliberately excluded from the visit payload.
function bankProofOpenUrl(proof) {
  const canonicalFile = driveFileOpenUrl(proof);
  if (canonicalFile) return canonicalFile;
  const canonicalFolder = driveFolderOpenUrl({ folderUrl: proof?.fileUrl });
  if (canonicalFolder) return canonicalFolder;
  try {
    const url = new URL(normalizeText(proof?.fileUrl, 1000));
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    // Malformed Google Drive URLs must not bypass canonical Drive link checks.
    if (['drive.google.com', 'docs.google.com'].includes(url.hostname)) return '';
    return url.toString();
  } catch {
    return '';
  }
}

function shapeTreasuryBankProofs(source) {
  return (Array.isArray(source.bankProofs) ? source.bankProofs : [])
    .map(proof => ({
      label: normalizeText(proof?.fileName, 180) || 'Bank proof',
      openUrl: bankProofOpenUrl(proof),
    }))
    .filter(proof => proof.openUrl)
    .slice(0, 10);
}

function treasuryAvenueCode(value) {
  const first = Array.isArray(value) ? value[0] : value;
  const shortCodes = { PD: 'PDD', CS: 'CSD', IS: 'ISD', CM: 'CMD' };
  return normalizeEventAvenueCode(first) || shortCodes[normalizeText(first, 40).toUpperCase()]
    || firstAvenueCode(first, 'OTHER');
}

// The same marks Treasury uses to link an entry to a fine (see isFineLinkedTreasury in the rules).
function isFineTreasuryRecord(source) {
  return Boolean(
    normalizeText(source?.fineId, 128)
    || normalizeText(source?.linkedFineId, 128)
    || normalizeText(source?.treasuryEntryId, 128)
    || normalizeText(source?.source, 40).toLowerCase() === 'fine'
  );
}

function shapeTreasuryRow(doc, index = 0, eventLookup = new Map()) {
  const source = doc?.data && typeof doc.data === 'object'
    ? doc.data
    : (doc && typeof doc === 'object' ? doc : {});
  if (!isActiveTreasuryRecord(source)) return null;
  const amount = money(source.amount);
  const date = treasuryLedgerDate(source);
  const spentDate = dateOnly(source.date);
  const transactionId = normalizeSafeId(source.transactionId || source.id || doc?.id || `treasury-${index + 1}`, 180);
  const title = normalizeText(source.title || source.name || source.purpose || source.linkedEventName || 'Untitled transaction', 180);
  if (!transactionId || amount === null || !date || !title) return null;
  const avenueCode = treasuryAvenueCode(source.avenue || source.avenues);
  const billOpenUrl = driveFileOpenUrl(source);
  const eventId = normalizeSafeId(source.eventId, 128);
  const eventSource = ['events', 'bodMeetings', 'districtEvents'].includes(source.eventSource) ? source.eventSource : '';
  const linkedEvent = eventLookup.get(`${eventSource}:${eventId}`);
  return {
    transactionId,
    date,
    title,
    description: normalizeText(source.description || source.desc || source.purpose || source.linkedEventName, 500),
    type: normalizeTreasuryType(source.type),
    amount,
    category: normalizeText(source.category || source.classification, 120),
    avenueCode,
    avenueName: avenueNameForCode(avenueCode),
    notes: normalizeText(source.notes || source.note || source.remarks, 500),
    spentDate: spentDate && spentDate !== date ? spentDate : '',
    billCanOpen: Boolean(billOpenUrl),
    billOpenUrl,
    bankProofs: shapeTreasuryBankProofs(source),
    eventId,
    eventSource,
    eventName: normalizeText(linkedEvent?.name || linkedEvent?.title || source.eventName, 180),
    eventDate: dateOnly(linkedEvent?.date || source.eventDate),
    paymentMode: normalizeText(source.paymentMode, 80),
    referenceNumber: normalizeText(source.referenceNumber, 180),
    reimbursementStatus: normalizeText(source.reimbursementStatus || source.reimburse, 80),
    // Fines collected from members are not avenue money, so the dashboard keeps them out of Avenue wise.
    isFine: isFineTreasuryRecord(source),
  };
}

function buildVisitDashboardTreasury(rawTreasury, eventCollections = {}) {
  const eventLookup = new Map();
  for (const source of ['events', 'bodMeetings', 'districtEvents']) {
    (eventCollections[source] || []).forEach(doc => {
      eventLookup.set(`${source}:${recordId(doc)}`, recordData(doc));
    });
  }
  const rows = (Array.isArray(rawTreasury) ? rawTreasury : [])
    .map((doc, index) => shapeTreasuryRow(doc, index, eventLookup))
    .filter(Boolean)
    .sort((a, b) => (
      b.date.localeCompare(a.date)
      || a.title.localeCompare(b.title)
      || a.transactionId.localeCompare(b.transactionId)
    ));
  let income = 0;
  let expense = 0;
  rows.forEach((row) => {
    if (row.type === 'income') income += row.amount;
    if (row.type === 'expense') expense += row.amount;
  });
  income = roundMoney(income);
  expense = roundMoney(expense);
  return {
    summary: {
      income,
      expense,
      net: roundMoney(income - expense),
      transactionCount: rows.length,
    },
    rows,
  };
}

function isActiveFineRecord(row) {
  const status = normalizeText(row?.status, 40).toLowerCase();
  const visibility = normalizeText(row?.visibility, 40).toLowerCase();
  return Boolean(
    row
      && row.archived !== true
      && row.deleted !== true
      && row.isDeleted !== true
      && row.active !== false
      && row.isActive !== false
      && row.internal !== true
      && row.private !== true
      && status !== 'archived'
      && status !== 'deleted'
      && status !== 'internal'
      && status !== 'private'
      && visibility !== 'internal'
      && visibility !== 'private'
  );
}

function fineReasonLabel(value) {
  const reason = normalizeText(value, 180);
  const key = reason.toLowerCase();
  if (key === 'missing_badge') return 'Missing badge';
  if (key === 'late') return 'Late to event/meeting';
  return reason
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/\b[a-z]/g, letter => letter.toUpperCase());
}

function normalizeFineStatus(row) {
  const source = row && typeof row === 'object' ? row : {};
  const statusText = [
    source.status,
    source.paymentStatus,
    source.fineStatus,
    source.collectionStatus,
    source.paidStatus,
  ].map(value => normalizeText(value, 80).toLowerCase()).filter(Boolean).join(' ');

  if (source.waived === true || /\b(waived|forgiven|cancelled|canceled)\b/.test(statusText)) return 'waived';
  if (/\b(pending|unpaid|due|open|outstanding)\b/.test(statusText)) return 'pending';
  if (/\b(paid|collected|settled|complete|completed|closed)\b/.test(statusText)) return 'paid';
  if (source.paid === true || source.collected === true || source.settled === true || normalizeText(source.treasuryEntryId, 128)) return 'paid';
  if (source.paid === false || source.collected === false || source.settled === false) return 'pending';
  return 'unknown';
}

function shapeFineRow(doc) {
  const source = doc?.data && typeof doc.data === 'object'
    ? doc.data
    : (doc && typeof doc === 'object' ? doc : {});
  if (!isActiveFineRecord(source)) return null;
  const amount = money(source.amount);
  const date = dateOnly(source.date || source.fineDate || source.eventDate);
  const memberName = normalizeText(source.memberName || source.member || source.name, 160);
  const reason = fineReasonLabel(source.reason || source.title || source.description || source.eventName);
  if (amount === null || !date || !memberName || !reason) return null;
  // Payment proof is saved on the Fine and its Treasury entry together (setFineProof).
  const proofOpenUrl = driveFileOpenUrl(source);
  return {
    memberName,
    reason,
    title: normalizeText(source.title || source.eventName, 180),
    amount,
    status: normalizeFineStatus(source),
    date,
    notes: normalizeText(source.dashboardNotes || source.visitDashboardNotes || source.publicNotes, 500),
    proofCanOpen: Boolean(proofOpenUrl),
    proofOpenUrl,
  };
}

function buildVisitDashboardFines(rawFines) {
  const sortedRows = (Array.isArray(rawFines) ? rawFines : [])
    .map((doc, index) => {
      const row = shapeFineRow(doc);
      return row ? { ...row, _sortIndex: index } : null;
    })
    .filter(Boolean)
    .sort((a, b) => (
      b.date.localeCompare(a.date)
      || a.memberName.localeCompare(b.memberName)
      || a.reason.localeCompare(b.reason)
      || a._sortIndex - b._sortIndex
    ));
  const rows = sortedRows.map((row, index) => {
    const { _sortIndex, ...clean } = row;
    return {
      fineKey: `fine-${index + 1}`,
      ...clean,
    };
  });
  let paidFines = 0;
  let pendingFines = 0;
  let totalAmount = 0;
  let collectedAmount = 0;
  let pendingAmount = 0;
  rows.forEach((row) => {
    totalAmount += row.amount;
    if (row.status === 'paid') {
      paidFines += 1;
      collectedAmount += row.amount;
    } else if (row.status !== 'waived') {
      pendingFines += 1;
      pendingAmount += row.amount;
    }
  });
  return {
    summary: {
      totalFines: rows.length,
      paidFines,
      pendingFines,
      totalAmount: roundMoney(totalAmount),
      collectedAmount: roundMoney(collectedAmount),
      pendingAmount: roundMoney(pendingAmount),
    },
    rows,
  };
}

function summarizeTreasury(rawTreasury) {
  const summary = buildVisitDashboardTreasury(rawTreasury).summary;
  return {
    treasuryIncome: summary.income,
    treasuryExpense: summary.expense,
    treasuryNet: summary.net,
  };
}

function buildVisitDashboardStats({ members, users, events, treasury }) {
  return {
    ...summarizeMembers(members, users),
    ...summarizeEvents(events),
    ...summarizeTreasury(treasury),
  };
}

function positionMetadataForKey(positionKey, folder, positionHelpers = defaultPositionHelpers) {
  const definition = typeof positionHelpers.getPositionDefinition === 'function'
    ? positionHelpers.getPositionDefinition(positionKey)
    : null;
  const positionTitle = normalizeText(folder?.positionTitle, 180)
    || normalizeText(definition?.displayTitle, 180)
    || positionKey;
  const avenueCode = normalizeText(folder?.avenueCode, 40)
    || normalizeText(definition?.avenueCode, 40);
  return {
    positionTitle,
    avenueCode,
    avenueName: avenueNameForCode(avenueCode),
  };
}

function isVisibleDocumentSubmission(submission, visitType, visiblePositionKeys) {
  const status = normalizeText(submission?.status || 'active', 40).toLowerCase();
  return Boolean(
    submission
      && submission.visitType === visitType
      && visiblePositionKeys.has(submission.positionKey)
      && status === 'active'
      && submission.active !== false
      && submission.archived !== true
      && submission.deleted !== true
      && submission.removed !== true
      && submission.rejected !== true
  );
}

function shapeDocumentFile(doc) {
  const source = doc?.data && typeof doc.data === 'object' ? doc.data : {};
  const submissionId = normalizeSafeId(source.submissionId || doc?.id, 160);
  const fileName = normalizeText(source.originalFileName || source.fileName, 180);
  const title = normalizeText(source.title || fileName || 'Untitled document', 180);
  if (!submissionId || !title) return null;
  const size = Number(source.sizeBytes || source.fileSize || 0);
  const fileLinkSource = {
    ...source,
    driveFileId: source.driveFileId || source.fileDriveId || source.googleDriveFileId || source.fileId,
    driveFileUrl: source.driveFileUrl || source.fileUrl || source.openUrl || source.previewUrl || source.webViewLink,
  };
  const openUrl = driveFileOpenUrl(fileLinkSource);
  const previewUrl = isPreviewableDocument(source, fileName)
    ? driveFilePreviewUrl(fileLinkSource)
    : '';
  const documentCategory = normalizeText(source.documentCategory, 40);
  return {
    submissionId,
    title,
    fileName,
    mimeType: normalizeText(source.mimeType, 120).toLowerCase(),
    fileSize: Number.isFinite(size) && size > 0 ? Math.round(size) : 0,
    uploadedAt: timestampToIso(source.createdAt || source.uploadedAt || source.updatedAt),
    uploadedByName: normalizeText(source.uploadedByName, 160),
    status: 'active',
    canOpen: Boolean(openUrl),
    openUrl,
    canPreview: Boolean(previewUrl),
    previewUrl,
    ...(/^(?:inward|outward|inward-register|outward-register|custom-[a-f0-9]{8})$/.test(documentCategory) ? { documentCategory } : {}),
  };
}

function buildDocumentPanels({ config, positionDocs, submissionDocs, holdersByPosition = null, positionHelpers = defaultPositionHelpers }) {
  const visiblePositionKeys = Array.isArray(config?.visiblePositionKeys) ? config.visiblePositionKeys.slice() : [];
  if (!visiblePositionKeys.length) return [];

  const positionMap = new Map();
  (Array.isArray(positionDocs) ? positionDocs : []).forEach((doc) => {
    try {
      const option = shapeFolderOption({ folderId: doc.id, ...(doc.data || {}) }, doc.id, { includeOpenUrl: true });
      if (option?.visitType === config.visitType && visiblePositionKeys.includes(option.positionKey)) {
        positionMap.set(option.positionKey, option);
      }
    } catch {
      // Bad folder metadata should not break the whole read-only dashboard.
    }
  });

  const visibleSet = new Set(visiblePositionKeys);
  const filesByPosition = new Map(visiblePositionKeys.map(key => [key, []]));
  (Array.isArray(submissionDocs) ? submissionDocs : []).forEach((doc) => {
    const data = doc?.data || {};
    if (!isVisibleDocumentSubmission(data, config.visitType, visibleSet)) return;
    const file = shapeDocumentFile(doc);
    if (!file) return;
    filesByPosition.get(data.positionKey)?.push(file);
  });

  return visiblePositionKeys.map((positionKey) => {
    const folder = positionMap.get(positionKey) || null;
    const metadata = positionMetadataForKey(positionKey, folder, positionHelpers);
    const primaryPresentationSubmissionId = normalizeSafeId(folder?.primaryPresentationSubmissionId, 160);
    const files = (filesByPosition.get(positionKey) || [])
      .sort((a, b) => String(b.uploadedAt).localeCompare(String(a.uploadedAt)) || a.title.localeCompare(b.title));
    const selectedPrimary = primaryPresentationSubmissionId
      ? files.find(file => (
        file.submissionId === primaryPresentationSubmissionId
        && file.canPreview === true
        && Boolean(file.previewUrl)
        && isPrimaryPresentationDocument(file, file.fileName)
      )) || null
      : null;
    return {
      positionKey,
      positionTitle: metadata.positionTitle,
      avenueCode: metadata.avenueCode,
      avenueName: metadata.avenueName,
      folderLabel: metadata.positionTitle,
      fileCount: files.length + listVisitLinks(folder).length,
      canOpen: folder?.canOpen === true,
      openUrl: folder?.openUrl || '',
      primaryPresentation: selectedPrimary || null,
      supportsDocumentCategories: ['secretary', 'joint-secretary', 'co-secretary'].includes(positionKey),
      customFolders: folder?.customFolders || [],
      files: [...files, ...listVisitLinks(folder).map(visitLinkDocument)],
      holders: positionHolders.holdersForPosition(holdersByPosition, positionKey),
    };
  });
}

function normalizeAttendanceStatus(value) {
  if (value === true) return 'present';
  if (value === false) return 'absent';
  const raw = normalizeText(value, 40).toLowerCase().replace(/[\s_-]+/g, '-');
  if (['present', 'p', 'yes', 'y', 'true'].includes(raw)) return 'present';
  if (['absent', 'a', 'no', 'n', 'false'].includes(raw)) return 'absent';
  if (raw === 'null' || raw === '∅') return 'null';
  if (['na', 'n/a', 'not-applicable'].includes(raw)) return 'na';
  if (['late', 'l'].includes(raw)) return 'late';
  if (['excused', 'excuse', 'excused-absence'].includes(raw)) return 'excused';
  return 'unknown';
}

function attendanceColumnFromDoc(doc, fallbackAvenueCode = '') {
  const source = doc?.data && typeof doc.data === 'object'
    ? doc.data
    : {};

  const eventId = normalizeSafeId(
    source.id || doc?.id,
    160
  );

  if (!eventId) return null;

  const title = normalizeText(
    source.name || source.title || source.meetingTitle,
    180
  ) || 'Untitled record';

  const avenueCodes = resolveEventAvenueCodes(source);

  const avenueCode = avenueCodes[0]
    || firstAvenueCode(
      source.avenue || source.avenues,
      fallbackAvenueCode
    );

  return {
    eventId,
    title,
    date: dateOnly(source.date || source.eventStart),
    avenueCode,
    avenueCodes,
    avenueName: avenueNameForCode(avenueCode),
  };
}

function attendanceRateFromCounts(attendedCount, eligibleCount) {
  return eligibleCount ? Math.round((attendedCount / eligibleCount) * 100) : null;
}

function attendanceMetricsFromStatuses(statuses) {
  let attendedCount = 0;
  let eligibleCount = 0;
  (Array.isArray(statuses) ? statuses : []).forEach((value) => {
    const status = ATTENDANCE_STATUSES.includes(value) ? value : 'unknown';
    if (status === 'present' || status === 'late') {
      attendedCount += 1;
      eligibleCount += 1;
    } else if (status === 'absent') {
      eligibleCount += 1;
    }
  });
  return {
    attendedCount,
    eligibleCount,
    attendanceRate: attendanceRateFromCounts(attendedCount, eligibleCount),
  };
}

function averageAttendanceRate(items) {
  const rates = (Array.isArray(items) ? items : [])
    .map(item => item?.attendanceRate)
    .filter(rate => Number.isFinite(rate));
  if (!rates.length) return null;
  return Math.round(rates.reduce((sum, rate) => sum + rate, 0) / rates.length);
}

function activePersonDocs(docs) {
  return (Array.isArray(docs) ? docs : [])
    .filter(doc => doc?.data && doc.data.active !== false);
}

function attendanceLookupIds(doc) {
  const source = doc?.data && typeof doc.data === 'object' ? doc.data : {};
  return [
    source.userId,
    source.uid,
    source.linkedUserUid,
    source.linkedProfileUid,
    doc?.id,
  ].map(value => normalizeSafeId(value, 160)).filter(Boolean);
}

function personName(source, fallback) {
  return normalizeText(source.name || source.displayName || source.fullName, 160) || fallback;
}

function attendanceRowsFromPeople({ peopleDocs, attendanceDocs, columns, fallbackRoleOrPosition, personPrefix, rankPerson }) {
  const attendanceById = new Map(
    (Array.isArray(attendanceDocs) ? attendanceDocs : [])
      .map(doc => [normalizeSafeId(doc.id, 160), doc?.data || {}])
      .filter(([id]) => id)
  );

  return activePersonDocs(peopleDocs)
      .map((doc, index) => {
      const source = doc.data || {};
      const attendance = attendanceLookupIds(doc)
        .map(id => attendanceById.get(id))
        .find(Boolean) || {};
      const cells = columns.reduce((result, column) => {
        result[column.eventId] = normalizeAttendanceStatus(attendance[column.eventId]);
        return result;
      }, {});
      const metrics = attendanceMetricsFromStatuses(Object.values(cells));
      const hierarchy = rankPerson(doc);
      return { rank: hierarchy.rank, row: {
        personId: `${personPrefix}-${index + 1}`,
        isProspect: hierarchy.isProspect,
        name: personName(source, `Person ${index + 1}`),
        roleOrPosition: normalizeText(source.position || source.clubPosition || source.role || source.memberType, 120)
          || fallbackRoleOrPosition,
        attendedCount: metrics.attendedCount,
        eligibleCount: metrics.eligibleCount,
        attendanceRate: metrics.attendanceRate,
        cells,
      } };
    })
    .sort((a, b) => a.rank - b.rank || a.row.name.localeCompare(b.row.name, undefined, { sensitivity: 'base' }) || a.row.personId.localeCompare(b.row.personId))
    .map(item => item.row);
}

function summarizeAttendanceView(columns, rows) {
  const overall = attendanceMetricsFromStatuses(
    rows.flatMap(row => columns.map(column => row.cells?.[column.eventId] || 'unknown'))
  );
  return {
    totalEvents: columns.length,
    totalPeople: rows.length,
    averageAttendanceRate: overall.attendanceRate ?? 0,
    averageEventAttendanceRate: averageAttendanceRate(columns),
    averageMemberAttendanceRate: averageAttendanceRate(rows),
  };
}

function buildAttendanceView({ eventDocs, peopleDocs, attendanceDocs, fallbackAvenueCode, fallbackRoleOrPosition, personPrefix, eventFilter, rankPerson }) {
  const baseColumns = (Array.isArray(eventDocs) ? eventDocs : [])
    .filter(doc => doc?.data && doc.data.archived !== true && (!eventFilter || eventFilter(doc.data)))
    .map(doc => attendanceColumnFromDoc(doc, fallbackAvenueCode))
    .filter(Boolean)
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')) || a.title.localeCompare(b.title) || a.eventId.localeCompare(b.eventId));
  const rows = attendanceRowsFromPeople({
    peopleDocs,
    attendanceDocs,
    columns: baseColumns,
    rankPerson,
    fallbackRoleOrPosition,
    personPrefix,
  });
  const columns = baseColumns.map((column) => {
    const metrics = attendanceMetricsFromStatuses(rows.map(row => row.cells?.[column.eventId] || 'unknown'));
    return {
      ...column,
      attendedCount: metrics.attendedCount,
      eligibleCount: metrics.eligibleCount,
      attendanceRate: metrics.attendanceRate,
    };
  });
  return {
    summary: summarizeAttendanceView(columns, rows),
    columns,
    rows,
  };
}

function buildVisitDashboardAttendance({ members, users = [], events, attendance, bodMembers, bodMeetings, bodAttendance, districtEvents, districtAttendance }) {
  const rankPerson = createAttendanceHierarchyRanker({ users, bodMembers });
  return {
    club: buildAttendanceView({
      eventDocs: events,
      peopleDocs: members,
      attendanceDocs: attendance,
      fallbackAvenueCode: 'CLUB',
      fallbackRoleOrPosition: 'Member',
      personPrefix: 'club',
      rankPerson,
      eventFilter: isDashboardClubEvent,
    }),
    bod: buildAttendanceView({
      eventDocs: bodMeetings,
      peopleDocs: bodMembers,
      attendanceDocs: bodAttendance,
      fallbackAvenueCode: 'BOD',
      fallbackRoleOrPosition: 'BOD',
      personPrefix: 'bod',
      rankPerson,
    }),
    district: buildAttendanceView({
      eventDocs: districtEvents,
      peopleDocs: members,
      attendanceDocs: districtAttendance,
      fallbackAvenueCode: 'DISTRICT',
      fallbackRoleOrPosition: 'Member',
      personPrefix: 'district',
      rankPerson,
    }),
  };
}

function validateConfigUpdate(input, positionHelpers = defaultPositionHelpers) {
  const visitType = normalizeVisitType(input?.visitType);
  const updates = { visitType };

  if (Object.prototype.hasOwnProperty.call(input || {}, 'enabled')) {
    if (typeof input.enabled !== 'boolean') {
      throw makeVisitDashboardError('invalid-argument', 'enabled must be boolean.');
    }
    updates.enabled = input.enabled;
  }
  if (Object.prototype.hasOwnProperty.call(input || {}, 'signupOpen')) {
    if (typeof input.signupOpen !== 'boolean') {
      throw makeVisitDashboardError('invalid-argument', 'signupOpen must be boolean.');
    }
    updates.signupOpen = input.signupOpen;
  }
  if (Object.prototype.hasOwnProperty.call(input || {}, 'dashboardVisible')) {
    if (typeof input.dashboardVisible !== 'boolean') {
      throw makeVisitDashboardError('invalid-argument', 'dashboardVisible must be boolean.');
    }
    updates.dashboardVisible = input.dashboardVisible;
  }
  if (Object.prototype.hasOwnProperty.call(input || {}, 'allowDistrictOfficials')) {
    if (typeof input.allowDistrictOfficials !== 'boolean') {
      throw makeVisitDashboardError('invalid-argument', 'allowDistrictOfficials must be boolean.');
    }
    updates.allowDistrictOfficials = input.allowDistrictOfficials;
  }
  if (Object.prototype.hasOwnProperty.call(input || {}, 'officialDisplayNames')) {
    updates.officialDisplayNames = normalizeOfficialDisplayNames(input.officialDisplayNames);
  }
  if (Object.prototype.hasOwnProperty.call(input || {}, 'visiblePositionKeys')) {
    updates.visiblePositionKeys = normalizeVisiblePositionKeys(input.visiblePositionKeys, positionHelpers);
  }

  if (Object.keys(updates).length <= 1) {
    throw makeVisitDashboardError('invalid-argument', 'At least one mutable configuration field is required.');
  }
  return updates;
}

function shapeFolderOption(raw, fallbackId = '', options = {}) {
  if (!raw || typeof raw !== 'object') return null;
  const visitType = normalizeVisitType(raw.visitType);
  const positionKey = normalizeText(raw.positionKey, 80);
  if (!positionKey) return null;
  const option = {
    folderId: normalizeText(raw.folderId || fallbackId, 180),
    visitType,
    positionKey,
    positionTitle: normalizeText(raw.positionTitle, 180) || positionKey,
    avenueCode: normalizeText(raw.avenueCode, 40),
    enabled: raw.enabled !== false,
    submissionOpen: raw.submissionOpen !== false,
    locked: raw.locked === true,
    activeFileCount: Math.max(0, Number(raw.activeFileCount) || 0),
    primaryPresentationSubmissionId: normalizeSafeId(raw.primaryPresentationSubmissionId, 160),
  };
  if (options.includeOpenUrl === true) {
    option.documentLinks = listVisitLinks(raw);
    option.customFolders = listCustomFolders(raw).slice(0, 40).map(({ key, name, parentKey }) => ({ key, name: normalizeText(name, 80), parentKey }));
    const openUrl = driveFolderOpenUrl(raw);
    option.canOpen = Boolean(openUrl);
    option.openUrl = openUrl;
  }
  return option;
}

const MAX_DASHBOARD_LETTERHEAD_EXCHANGES = 100;
const MAX_DASHBOARD_COLLABORATIONS = 200;
const MAX_COLLABORATION_PARTNERS = 20;
const COLLABORATION_RCPH_ROLES = new Set(['host', 'cohost', 'collaborator', 'participant']);
// RCPH's own name in free text ("Rotaract Club of Pune Heritage", "RCPH") is never a partner.
const RCPH_CLUB_NAME_PATTERN = /\bpune\s+heritage\b|^\s*rcph\s*$/i;

// Rotary year (RIY) runs 1 July - 30 June; dates are IST calendar days.
function currentRotaryYearRange(nowValue = new Date()) {
  const today = letterheadExchanges.istDateString(nowValue);
  const year = Number(today.slice(0, 4));
  const startYear = Number(today.slice(5, 7)) >= 7 ? year : year - 1;
  return { start: `${startYear}-07-01`, end: `${startYear + 1}-06-30` };
}

function shapeDashboardLetterheadExchange(doc) {
  const exchange = letterheadExchanges.normalizeStoredExchange(doc?.id, doc?.data || {});
  const exchangeId = normalizeSafeId(exchange.id, 128);
  const exchangeDate = dateOnly(exchange.exchangeDate);
  if (!exchangeId || !exchangeDate || exchange.status !== 'active') return null;
  return {
    exchangeId,
    exchangeDate,
    externalParticipants: exchange.externalParticipants.map(row => ({
      clubName: row.clubName,
      rotaractorName: row.rotaractorName,
      position: row.position,
    })),
    rcphRepresentatives: exchange.rcphRepresentatives
      .map(row => formatRotaractorName(row.name, true))
      .filter(Boolean),
    associatedEvent: exchange.associatedEvent && (exchange.associatedEvent.name || exchange.associatedEvent.label)
      ? {
        name: exchange.associatedEvent.name || exchange.associatedEvent.label,
        date: dateOnly(exchange.associatedEvent.date) || '',
      }
      : null,
    imageCount: Math.max(0, Number(exchange.imageCount) || 0),
  };
}

function buildVisitDashboardLetterheadExchanges(docs, range) {
  const rows = (Array.isArray(docs) ? docs : [])
    .map(shapeDashboardLetterheadExchange)
    .filter(row => row && (!range || (row.exchangeDate >= range.start && row.exchangeDate <= range.end)))
    .sort((a, b) => b.exchangeDate.localeCompare(a.exchangeDate) || a.exchangeId.localeCompare(b.exchangeId));
  const clubs = new Set();
  rows.forEach(row => row.externalParticipants.forEach((participant) => {
    const key = normalizeText(participant.clubName, 150).toLowerCase();
    if (key) clubs.add(key);
  }));
  return {
    letterheadExchanges: rows.slice(0, MAX_DASHBOARD_LETTERHEAD_EXCHANGES),
    letterheadExchangeSummary: { count: rows.length, clubCount: clubs.size },
  };
}

function normalizeCollaborationRole(value) {
  const cleaned = normalizeText(value, 40).toLowerCase();
  return COLLABORATION_RCPH_ROLES.has(cleaned) ? cleaned : 'host';
}

function collaborationPartnerName(value) {
  const raw = typeof value === 'string' ? value : value?.name;
  return normalizeText(raw, 180).replace(/\s+/g, ' ');
}

// One club event that RCPH ran with, or joined at, another club. Only event facts and
// partner club names leave the server; collaboration notes and people stay private.
function shapeDashboardCollaboration(record) {
  const event = recordData(record);
  if (!isDashboardClubEvent(event)) return null;
  const date = dateOnly(event.date || event.eventStart);
  if (!date) return null;

  const rcphRole = normalizeCollaborationRole(event.rcphRole);
  const partners = [];
  const seen = new Set();
  const addPartner = (value, relation) => {
    const name = collaborationPartnerName(value);
    const key = name.toLowerCase();
    if (!name || seen.has(key) || RCPH_CLUB_NAME_PATTERN.test(name)) return;
    seen.add(key);
    partners.push({ name, relation });
  };

  // When RCPH did not host, the host club is a partner too.
  if (rcphRole !== 'host') addPartner(event.hostClub, 'host');
  (Array.isArray(event.collaborators) ? event.collaborators : [])
    .forEach(item => addPartner(item, 'collaborator'));
  if (!partners.length) return null;

  return {
    eventId: recordId(record),
    name: normalizeText(event.name || event.title, 180),
    date,
    avenueCodes: resolveEventAvenueCodes(event),
    rcphRole,
    partners: partners.slice(0, MAX_COLLABORATION_PARTNERS),
  };
}

function buildVisitDashboardCollaborations(docs, range) {
  const rows = (Array.isArray(docs) ? docs : [])
    .map(shapeDashboardCollaboration)
    .filter(row => row && (!range || (row.date >= range.start && row.date <= range.end)))
    .sort((a, b) => b.date.localeCompare(a.date) || a.eventId.localeCompare(b.eventId));
  const clubs = new Set();
  rows.forEach(row => row.partners.forEach(partner => clubs.add(partner.name.toLowerCase())));
  return {
    collaborations: rows.slice(0, MAX_DASHBOARD_COLLABORATIONS),
    collaborationSummary: { eventCount: rows.length, clubCount: clubs.size },
  };
}

function safeDiff(oldData, updates) {
  return Object.keys(updates).reduce((diff, field) => {
    const oldValue = oldData ? oldData[field] : undefined;
    const newValue = updates[field];
    if (JSON.stringify(oldValue ?? null) !== JSON.stringify(newValue ?? null)) {
      diff[field] = { oldValue: oldValue ?? null, newValue };
    }
    return diff;
  }, {});
}

function createFirestoreVisitDashboardAdapter(db, admin) {
  const FieldValue = admin.firestore.FieldValue;
  return {
    serverTimestamp() {
      return FieldValue.serverTimestamp();
    },
    async getDoc(collection, id) {
      const snap = await db.collection(collection).doc(id).get();
      return { exists: snap.exists, id: snap.id, data: snap.exists ? (snap.data() || {}) : null };
    },
    async setDoc(collection, id, data, options) {
      await db.collection(collection).doc(id).set(data, options || {});
      return { ok: true };
    },
    async addDoc(collection, data) {
      const ref = await db.collection(collection).add(data);
      return { id: ref.id };
    },
    async listVisitPositionDocs(visitType) {
      const snap = await db.collection('visitSubmissionPositions')
        .where('visitType', '==', visitType)
        .get();
      return snap.docs.map(doc => ({ id: doc.id, data: doc.data() || {} }));
    },
    async listDocs(collection) {
      const snap = await db.collection(collection).get();
      return snap.docs.map(doc => ({ id: doc.id, data: doc.data() || {} }));
    },
    async queryActivePositionAssignments() {
      const snap = await db.collection('bodPositionAssignments').where('active', '==', true).get();
      return snap.docs.map(doc => ({ id: doc.id, data: doc.data() || {} }));
    },
    async queryLetterheadExchangesSince(startDate) {
      const snap = await db.collection(letterheadExchanges.LETTERHEAD_EXCHANGES_COLLECTION)
        .where('exchangeDate', '>=', startDate)
        .get();
      return snap.docs.map(doc => ({ id: doc.id, data: doc.data() || {} }));
    },
    async queryActiveSubmissionsForPositions(visitType, positionKeys) {
      const uniqueKeys = Array.from(new Set((Array.isArray(positionKeys) ? positionKeys : []).filter(Boolean)));
      if (!uniqueKeys.length) return [];
      const results = new Map();
      for (const positionKey of uniqueKeys) {
        const snap = await db.collection('visitSubmissions')
          .where('visitType', '==', visitType)
          .where('positionKey', '==', positionKey)
          .where('status', '==', 'active')
          .get();
        snap.docs.forEach(doc => results.set(doc.id, { id: doc.id, data: doc.data() || {} }));
      }
      return Array.from(results.values());
    },
  };
}

function createMemoryVisitDashboardAdapter(initialData) {
  const store = clone(initialData || {});
  const writes = [];
  let autoId = 1;

  function ensureCollection(collection) {
    if (!store[collection]) store[collection] = {};
    return store[collection];
  }

  return {
    store,
    writes,
    serverTimestamp() {
      return 'SERVER_TIMESTAMP';
    },
    async getDoc(collection, id) {
      const docs = store[collection] || {};
      const data = docs[id];
      return { exists: Boolean(data), id, data: data ? clone(data) : null };
    },
    async setDoc(collection, id, data, options) {
      const docs = ensureCollection(collection);
      docs[id] = options?.merge ? { ...(docs[id] || {}), ...clone(data) } : clone(data);
      writes.push({ type: 'set', collection, id, options: options || {}, data: clone(data) });
      return { ok: true };
    },
    async addDoc(collection, data) {
      const id = `audit-${autoId++}`;
      ensureCollection(collection)[id] = clone(data);
      writes.push({ type: 'add', collection, id, data: clone(data) });
      return { id };
    },
    async listVisitPositionDocs(visitType) {
      const docs = store.visitSubmissionPositions || {};
      return Object.keys(docs)
        .filter(id => docs[id]?.visitType === visitType)
        .map(id => ({ id, data: clone(docs[id]) }));
    },
    async listDocs(collection) {
      const docs = store[collection] || {};
      return Object.keys(docs).map(id => ({ id, data: clone(docs[id]) }));
    },
    async queryActivePositionAssignments() {
      const docs = store.bodPositionAssignments || {};
      return Object.keys(docs)
        .filter(id => docs[id]?.active === true)
        .map(id => ({ id, data: clone(docs[id]) }));
    },
    async queryLetterheadExchangesSince(startDate) {
      const docs = store.letterheadExchanges || {};
      return Object.keys(docs)
        .filter(id => String(docs[id]?.exchangeDate || '') >= startDate)
        .map(id => ({ id, data: clone(docs[id]) }));
    },
    async queryActiveSubmissionsForPositions(visitType, positionKeys) {
      const allowed = new Set((Array.isArray(positionKeys) ? positionKeys : []).filter(Boolean));
      if (!allowed.size) return [];
      const docs = store.visitSubmissions || {};
      return Object.keys(docs)
        .filter((id) => {
          const doc = docs[id] || {};
          return doc.visitType === visitType
            && doc.status === 'active'
            && allowed.has(doc.positionKey);
        })
        .map(id => ({ id, data: clone(docs[id]) }));
    },
  };
}

function createVisitDashboardService(options = {}) {
  const adapter = options.adapter || createFirestoreVisitDashboardAdapter(options.db, options.admin);
  const positionHelpers = options.positionHelpers || defaultPositionHelpers;
  const assertAdmin = typeof options.assertAdmin === 'function' ? options.assertAdmin : async () => ({ role: 'admin' });
  const now = typeof options.now === 'function' ? options.now : () => new Date();

  async function loadConfig(visitTypeInput) {
    const visitType = normalizeVisitType(visitTypeInput);
    const snap = await adapter.getDoc('visitDashboardConfig', visitType);
    return shapeVisitDashboardConfig(snap.exists ? snap.data : null, visitType, positionHelpers);
  }

  async function getConfigs(uid) {
    await assertAdmin(uid);
    const configs = [];
    for (const visitType of VISIT_TYPE_KEYS) {
      configs.push(await loadConfig(visitType));
    }
    return { ok: true, configs };
  }

  async function getSignupAvailability() {
    const visits = [];
    for (const visitType of VISIT_TYPE_KEYS) {
      const config = await loadConfig(visitType);
      if (config.enabled === true && config.signupOpen === true) {
        visits.push({ visitType, visitName: config.visitName });
      }
    }
    return { ok: true, available: visits.length > 0, visits };
  }

  async function getAccessForRole(options = {}) {
    const configs = [];
    for (const visitType of VISIT_TYPE_KEYS) {
      configs.push(await loadConfig(visitType));
    }
    return buildVisitDashboardAccess(configs, options);
  }

  async function getFolderOptions(uid, visitTypeInput) {
    await assertAdmin(uid);
    const visitType = normalizeVisitType(visitTypeInput);
    const docs = await adapter.listVisitPositionDocs(visitType);
    const folders = docs
      .map(doc => shapeFolderOption({ folderId: doc.id, ...(doc.data || {}) }, doc.id))
      .filter(Boolean)
      .sort((a, b) => a.positionTitle.localeCompare(b.positionTitle) || a.positionKey.localeCompare(b.positionKey));
    return {
      ok: true,
      visitType,
      visitName: visitNameForType(visitType),
      folders,
    };
  }

  async function getDashboardData(options = {}) {
    const visitType = normalizeVisitType(options.visitType);
    const role = normalizeVisitDashboardRole(options.role);
    const roleData = options.roleData && typeof options.roleData === 'object' ? options.roleData : null;
    const userData = options.userData && typeof options.userData === 'object' ? options.userData : null;
    if (!options.uid || !isApprovedActiveVisitDashboardAccount(userData, roleData)) {
      throw makeVisitDashboardError('permission-denied', 'Approved visit dashboard access required.');
    }
    const config = await loadConfig(visitType);
    const access = buildVisitDashboardAccess([config], { role, roleData });
    if (access.visitDashboardAccess[visitType] !== true) {
      throw makeVisitDashboardError('permission-denied', 'Visit dashboard access required.');
    }
    const visiblePositionKeys = config.visiblePositionKeys.slice();
    const rotaryYear = currentRotaryYearRange(now());
    const [
      members,
      users,
      events,
      fines,
      treasury,
      visitPositionDocs,
      submissionDocs,
      attendance,
      bodMembers,
      bodMeetings,
      bodAttendance,
      districtEvents,
      districtAttendance,
      activeAssignments,
      letterheadExchangeDocs,
    ] = await Promise.all([
      adapter.listDocs('members'),
      adapter.listDocs('users'),
      adapter.listDocs('events'),
      adapter.listDocs('fines'),
      adapter.listDocs('treasury'),
      visiblePositionKeys.length ? adapter.listVisitPositionDocs(visitType) : Promise.resolve([]),
      visiblePositionKeys.length ? adapter.queryActiveSubmissionsForPositions(visitType, visiblePositionKeys) : Promise.resolve([]),
      adapter.listDocs('attendance'),
      adapter.listDocs('bodMembers'),
      adapter.listDocs('bodMeetings'),
      adapter.listDocs('bodAttendance'),
      adapter.listDocs('districtEvents'),
      adapter.listDocs('districtAttendance'),
      visiblePositionKeys.length ? adapter.queryActivePositionAssignments() : Promise.resolve([]),
      adapter.queryLetterheadExchangesSince(rotaryYear.start),
    ]);
    const visitName = normalizeText(config.visitName, 120) || visitNameForType(visitType);
    return {
      visit: {
        visitType,
        visitName,
        title: `${visitName} Dashboard`,
        officialDisplayNames: config.officialDisplayNames.slice(),
        dashboardVisible: true,
      },
      stats: buildVisitDashboardStats({
        members,
        users,
        events: events.map(doc => doc.data || {}),
        treasury: treasury.map(doc => doc.data || {}),
      }),
      documentPanels: buildDocumentPanels({
        config,
        positionDocs: visitPositionDocs,
        submissionDocs,
        holdersByPosition: positionHolders.buildActivePositionHolders({
          assignments: activeAssignments,
          users,
          bodMembers,
          positionHelpers,
        }),
        positionHelpers,
      }),
      attendance: buildVisitDashboardAttendance({
        members,
        users,
        events,
        attendance,
        bodMembers,
        bodMeetings,
        bodAttendance,
        districtEvents,
        districtAttendance,
      }),
      fines: buildVisitDashboardFines(fines),
      treasury: buildVisitDashboardTreasury(treasury, { events, bodMeetings, districtEvents }),
      ...buildVisitDashboardLetterheadExchanges(letterheadExchangeDocs, rotaryYear),
      ...buildVisitDashboardCollaborations(events, rotaryYear),
      generatedAt: new Date().toISOString(),
    };
  }

  async function validateVisiblePositionKeysForVisit(visitTypeInput, positionKeys) {
    const visitType = normalizeVisitType(visitTypeInput);
    const keys = normalizeVisiblePositionKeys(positionKeys, positionHelpers);
    if (!keys.length) return [];
    const docs = await adapter.listVisitPositionDocs(visitType);
    if (!docs.length) return keys;
    const available = new Set(docs.map(doc => normalizeText(doc.data?.positionKey, 80)).filter(Boolean));
    const missing = keys.filter(key => !available.has(key));
    if (missing.length) {
      throw makeVisitDashboardError('failed-precondition', 'visiblePositionKeys includes positions unavailable for this visit.', {
        visitType,
        missingPositionKeys: missing,
      });
    }
    return keys;
  }

  async function updateConfig(uid, input) {
    await assertAdmin(uid);
    const updates = validateConfigUpdate(input || {}, positionHelpers);
    if (Object.prototype.hasOwnProperty.call(updates, 'visiblePositionKeys')) {
      updates.visiblePositionKeys = await validateVisiblePositionKeysForVisit(updates.visitType, updates.visiblePositionKeys);
    }
    const existing = await loadConfig(updates.visitType);
    const nextLogical = shapeVisitDashboardConfig({ ...existing, ...updates }, updates.visitType, positionHelpers);
    const diff = safeDiff(existing, nextLogical);
    let next = nextLogical;
    if (Object.keys(diff).length) {
      const now = adapter.serverTimestamp();
      next = shapeVisitDashboardConfig({
        ...nextLogical,
        updatedAt: now,
        updatedBy: normalizeText(uid, 128),
      }, updates.visitType, positionHelpers);
      await adapter.setDoc('visitDashboardConfig', updates.visitType, {
        visitType: next.visitType,
        enabled: next.enabled,
        signupOpen: next.signupOpen,
        dashboardVisible: next.dashboardVisible,
        officialDisplayNames: next.officialDisplayNames,
        visiblePositionKeys: next.visiblePositionKeys,
        allowDistrictOfficials: next.allowDistrictOfficials,
        updatedAt: now,
        updatedBy: normalizeText(uid, 128),
      }, { merge: true });
      await adapter.addDoc('visitDashboardAudit', {
        action: 'visitDashboardConfigUpdated',
        actorUid: normalizeText(uid, 128),
        visitType: next.visitType,
        changedFields: Object.keys(diff),
        changes: diff,
        createdAt: now,
      });
    }
    return { ok: true, config: next, changedFields: Object.keys(diff) };
  }

  return {
    loadConfig,
    emptyAccess: createEmptyVisitDashboardAccess,
    getConfigs,
    getSignupAvailability,
    getAccessForRole,
    getFolderOptions,
    getDashboardData,
    updateConfig,
    validateVisiblePositionKeysForVisit,
  };
}

module.exports = {
  VISIT_TYPES,
  VISIT_TYPE_KEYS,
  VISIT_DASHBOARD_PATHS,
  buildVisitDashboardAccess,
  buildVisitDashboardAttendance,
  buildDocumentPanels,
  buildVisitDashboardCollaborations,
  buildVisitDashboardFines,
  buildVisitDashboardLetterheadExchanges,
  buildVisitDashboardTreasury,
  buildVisitDashboardStats,
  buildVisitDashboardDefaultConfig,
  createEmptyVisitDashboardAccess,
  createFirestoreVisitDashboardAdapter,
  createMemoryVisitDashboardAdapter,
  createVisitDashboardService,
  currentRotaryYearRange,
  isPrimaryPresentationDocument,
  makeVisitDashboardError,
normalizeOfficialDisplayNames,
normalizeVisiblePositionKeys,
normalizeVisitType,
resolveEventAvenueCodes,
  shapeVisitDashboardConfig,
  summarizeEvents,
  summarizeMembers,
  summarizeTreasury,
  validateConfigUpdate,
};
