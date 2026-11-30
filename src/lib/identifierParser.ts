import {
  COMPANY_TYPE_TYPO_HINTS,
  EARLIEST_COMPANY_YEAR,
  MCA_COMPANY_TYPES,
  MCA_STATES,
  STATE_TYPO_HINTS,
  describeNicCode,
} from './mcaRegistry';
import type { NicDecoded } from './mcaRegistry';

export type EntityKind = 'Company' | 'LLP' | 'Unknown';
export type ValidationStatus = 'valid' | 'warning' | 'invalid';

export type SegmentKey =
  | 'length'
  | 'format'
  | 'listing'
  | 'nic'
  | 'state'
  | 'year'
  | 'companyType'
  | 'serial'
  | 'prefix'
  | 'separator'
  | 'crossCheck';

export interface DiagnosticItem {
  segment: SegmentKey;
  message: string;
  hint?: string;
}

export interface AnatomySegment {
  key: SegmentKey;
  label: string;
  positions: string;
  value: string;
  meaning: string;
  status: 'ok' | 'warning' | 'error';
}

export interface ParsedIdentifier {
  id: string;
  lineNumber: number;
  rawInput: string;
  normalized: string;
  identifierType: 'CIN' | 'LLPIN' | 'Unrecognized';
  status: ValidationStatus;
  isValid: boolean;
  entityKind: EntityKind;
  listingStatus: 'Listed' | 'Unlisted' | 'N/A' | 'Unknown';
  listingDetail: string;
  stateCode: string | null;
  stateName: string;
  stateDetail?: string;
  yearOfIncorporation: number | null;
  yearDisplay: string;
  companyTypeCode: string | null;
  companyTypeLabel: string;
  companyTypeDetail: string;
  nicDecoded: NicDecoded | null;
  serialNumber: string | null;
  errors: DiagnosticItem[];
  warnings: DiagnosticItem[];
  normalizationNotes: string[];
  segments: AnatomySegment[];
  suggestedFix?: string;
  duplicateOfLine: number | null;
  occurrenceCount: number;
}

export interface BatchSummary {
  totalLines: number;
  nonEmptyCount: number;
  blankLinesSkipped: number;
  validCount: number;
  cleanValidCount: number;
  warningCount: number;
  invalidCount: number;
  companyCount: number;
  llpCount: number;
  listedCount: number;
  unlistedCount: number;
  duplicateCount: number;
  topStates: Array<{ code: string; name: string; count: number }>;
  topTypes: Array<{ code: string; label: string; count: number }>;
  parseDurationMs: number;
}

export interface BatchParseResult {
  items: ParsedIdentifier[];
  summary: BatchSummary;
}

const INVISIBLE_CHAR_REGEX = /[\u200B-\u200D\uFEFF]/g;
const NBSP_REGEX = /\u00A0/g;
const UNICODE_DASH_REGEX = /[\u2010-\u2015\u2212]/g;

const DIGIT_LOOKALIKES: Record<string, string> = {
  O: '0',
  Q: '0',
  I: '1',
  L: '1',
  Z: '2',
  S: '5',
  G: '6',
  B: '8',
};

const ALPHA_LOOKALIKES: Record<string, string> = {
  '0': 'O',
  '1': 'I',
  '2': 'Z',
  '5': 'S',
  '6': 'G',
  '8': 'B',
};

function findDigitErrors(
  value: string,
  segmentName: string,
  startPos: number,
  expectedLen: number,
): DiagnosticItem[] {
  const errors: DiagnosticItem[] = [];
  if (value.length !== expectedLen) {
    errors.push({
      segment: 'length',
      message: `${segmentName} has ${value.length} character${value.length === 1 ? '' : 's'} instead of ${expectedLen} ('${value}').`,
    });
  }
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch < '0' || ch > '9') {
      const lookalike = DIGIT_LOOKALIKES[ch];
      errors.push({
        segment: segmentName.toLowerCase().includes('nic')
          ? 'nic'
          : segmentName.toLowerCase().includes('year')
            ? 'year'
            : 'serial',
        message: `Position ${startPos + i} ('${ch}'): ${segmentName} expects digits 0–9 only.`,
        hint: lookalike ? `Possible typo: replace '${ch}' with '${lookalike}'.` : undefined,
      });
    }
  }
  return errors;
}

function findAlphaErrors(
  value: string,
  segmentName: string,
  segmentKey: SegmentKey,
  startPos: number,
  expectedLen: number,
): DiagnosticItem[] {
  const errors: DiagnosticItem[] = [];
  if (value.length !== expectedLen) {
    errors.push({
      segment: 'length',
      message: `${segmentName} has ${value.length} character${value.length === 1 ? '' : 's'} instead of ${expectedLen} ('${value}').`,
    });
  }
  for (let i = 0; i < value.length; i++) {
    const ch = value[i];
    if (ch < 'A' || ch > 'Z') {
      const lookalike = ALPHA_LOOKALIKES[ch];
      errors.push({
        segment: segmentKey,
        message: `Position ${startPos + i} ('${ch}'): ${segmentName} expects letters A–Z only.`,
        hint: lookalike ? `Possible typo: replace '${ch}' with '${lookalike}'.` : undefined,
      });
    }
  }
  return errors;
}

function parseAsLlpin(
  rawInput: string,
  upper: string,
  lineNumber: number,
  normalizationNotes: string[],
): ParsedIdentifier | null {
  // Check exact LLPIN, missing-hyphen LLPIN, unicode-dash LLPIN, or clear LLPIN near-miss
  const exactMatch = /^([A-Z]{3})-([0-9]{4})$/.exec(upper);
  const missingHyphenMatch = /^([A-Z]{3})([0-9]{4})$/.exec(upper);
  const wrongDashMatch = /^([A-Z]{3})([\u2010-\u2015\u2212_/\s])([0-9]{4})$/.exec(upper);
  const nearMissDash = /^([A-Z0-9]{1,5})([-\u2010-\u2015\u2212_/\s])([A-Z0-9]{1,6})$/.exec(
    upper,
  );

  // Exclude 21-char or long strings from being treated as LLPIN near-misses
  if (!exactMatch && !missingHyphenMatch && !wrongDashMatch && (!nearMissDash || upper.length > 12)) {
    return null;
  }

  const errors: DiagnosticItem[] = [];
  const warnings: DiagnosticItem[] = [];
  let prefix = '';
  let separator = '-';
  let serial = '';
  let suggestedFix: string | undefined;

  if (exactMatch) {
    prefix = exactMatch[1];
    serial = exactMatch[2];
    if (serial === '0000') {
      errors.push({
        segment: 'serial',
        message: "Positions 5–8 ('0000'): LLPIN serial number cannot be all zeros.",
        hint: 'MCA LLPIN registration sequences begin at 0001 (e.g., AAA-0001).',
      });
    }
  } else if (missingHyphenMatch) {
    prefix = missingHyphenMatch[1];
    separator = '';
    serial = missingHyphenMatch[2];
    errors.push({
      segment: 'separator',
      message: 'Missing hyphen between 3-letter prefix and 4-digit serial number.',
      hint: `Standard MCA LLPIN format requires a hyphen: ${prefix}-${serial}.`,
    });
    if (serial !== '0000') {
      suggestedFix = `${prefix}-${serial}`;
    }
  } else if (wrongDashMatch) {
    prefix = wrongDashMatch[1];
    separator = wrongDashMatch[2];
    serial = wrongDashMatch[3];
    const sepName =
      separator === ' '
        ? 'a space'
        : separator === '_'
          ? 'an underscore (_)'
          : `Unicode dash '${separator}'`;
    errors.push({
      segment: 'separator',
      message: `Position 4 uses ${sepName} instead of a standard ASCII hyphen ('-').`,
      hint: `Format cleanly as ${prefix}-${serial}.`,
    });
    if (serial !== '0000') {
      suggestedFix = `${prefix}-${serial}`;
    }
  } else if (nearMissDash) {
    prefix = nearMissDash[1];
    separator = nearMissDash[2];
    serial = nearMissDash[3];

    if (separator !== '-') {
      errors.push({
        segment: 'separator',
        message: `Separator '${separator}' must be a standard ASCII hyphen ('-').`,
      });
    }
    errors.push(...findAlphaErrors(prefix, 'LLPIN prefix', 'prefix', 1, 3));
    errors.push(...findDigitErrors(serial, 'LLPIN serial', prefix.length + 2, 4));
    if (serial === '0000') {
      errors.push({
        segment: 'serial',
        message: "LLPIN serial cannot be '0000' (starts at 0001).",
      });
    }
  }

  const isValid = errors.length === 0;
  const status: ValidationStatus = isValid ? 'valid' : 'invalid';

  const prefixHasError = errors.some((e) => e.segment === 'prefix' || (e.segment === 'length' && e.message.includes('prefix')));
  const sepHasError = errors.some((e) => e.segment === 'separator');
  const serialHasError = errors.some((e) => e.segment === 'serial' || (e.segment === 'length' && e.message.includes('serial')));

  const segments: AnatomySegment[] = [
    {
      key: 'prefix',
      label: 'Batch Series',
      positions: '1–3',
      value: prefix || '—',
      meaning: prefixHasError
        ? 'Invalid 3-letter series'
        : `Sequential MCA LLP batch (${prefix})`,
      status: prefixHasError ? 'error' : 'ok',
    },
    {
      key: 'separator',
      label: 'Hyphen',
      positions: '4',
      value: separator || '(missing)',
      meaning: sepHasError ? 'Expected ASCII "-"' : 'Standard separator',
      status: sepHasError ? 'error' : 'ok',
    },
    {
      key: 'serial',
      label: 'Serial No.',
      positions: separator ? '5–8' : '4–7',
      value: serial || '—',
      meaning: serialHasError ? 'Invalid 4-digit serial' : `LLP sequence #${serial}`,
      status: serialHasError ? 'error' : 'ok',
    },
  ];

  return {
    id: `line-${lineNumber}`,
    lineNumber,
    rawInput,
    normalized: upper,
    identifierType: 'LLPIN',
    status,
    isValid,
    entityKind: 'LLP',
    listingStatus: isValid ? 'Unlisted' : 'N/A',
    listingDetail: 'LLPs cannot list equity shares on Indian stock exchanges',
    stateCode: null,
    stateName: 'Not encoded',
    stateDetail: 'LLPINs are issued centrally by MCA without state or year codes',
    yearOfIncorporation: null,
    yearDisplay: 'Not encoded',
    companyTypeCode: 'LLP',
    companyTypeLabel: 'Limited Liability Partnership',
    companyTypeDetail: 'Incorporated under the Limited Liability Partnership Act, 2008',
    nicDecoded: null,
    serialNumber: serial || null,
    errors,
    warnings,
    normalizationNotes,
    segments,
    suggestedFix,
    duplicateOfLine: null,
    occurrenceCount: 1,
  };
}

function parseCinSegments(
  listingChar: string,
  nicStr: string,
  stateStr: string,
  yearStr: string,
  typeStr: string,
  serialStr: string,
  currentYear: number,
  extraLengthErrors: DiagnosticItem[],
): {
  errors: DiagnosticItem[];
  warnings: DiagnosticItem[];
  segments: AnatomySegment[];
  listingStatus: 'Listed' | 'Unlisted' | 'Unknown';
  listingDetail: string;
  stateCode: string | null;
  stateName: string;
  stateDetail?: string;
  yearOfIncorporation: number | null;
  yearDisplay: string;
  companyTypeCode: string | null;
  companyTypeLabel: string;
  companyTypeDetail: string;
  nicDecoded: NicDecoded | null;
} {
  const errors: DiagnosticItem[] = [...extraLengthErrors];
  const warnings: DiagnosticItem[] = [];

  // 1. Listing Status (Pos 1)
  let listingStatus: 'Listed' | 'Unlisted' | 'Unknown' = 'Unknown';
  let listingDetail = 'Unknown listing indicator';
  let listingSegStatus: 'ok' | 'warning' | 'error' = 'ok';

  if (listingChar === 'L') {
    listingStatus = 'Listed';
    listingDetail = 'Listed on a recognized Indian stock exchange (NSE / BSE)';
  } else if (listingChar === 'U') {
    listingStatus = 'Unlisted';
    listingDetail = 'Unlisted corporate entity';
  } else {
    listingSegStatus = 'error';
    const hint =
      listingChar === '1'
        ? "Possible OCR typo: replace '1' with 'L' (Listed)."
        : listingChar === 'P' || listingChar === 'C'
          ? "Use 'U' for Unlisted companies or 'L' for Listed companies."
          : "First character of a CIN must be 'L' (Listed) or 'U' (Unlisted).";
    errors.push({
      segment: 'listing',
      message: `Position 1 ('${listingChar || '?'}'): invalid listing code — expected 'L' or 'U'.`,
      hint,
    });
  }

  // 2. NIC Code (Pos 2-6)
  const nicDigitErrors = findDigitErrors(nicStr, 'NIC industry code', 2, 5);
  errors.push(...nicDigitErrors);
  if (nicDigitErrors.length === 0 && nicStr.slice(0, 2) === '00') {
    errors.push({
      segment: 'nic',
      message: `Positions 2–6 ('${nicStr}'): NIC division '00' is invalid.`,
      hint: 'Valid NIC-2004 / NIC-2008 industry divisions begin at 01 and go up to 99.',
    });
  }
  const nicSegStatus: 'ok' | 'error' =
    nicDigitErrors.length > 0 || nicStr.slice(0, 2) === '00' ? 'error' : 'ok';

  // 3. State Code (Pos 7-8)
  const stateStartPos = 1 + nicStr.length + 1;
  const stateAlphaErrors = findAlphaErrors(stateStr, 'State code', 'state', stateStartPos, 2);
  errors.push(...stateAlphaErrors);
  const stateInfo = stateAlphaErrors.length === 0 ? MCA_STATES[stateStr] : undefined;
  let stateName = 'Unknown state';
  let stateDetail: string | undefined;
  let stateSegStatus: 'ok' | 'warning' | 'error' = 'ok';

  if (stateInfo) {
    stateName = stateInfo.name;
    stateDetail = stateInfo.note;
    if (stateInfo.note) {
      warnings.push({
        segment: 'state',
        message: `State code '${stateStr}': ${stateInfo.note}`,
      });
    }
  } else if (stateAlphaErrors.length === 0) {
    stateSegStatus = 'error';
    const hint = STATE_TYPO_HINTS[stateStr] ?? 'Check the 2-letter MCA RoC state/UT code (e.g., MH, DL, KA, TG, TN).';
    errors.push({
      segment: 'state',
      message: `Positions ${stateStartPos}–${stateStartPos + stateStr.length - 1} ('${stateStr}'): unrecognized MCA state/UT code.`,
      hint,
    });
  } else {
    stateSegStatus = 'error';
  }

  // 4. Year of Incorporation (Pos 9-12)
  const yearStartPos = stateStartPos + stateStr.length;
  const yearDigitErrors = findDigitErrors(yearStr, 'Incorporation year', yearStartPos, 4);
  errors.push(...yearDigitErrors);
  let yearOfIncorporation: number | null = null;
  let yearDisplay = yearStr || 'Invalid';
  let yearSegStatus: 'ok' | 'warning' | 'error' = yearDigitErrors.length > 0 ? 'error' : 'ok';

  if (yearDigitErrors.length === 0) {
    const parsedYear = Number(yearStr);
    yearOfIncorporation = parsedYear;
    yearDisplay = String(parsedYear);
    if (parsedYear < EARLIEST_COMPANY_YEAR) {
      yearSegStatus = 'error';
      errors.push({
        segment: 'year',
        message: `Positions ${yearStartPos}–${yearStartPos + 3} ('${yearStr}'): year ${parsedYear} predates India's first Joint Stock Companies Act (${EARLIEST_COMPANY_YEAR}).`,
        hint: `Expected a 4-digit year between ${EARLIEST_COMPANY_YEAR} and ${currentYear}.`,
      });
    } else if (parsedYear > currentYear) {
      yearSegStatus = 'error';
      errors.push({
        segment: 'year',
        message: `Positions ${yearStartPos}–${yearStartPos + 3} ('${yearStr}'): incorporation year cannot be in the future (>${currentYear}).`,
      });
    }
  }

  const nicDecoded =
    nicSegStatus === 'ok' ? describeNicCode(nicStr, yearOfIncorporation) : null;

  // 5. Company Type Code (Pos 13-15)
  const typeStartPos = yearStartPos + yearStr.length;
  const typeAlphaErrors = findAlphaErrors(
    typeStr,
    'Company type code',
    'companyType',
    typeStartPos,
    3,
  );
  errors.push(...typeAlphaErrors);
  const typeInfo = typeAlphaErrors.length === 0 ? MCA_COMPANY_TYPES[typeStr] : undefined;
  let companyTypeLabel = 'Unknown company type';
  let companyTypeDetail = 'Unrecognized MCA classification code';
  let typeSegStatus: 'ok' | 'warning' | 'error' = 'ok';

  if (typeInfo) {
    companyTypeLabel = typeInfo.fullLabel;
    companyTypeDetail = `${typeInfo.liability} · ${typeInfo.summary}`;
  } else if (typeAlphaErrors.length === 0) {
    typeSegStatus = 'error';
    const hint =
      COMPANY_TYPE_TYPO_HINTS[typeStr] ??
      'Valid MCA codes: PTC, PLC, OPC, NPL, FTC, FLC, GOI, SGC, GAP, GAT, ULL, ULT.';
    errors.push({
      segment: 'companyType',
      message: `Positions ${typeStartPos}–${typeStartPos + typeStr.length - 1} ('${typeStr}'): unrecognized MCA company type code.`,
      hint,
    });
  } else {
    typeSegStatus = 'error';
  }

  // 6. ROC Registration Serial (Pos 16-21)
  const serialStartPos = typeStartPos + typeStr.length;
  const serialDigitErrors = findDigitErrors(
    serialStr,
    'ROC registration number',
    serialStartPos,
    6,
  );
  errors.push(...serialDigitErrors);
  if (serialDigitErrors.length === 0 && serialStr === '000000') {
    errors.push({
      segment: 'serial',
      message: `Positions ${serialStartPos}–${serialStartPos + 5} ('000000'): ROC registration serial cannot be all zeros.`,
      hint: 'Sequential ROC registration numbers start at 000001.',
    });
  }
  const serialSegStatus: 'ok' | 'error' =
    serialDigitErrors.length > 0 || serialStr === '000000' ? 'error' : 'ok';

  // 7. Cross-segment legal & historical checks
  if (listingChar === 'L' && typeStr === 'OPC') {
    listingSegStatus = 'error';
    typeSegStatus = 'error';
    errors.push({
      segment: 'crossCheck',
      message: "Legal contradiction: A One Person Company ('OPC') cannot be listed ('L') on a stock exchange.",
      hint: "OPCs are unlisted single-member private companies and must begin with 'U'.",
    });
  } else if (listingChar === 'L' && (typeStr === 'PTC' || typeStr === 'FTC' || typeStr === 'GAT' || typeStr === 'ULT')) {
    if (listingSegStatus === 'ok') listingSegStatus = 'warning';
    if (typeSegStatus === 'ok') typeSegStatus = 'warning';
    warnings.push({
      segment: 'crossCheck',
      message: `Unusual combination: Listed ('L') with ${typeInfo?.shortLabel ?? typeStr} ('${typeStr}').`,
      hint: 'Private companies cannot list equity shares; valid only in rare cases of debt-listed (NCD) private companies under SEBI regulations.',
    });
  } else if (listingChar === 'L' && typeStr === 'NPL') {
    if (listingSegStatus === 'ok') listingSegStatus = 'warning';
    warnings.push({
      segment: 'crossCheck',
      message: "Listed ('L') with Section 8 Not-for-Profit ('NPL').",
      hint: 'Verify whether listed via debt securities or the Social Stock Exchange (SSE).',
    });
  }

  if (typeStr === 'OPC' && yearOfIncorporation !== null && yearOfIncorporation < 2014 && yearSegStatus === 'ok') {
    yearSegStatus = 'warning';
    warnings.push({
      segment: 'crossCheck',
      message: `Pre-2014 OPC (${yearOfIncorporation}): One Person Companies were introduced in April 2014 under the Companies Act, 2013.`,
      hint: 'A pre-2014 year typically indicates an existing private company later converted into an OPC (which retains its original incorporation year).',
    });
  }

  const segments: AnatomySegment[] = [
    {
      key: 'listing',
      label: 'Listing',
      positions: '1',
      value: listingChar || '?',
      meaning: listingStatus === 'Unknown' ? 'Invalid listing flag' : listingStatus,
      status: listingSegStatus,
    },
    {
      key: 'nic',
      label: 'NIC Code',
      positions: `2–${1 + nicStr.length}`,
      value: nicStr || '?',
      meaning: nicDecoded ? nicDecoded.description : 'Invalid NIC code',
      status: nicSegStatus,
    },
    {
      key: 'state',
      label: 'State',
      positions: `${stateStartPos}–${stateStartPos + Math.max(0, stateStr.length - 1)}`,
      value: stateStr || '?',
      meaning: stateInfo ? stateInfo.name : 'Invalid state code',
      status: stateSegStatus,
    },
    {
      key: 'year',
      label: 'Year',
      positions: `${yearStartPos}–${yearStartPos + Math.max(0, yearStr.length - 1)}`,
      value: yearStr || '?',
      meaning:
        yearSegStatus === 'error'
          ? 'Invalid incorporation year'
          : `Incorporated ${yearDisplay}`,
      status: yearSegStatus,
    },
    {
      key: 'companyType',
      label: 'Type',
      positions: `${typeStartPos}–${typeStartPos + Math.max(0, typeStr.length - 1)}`,
      value: typeStr || '?',
      meaning: typeInfo ? typeInfo.shortLabel : 'Unknown type',
      status: typeSegStatus,
    },
    {
      key: 'serial',
      label: 'ROC Serial',
      positions: `${serialStartPos}–${serialStartPos + Math.max(0, serialStr.length - 1)}`,
      value: serialStr || '?',
      meaning: serialSegStatus === 'error' ? 'Invalid serial' : `RoC #${serialStr}`,
      status: serialSegStatus,
    },
  ];

  return {
    errors,
    warnings,
    segments,
    listingStatus,
    listingDetail,
    stateCode: stateInfo ? stateStr : null,
    stateName,
    stateDetail,
    yearOfIncorporation,
    yearDisplay,
    companyTypeCode: typeInfo ? typeStr : null,
    companyTypeLabel,
    companyTypeDetail,
    nicDecoded,
  };
}

export function parseIdentifier(
  rawInput: string,
  lineNumber: number,
  currentYear: number = new Date().getFullYear(),
): ParsedIdentifier {
  const normalizationNotes: string[] = [];

  let cleaned = rawInput;
  if (INVISIBLE_CHAR_REGEX.test(cleaned)) {
    normalizationNotes.push('Removed invisible zero-width characters');
    cleaned = cleaned.replace(INVISIBLE_CHAR_REGEX, '');
  }
  if (NBSP_REGEX.test(cleaned)) {
    normalizationNotes.push('Normalized non-breaking spaces');
    cleaned = cleaned.replace(NBSP_REGEX, ' ');
  }

  const trimmed = cleaned.trim();
  if (trimmed !== cleaned) {
    normalizationNotes.push('Trimmed surrounding whitespace');
  }

  const upper = trimmed.toUpperCase();
  if (trimmed !== upper) {
    normalizationNotes.push('Normalized lowercase to uppercase');
  }

  // 1. Check LLPIN / LLPIN near-misses first
  const llpinResult = parseAsLlpin(rawInput, upper, lineNumber, normalizationNotes);
  if (llpinResult) {
    return llpinResult;
  }

  // 2. Check FCRN (Foreign Company Registration Number, e.g. F04662)
  if (/^F\d{4,6}$/.test(upper)) {
    return {
      id: `line-${lineNumber}`,
      lineNumber,
      rawInput,
      normalized: upper,
      identifierType: 'Unrecognized',
      status: 'invalid',
      isValid: false,
      entityKind: 'Unknown',
      listingStatus: 'Unknown',
      listingDetail: 'Not a domestic CIN or LLPIN',
      stateCode: null,
      stateName: '—',
      yearOfIncorporation: null,
      yearDisplay: '—',
      companyTypeCode: null,
      companyTypeLabel: '—',
      companyTypeDetail: 'Foreign Company Registration Number (FCRN)',
      nicDecoded: null,
      serialNumber: null,
      errors: [
        {
          segment: 'format',
          message: `Looks like a Foreign Company Registration Number (FCRN: '${upper}'), not a 21-char CIN or AAA-1234 LLPIN.`,
          hint: 'Foreign companies operating branches in India use FCRNs (F + 5 digits) under Form FC-1 rather than a 21-character CIN.',
        },
      ],
      warnings: [],
      normalizationNotes,
      segments: [],
      duplicateOfLine: null,
      occurrenceCount: 1,
    };
  }

  // 3. Check if stripping spaces / trailing CSV commas or quotes reveals a valid CIN or LLPIN
  const strippedNoise = upper
    .replace(/^["'`•\-\d.)\s]+(?=[LU])/, '') // bullet/index prefix if only before L/U
    .replace(/[,;."'`]+$/, '')
    .replace(/\s+/g, '');

  const hasInternalWhitespaceOrPunct =
    /[\s,;'"!]/.test(upper) || UNICODE_DASH_REGEX.test(upper);

  if (hasInternalWhitespaceOrPunct) {
    const errors: DiagnosticItem[] = [];
    if (/\s/.test(upper)) {
      errors.push({
        segment: 'format',
        message: 'Contains spaces inside the identifier — CINs must be a continuous 21-character string.',
        hint:
          strippedNoise.length === 21
            ? `Remove spaces: ${strippedNoise}`
            : undefined,
      });
    }
    const punctMatch = /([^A-Z0-9-])/.exec(upper.replace(/\s+/g, ''));
    if (punctMatch) {
      errors.push({
        segment: 'format',
        message: `Unexpected character '${punctMatch[1]}' found — CINs only contain letters A–Z and digits 0–9.`,
      });
    }
    if (upper.includes('-') && upper.length > 12) {
      errors.push({
        segment: 'format',
        message: 'Unexpected hyphen — only 7-character LLPINs (AAA-1234) use a hyphen, not CINs.',
      });
    }

    let suggestedFix: string | undefined;
    if (strippedNoise.length === 21 && /^[A-Z0-9]{21}$/.test(strippedNoise)) {
      const probe = parseCinSegments(
        strippedNoise[0],
        strippedNoise.slice(1, 6),
        strippedNoise.slice(6, 8),
        strippedNoise.slice(8, 12),
        strippedNoise.slice(12, 15),
        strippedNoise.slice(15, 21),
        currentYear,
        [],
      );
      if (probe.errors.length === 0) {
        suggestedFix = strippedNoise;
      }
    }

    return {
      id: `line-${lineNumber}`,
      lineNumber,
      rawInput,
      normalized: upper,
      identifierType: 'CIN',
      status: 'invalid',
      isValid: false,
      entityKind: 'Unknown',
      listingStatus: 'Unknown',
      listingDetail: 'Formatting error prevented clean CIN parsing',
      stateCode: null,
      stateName: '—',
      yearOfIncorporation: null,
      yearDisplay: '—',
      companyTypeCode: null,
      companyTypeLabel: '—',
      companyTypeDetail: '—',
      nicDecoded: null,
      serialNumber: null,
      errors,
      warnings: [],
      normalizationNotes,
      segments: [],
      suggestedFix,
      duplicateOfLine: null,
      occurrenceCount: 1,
    };
  }

  // 4. Exact 21-char CIN parsing
  if (upper.length === 21) {
    const listingChar = upper[0];
    const nicStr = upper.slice(1, 6);
    const stateStr = upper.slice(6, 8);
    const yearStr = upper.slice(8, 12);
    const typeStr = upper.slice(12, 15);
    const serialStr = upper.slice(15, 21);

    const parsed = parseCinSegments(
      listingChar,
      nicStr,
      stateStr,
      yearStr,
      typeStr,
      serialStr,
      currentYear,
      [],
    );

    const isValid = parsed.errors.length === 0;
    const status: ValidationStatus = !isValid
      ? 'invalid'
      : parsed.warnings.length > 0
        ? 'warning'
        : 'valid';

    return {
      id: `line-${lineNumber}`,
      lineNumber,
      rawInput,
      normalized: upper,
      identifierType: 'CIN',
      status,
      isValid,
      entityKind: 'Company',
      listingStatus: parsed.listingStatus,
      listingDetail: parsed.listingDetail,
      stateCode: parsed.stateCode,
      stateName: parsed.stateName,
      stateDetail: parsed.stateDetail,
      yearOfIncorporation: parsed.yearOfIncorporation,
      yearDisplay: parsed.yearDisplay,
      companyTypeCode: parsed.companyTypeCode,
      companyTypeLabel: parsed.companyTypeLabel,
      companyTypeDetail: parsed.companyTypeDetail,
      nicDecoded: parsed.nicDecoded,
      serialNumber: serialStr,
      errors: parsed.errors,
      warnings: parsed.warnings,
      normalizationNotes,
      segments: parsed.segments,
      duplicateOfLine: null,
      occurrenceCount: 1,
    };
  }

  // 5. Length != 21 (and not LLPIN) — pinpoint structural alignment error!
  const flexMatch = /^([A-Z])(\d{1,6})([A-Z]{1,3})(\d{1,5})([A-Z]{2,4})(\d{1,7})$/.exec(
    upper,
  );
  if (flexMatch) {
    const [, fList, fNic, fState, fYear, fType, fSerial] = flexMatch;
    const lenErrors: DiagnosticItem[] = [
      {
        segment: 'length',
        message: `Length is ${upper.length} characters (CIN requires exactly 21 characters; ${upper.length < 21 ? `short by ${21 - upper.length}` : `${upper.length - 21} extra`}).`,
      },
    ];
    const parsed = parseCinSegments(
      fList,
      fNic,
      fState,
      fYear,
      fType,
      fSerial,
      currentYear,
      lenErrors,
    );

    return {
      id: `line-${lineNumber}`,
      lineNumber,
      rawInput,
      normalized: upper,
      identifierType: 'CIN',
      status: 'invalid',
      isValid: false,
      entityKind: 'Company',
      listingStatus: parsed.listingStatus,
      listingDetail: parsed.listingDetail,
      stateCode: parsed.stateCode,
      stateName: parsed.stateName,
      stateDetail: parsed.stateDetail,
      yearOfIncorporation: parsed.yearOfIncorporation,
      yearDisplay: parsed.yearDisplay,
      companyTypeCode: parsed.companyTypeCode,
      companyTypeLabel: parsed.companyTypeLabel,
      companyTypeDetail: parsed.companyTypeDetail,
      nicDecoded: parsed.nicDecoded,
      serialNumber: fSerial,
      errors: parsed.errors,
      warnings: parsed.warnings,
      normalizationNotes,
      segments: parsed.segments,
      duplicateOfLine: null,
      occurrenceCount: 1,
    };
  }

  // Completely unrecognized / malformed token
  const genericErrors: DiagnosticItem[] = [];
  if (/^\d+$/.test(upper)) {
    genericErrors.push({
      segment: 'format',
      message: `Numeric-only input (${upper.length} digits) — missing alphabetic listing, state, and company type segments.`,
      hint: 'A CIN is 21 alphanumeric chars (e.g., L17110MH1973PLC019786) and an LLPIN is AAA-1234.',
    });
  } else if (/^[A-Z]+$/.test(upper)) {
    genericErrors.push({
      segment: 'format',
      message: `Letters-only input ('${upper}', ${upper.length} chars) — missing numeric NIC, year, and serial digits.`,
      hint: 'A CIN requires 21 characters; an LLPIN requires 3 letters + hyphen + 4 digits (AAA-1234).',
    });
  } else {
    const invalidChar = /[^A-Z0-9-]/.exec(upper);
    if (invalidChar) {
      genericErrors.push({
        segment: 'format',
        message: `Contains unsupported character '${invalidChar[1]}' at position ${invalidChar.index + 1}.`,
      });
    }
    genericErrors.push({
      segment: 'length',
      message: `Invalid length (${upper.length} characters) — expected a 21-character CIN or an LLPIN (AAA-1234).`,
    });
  }

  return {
    id: `line-${lineNumber}`,
    lineNumber,
    rawInput,
    normalized: upper,
    identifierType: 'Unrecognized',
    status: 'invalid',
    isValid: false,
    entityKind: 'Unknown',
    listingStatus: 'Unknown',
    listingDetail: 'Unrecognized format',
    stateCode: null,
    stateName: '—',
    yearOfIncorporation: null,
    yearDisplay: '—',
    companyTypeCode: null,
    companyTypeLabel: '—',
    companyTypeDetail: '—',
    nicDecoded: null,
    serialNumber: null,
    errors: genericErrors,
    warnings: [],
    normalizationNotes,
    segments: [],
    duplicateOfLine: null,
    occurrenceCount: 1,
  };
}

export function parseBatchInput(
  rawText: string,
  currentYear: number = new Date().getFullYear(),
): BatchParseResult {
  const startTime = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const rawLines = rawText.split(/\r?\n/);

  const items: ParsedIdentifier[] = [];
  const firstSeenLine = new Map<string, number>();
  const occurrenceTotals = new Map<string, number>();
  let blankLinesSkipped = 0;

  for (let i = 0; i < rawLines.length; i++) {
    const rawLine = rawLines[i];
    const cleanCheck = rawLine.replace(INVISIBLE_CHAR_REGEX, '').replace(NBSP_REGEX, ' ').trim();
    if (!cleanCheck) {
      blankLinesSkipped++;
      continue;
    }

    const parsed = parseIdentifier(rawLine, i + 1, currentYear);
    const key = parsed.normalized;
    const prevLine = firstSeenLine.get(key);
    if (prevLine !== undefined) {
      parsed.duplicateOfLine = prevLine;
    } else {
      firstSeenLine.set(key, parsed.lineNumber);
    }
    occurrenceTotals.set(key, (occurrenceTotals.get(key) ?? 0) + 1);
    items.push(parsed);
  }

  let validCount = 0;
  let cleanValidCount = 0;
  let warningCount = 0;
  let invalidCount = 0;
  let companyCount = 0;
  let llpCount = 0;
  let listedCount = 0;
  let unlistedCount = 0;
  let duplicateCount = 0;

  const stateMap = new Map<string, { code: string; name: string; count: number }>();
  const typeMap = new Map<string, { code: string; label: string; count: number }>();

  for (const item of items) {
    item.occurrenceCount = occurrenceTotals.get(item.normalized) ?? 1;
    if (item.duplicateOfLine !== null) duplicateCount++;

    if (item.isValid) {
      validCount++;
      if (item.status === 'warning') {
        warningCount++;
      } else {
        cleanValidCount++;
      }
    } else {
      invalidCount++;
    }

    if (item.entityKind === 'Company') companyCount++;
    if (item.entityKind === 'LLP') llpCount++;

    if (item.isValid) {
      if (item.listingStatus === 'Listed') listedCount++;
      if (item.listingStatus === 'Unlisted') unlistedCount++;

      if (item.stateCode) {
        const prev = stateMap.get(item.stateCode);
        if (prev) {
          prev.count++;
        } else {
          stateMap.set(item.stateCode, {
            code: item.stateCode,
            name: item.stateName,
            count: 1,
          });
        }
      }

      if (item.companyTypeCode) {
        const prevT = typeMap.get(item.companyTypeCode);
        if (prevT) {
          prevT.count++;
        } else {
          typeMap.set(item.companyTypeCode, {
            code: item.companyTypeCode,
            label: item.companyTypeLabel,
            count: 1,
          });
        }
      }
    }
  }

  const endTime = typeof performance !== 'undefined' ? performance.now() : Date.now();

  const topStates = Array.from(stateMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const topTypes = Array.from(typeMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return {
    items,
    summary: {
      totalLines: rawLines.length,
      nonEmptyCount: items.length,
      blankLinesSkipped,
      validCount,
      cleanValidCount,
      warningCount,
      invalidCount,
      companyCount,
      llpCount,
      listedCount,
      unlistedCount,
      duplicateCount,
      topStates,
      topTypes,
      parseDurationMs: Math.max(0.1, Math.round((endTime - startTime) * 10) / 10),
    },
  };
}

export const SAMPLE_MIX_LINES = [
  'L17110MH1973PLC019786',
  'AAA-0001',
  'U72900TG2020PTC146598',
  'L40101DL1975GOI007966',
  'U22100MP2017OPC043595',
  'U99999DL1956NPL002635',
  'U74999TG2017FTC116069',
  'AAB-4581',
  'u62013ka2023ptc174521',
  'L17110MH1973PTC019786',
  'L17110CG2020PLC019786',
  'L1711OMH2099XYZ000000',
  'AAA1234',
  'L17110MH1973PLC01978',
  'F04662',
].join('\n');

export function generateStressBatch(lineCount = 500): string {
  const states = ['MH', 'DL', 'KA', 'TG', 'TN', 'GJ', 'WB', 'UP', 'HR', 'RJ', 'OD', 'CT'];
  const types = ['PTC', 'PLC', 'OPC', 'NPL', 'FTC', 'GOI', 'SGC', 'GAP', 'GAT', 'ULL', 'ULT'];
  const nics = ['62013', '74999', '17110', '40101', '64191', '46909', '85100', '21001'];
  const llpPrefixes = ['AAA', 'AAB', 'AAC', 'AAD', 'ABA', 'ACA', 'ADK'];

  const lines: string[] = [];
  for (let i = 0; i < lineCount; i++) {
    // Inject ~12% tricky errors, ~5% duplicates, ~18% LLPINs, and realistic valid CINs
    if (i > 20 && i % 23 === 0) {
      lines.push(lines[i % 10]); // intentional duplicate
      continue;
    }

    const mod = i % 17;
    if (mod === 5) {
      // Invalid state CG
      lines.push(`U62013CG2021PTC${String(100001 + i).padStart(6, '0')}`);
    } else if (mod === 11) {
      // Missing hyphen LLPIN or short CIN
      if (i % 2 === 0) {
        lines.push(`AAC${String(1001 + (i % 8000)).padStart(4, '0')}`);
      } else {
        lines.push(`L17110MH1995PLC${String(10001 + i).padStart(5, '0')}`);
      }
    } else if (mod === 15) {
      // Future year + unknown type
      lines.push(`U74999MH2099PVT${String(200001 + i).padStart(6, '0')}`);
    } else if (i % 5 === 0) {
      // Valid LLPIN
      const pref = llpPrefixes[i % llpPrefixes.length];
      const num = String(((i * 37) % 9998) + 1).padStart(4, '0');
      lines.push(`${pref}-${num}`);
    } else {
      const state = states[i % states.length];
      const type = types[i % types.length];
      const nic = nics[i % nics.length];
      const year =
        type === 'OPC'
          ? 2014 + (i % 12)
          : type === 'GOI'
            ? 1956 + (i % 65)
            : 1970 + (i % 56);
      const listing =
        type === 'PLC' || type === 'GOI' || type === 'SGC' || type === 'ULL'
          ? i % 3 === 0
            ? 'L'
            : 'U'
          : 'U';
      const serial = String(100001 + i).padStart(6, '0');
      lines.push(`${listing}${nic}${state}${year}${type}${serial}`);
    }
  }
  return lines.join('\n');
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function exportResultsToCsv(items: ParsedIdentifier[]): string {
  const headers = [
    'Line',
    'Input',
    'Normalized',
    'Format',
    'Status',
    'Entity',
    'Listing Status',
    'State',
    'Year of Incorporation',
    'Company Type',
    'NIC Code / Division',
    'Diagnostics / Notes',
  ];

  const rows = items.map((item) => {
    const notes = [
      ...item.errors.map((e) => `Error: ${e.message}`),
      ...item.warnings.map((w) => `Note: ${w.message}`),
      ...(item.duplicateOfLine ? [`Duplicate of line ${item.duplicateOfLine}`] : []),
    ].join(' | ');

    const nicCol = item.nicDecoded
      ? `${item.nicDecoded.code} (${item.nicDecoded.description})`
      : '—';

    return [
      String(item.lineNumber),
      item.rawInput,
      item.normalized,
      item.identifierType,
      item.status.toUpperCase(),
      item.entityKind,
      item.listingStatus,
      item.stateCode ? `${item.stateName} (${item.stateCode})` : item.stateName,
      item.yearDisplay,
      item.companyTypeCode && item.companyTypeCode !== 'LLP'
        ? `${item.companyTypeLabel} (${item.companyTypeCode})`
        : item.companyTypeLabel,
      nicCol,
      notes || 'Valid',
    ]
      .map(escapeCsvCell)
      .join(',');
  });

  return [headers.join(','), ...rows].join('\r\n');
}
