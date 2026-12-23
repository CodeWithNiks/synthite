/**
 * Indian vehicle number plate rules — the same validation engine used by the ANPR
 * backend (uws-backend/src/anpr/validator.js, from the ANPR camera system).
 * Use it everywhere a vehicle number is shown, scanned or typed.
 *
 *   validateIndianPlate('WB06J4432') → { status: 'VALID', category, stateName, reason, parts }
 *   formatPlateDisplay('WB06J4432')  → 'WB 06 J 4432'
 *
 * Statuses:
 *   VALID                   standard / Delhi / Bharat-series format
 *   SPECIAL_OR_UNSUPPORTED  defence, diplomatic or legacy (pre-1990) format
 *   UNCERTAIN               partial / ambiguous reading
 *   INVALID                 not an Indian registration format
 *
 * Supported formats:
 *   Standard        [STATE 2][RTO 2][SERIES 1-3][NUMBER 3-4]   e.g. WB 12 AB 1234
 *   Delhi 1-digit   DL[RTO 1][SERIES 1-3][NUMBER 3-4]          e.g. DL 8 CAF 1234
 *   Bharat series   [YY 2]BH[NUMBER 4][SERIES 1-2]             e.g. 22 BH 1234 AA
 *   Defence         [YY 2][CLASS 1][SERIAL 5-6][CHECK 1]       e.g. 21 B 123456 A
 *   Diplomatic      [MISSION 1-3](CD|CC|UN)[SERIAL 1-4]        e.g. 77 CD 89
 *   Legacy          [PREFIX 2-3][NUMBER 1-4]                   e.g. BMX 1234
 */
export const INDIAN_STATE_CODES = new Set([
  'AN', 'AP', 'AR', 'AS', 'BR', 'CG', 'CH', 'DD', 'DL', 'DN',
  'GA', 'GJ', 'HP', 'HR', 'JH', 'JK', 'KA', 'KL', 'LA', 'LD',
  'MH', 'ML', 'MN', 'MP', 'MZ', 'NL', 'OD', 'OR', 'PB', 'PY',
  'RJ', 'SK', 'TG', 'TN', 'TR', 'TS', 'UA', 'UK', 'UP', 'WB',
]);

// Verified pre-1990 Indian state/regional 3-letter legacy prefixes
export const INDIAN_LEGACY_PREFIXES = new Set([
  'BMX', 'BMB', 'MHB', 'MRH', 'MHY',
  'WBA', 'WBE', 'WBJ', 'CAL',
  'DHD', 'DLB', 'DLP', 'DEA',
  'MSX', 'MSY', 'TMX', 'TMY',
  'MYX', 'MYS', 'MYA', 'KAX',
  'KLV', 'KLT', 'KLR', 'KEK',
  'GJA', 'GJB', 'GJX', 'GTA',
  'UPA', 'UPB', 'UTX', 'USF',
  'RJR', 'RJL', 'RSL', 'RJX',
  'APX', 'APA', 'HYX', 'ADT',
  'PBA', 'PJA', 'CHB', 'CHA',
  'HRA', 'HRB', 'HRX',
  'MPD', 'MPA', 'MPB', 'CPX',
  'BRX', 'BRA', 'BRP',
  'ORX', 'ORS', 'ORB',
  'ASX', 'ASA', 'ASD',
  'TRP', 'TRA', 'TRT',
  'JKA', 'JKB', 'JKP', 'JKT',
  'HPA', 'HPU', 'HIM',
  'GDA', 'GDX', 'GAX',
  'MNA', 'MLA', 'NLA', 'MZA', 'ARA', 'SKA',
  'PYS', 'PYZ', 'ANA', 'ANX',
]);

export const STATE_NAMES = {
  AN: 'Andaman & Nicobar', AP: 'Andhra Pradesh', AR: 'Arunachal Pradesh',
  AS: 'Assam', BR: 'Bihar', CG: 'Chhattisgarh', CH: 'Chandigarh',
  DD: 'Daman & Diu', DL: 'Delhi', DN: 'Dadra & Nagar Haveli',
  GA: 'Goa', GJ: 'Gujarat', HP: 'Himachal Pradesh', HR: 'Haryana',
  JH: 'Jharkhand', JK: 'Jammu & Kashmir', KA: 'Karnataka', KL: 'Kerala',
  LA: 'Ladakh', LD: 'Lakshadweep', MH: 'Maharashtra', ML: 'Meghalaya',
  MN: 'Manipur', MP: 'Madhya Pradesh', MZ: 'Mizoram', NL: 'Nagaland',
  OD: 'Odisha', OR: 'Odisha (Legacy)', PB: 'Punjab', PY: 'Puducherry',
  RJ: 'Rajasthan', SK: 'Sikkim', TG: 'Telangana', TN: 'Tamil Nadu',
  TR: 'Tripura', TS: 'Telangana (Legacy)', UA: 'Uttarakhand (Legacy)',
  UK: 'Uttarakhand', UP: 'Uttar Pradesh', WB: 'West Bengal',
};

export const VALIDATION_STATUS = {
  VALID: 'VALID',
  INVALID: 'INVALID',
  UNCERTAIN: 'UNCERTAIN',
  SPECIAL_OR_UNSUPPORTED: 'SPECIAL_OR_UNSUPPORTED',
};

/**
 * Normalize raw plate string (strip spaces, hyphens, dots, IND prefix if separated)
 * without altering any alphanumeric characters.
 */
export function normalizePlateText(raw) {
  if (!raw || typeof raw !== 'string') return '';
  let cleaned = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  // Strip leading "IND" hologram text if OCR picked it up before a valid state code
  if (cleaned.startsWith('IND') && cleaned.length >= 11) {
    const rest = cleaned.slice(3);
    if (INDIAN_STATE_CODES.has(rest.slice(0, 2)) || /^\d{2}BH/.test(rest)) {
      cleaned = rest;
    }
  }
  return cleaned;
}

/**
 * Validate a normalized Indian registration string.
 * @param {string} rawText
 * @param {object} [options]
 * @param {boolean} [options.hasAmbiguousChars]
 * @returns {object} Validation result with breakdown
 */
export function validateIndianPlate(rawText, options = {}) {
  const text = normalizePlateText(rawText);

  if (!text || text.length < 4) {
    return {
      status: VALIDATION_STATUS.INVALID,
      normalized: text,
      category: 'TOO_SHORT',
      reason: 'Insufficient characters for an Indian registration number.',
      parts: null,
    };
  }

  // 1. Bharat Series (BH): [YY 2 digits]BH[4 digits][1-2 letters] e.g. 22BH1234AA
  const bhMatch = text.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/);
  if (bhMatch) {
    const [, year, bh, number, series] = bhMatch;
    return {
      status: options.hasAmbiguousChars ? VALIDATION_STATUS.UNCERTAIN : VALIDATION_STATUS.VALID,
      normalized: text,
      category: 'BHARAT_SERIES',
      stateName: 'Bharat Series (All-India)',
      reason: 'Valid Bharat (BH) series registration format.',
      parts: { year, bh, number, series },
    };
  }

  // Alternate BH format seen in examples: BH[2 digits][1-2 letters][4 digits]
  const bhAltMatch = text.match(/^(BH)(\d{2})([A-Z]{1,2})(\d{4})$/);
  if (bhAltMatch) {
    const [, bh, code, series, number] = bhAltMatch;
    return {
      status: options.hasAmbiguousChars ? VALIDATION_STATUS.UNCERTAIN : VALIDATION_STATUS.VALID,
      normalized: text,
      category: 'BHARAT_SERIES_VARIANT',
      stateName: 'Bharat Series',
      reason: 'Matches BH registration variant.',
      parts: { bh, code, series, number },
    };
  }

  // 2. Standard Indian Format:
  //    - Delhi (DL) allows 1 or 2-digit RTO (e.g. DL8CAF1234, DL01AB1234)
  //    - All other Indian States/UTs require a 2-digit RTO (e.g. TR01E2157, WB12AB1234)
  const dlOneDigitMatch = text.length >= 7 ? text.match(/^(DL)(\d)([A-Z]{1,3})(\d{3,4})$/) : null;
  const stdTwoDigitMatch = text.length >= 8 ? text.match(/^([A-Z]{2})(\d{2})([A-Z]{1,3})(\d{3,4})$/) : null;
  const stdMatch = stdTwoDigitMatch || dlOneDigitMatch;

  if (stdMatch) {
    const [, state, rto, series, number] = stdMatch;
    if (INDIAN_STATE_CODES.has(state)) {
      if (options.hasAmbiguousChars) {
        return {
          status: VALIDATION_STATUS.UNCERTAIN,
          normalized: text,
          category: 'STANDARD_WITH_AMBIGUITY',
          stateName: STATE_NAMES[state],
          reason: `Matches ${state} format but contains visually ambiguous characters.`,
          parts: { state, rto, series, number },
        };
      }
      return {
        status: VALIDATION_STATUS.VALID,
        normalized: text,
        category: 'STANDARD',
        stateName: STATE_NAMES[state],
        reason: `Valid ${STATE_NAMES[state]} (${state}) registration format.`,
        parts: { state, rto, series, number },
      };
    }
    return {
      status: VALIDATION_STATUS.UNCERTAIN,
      normalized: text,
      category: 'UNKNOWN_STATE_CODE',
      reason: `State/UT code "${state}" is not a recognized Indian RTO prefix.`,
      parts: { state, rto, series, number },
    };
  }

  // 2a. Non-Delhi plate with only 1-digit RTO detected (e.g. TR0E2157 missing '1' in '01')
  const oneDigitNonDlMatch = text.length >= 7 ? text.match(/^([A-Z]{2})(\d)([A-Z]{1,3})(\d{3,4})$/) : null;
  if (oneDigitNonDlMatch && INDIAN_STATE_CODES.has(oneDigitNonDlMatch[1]) && oneDigitNonDlMatch[1] !== 'DL') {
    const [, state, rto, series, number] = oneDigitNonDlMatch;
    return {
      status: VALIDATION_STATUS.UNCERTAIN,
      normalized: text,
      category: 'INCOMPLETE_RTO',
      stateName: STATE_NAMES[state],
      reason: `${STATE_NAMES[state]} (${state}) requires a 2-digit RTO code (only 1 digit "${rto}" detected).`,
      parts: { state, rto, series, number },
    };
  }

  // 2b. Incomplete modern plate (only 1-2 trailing digits detected)
  const incompleteMatch = text.length >= 6 ? text.match(/^([A-Z]{2})(\d{1,2})([A-Z]{1,3})(\d{1,2})$/) : null;
  if (incompleteMatch && INDIAN_STATE_CODES.has(incompleteMatch[1])) {
    const [, state, rto, series, number] = incompleteMatch;
    return {
      status: VALIDATION_STATUS.UNCERTAIN,
      normalized: text,
      category: 'INCOMPLETE_NUMBER',
      stateName: STATE_NAMES[state],
      reason: `Incomplete registration number: modern Indian plates require 4 trailing digits (only ${number.length} detected).`,
      parts: { state, rto, series, number },
    };
  }

  // 3. Defence / Military plates: e.g. 21B123456A or 18D012345X
  const defenceMatch = text.match(/^(\d{2})([A-Z])(\d{5,6})([A-Z])$/);
  if (defenceMatch) {
    return {
      status: VALIDATION_STATUS.SPECIAL_OR_UNSUPPORTED,
      normalized: text,
      category: 'DEFENCE',
      reason: 'Matches Indian Defence / Military registration pattern.',
      parts: { year: defenceMatch[1], classCode: defenceMatch[2], serial: defenceMatch[3], check: defenceMatch[4] },
    };
  }

  // 4. Diplomatic plates: e.g. 123CD45, 45UN12, 77CC89
  const diplomaticMatch = text.match(/^(\d{1,3})(CD|CC|UN)(\d{1,4})$/);
  if (diplomaticMatch) {
    return {
      status: VALIDATION_STATUS.SPECIAL_OR_UNSUPPORTED,
      normalized: text,
      category: 'DIPLOMATIC',
      reason: 'Matches Diplomatic / Consular / UN registration pattern.',
      parts: { mission: diplomaticMatch[1], type: diplomaticMatch[2], serial: diplomaticMatch[3] },
    };
  }

  // 5. Legacy pre-1990 Indian plates: e.g. BMX1234, WBA1234, TRP999, DHD456
  //    Only verify known Indian state/regional legacy prefixes (or 2-letter INDIAN_STATE_CODES).
  const legacyMatch = text.match(/^([A-Z]{2,3})(\d{1,4})$/);
  if (legacyMatch) {
    const [, prefix, number] = legacyMatch;
    const isKnownLegacy =
      (prefix.length === 3 && INDIAN_LEGACY_PREFIXES.has(prefix)) ||
      (prefix.length === 2 && INDIAN_STATE_CODES.has(prefix));

    if (isKnownLegacy) {
      return {
        status: VALIDATION_STATUS.SPECIAL_OR_UNSUPPORTED,
        normalized: text,
        category: 'LEGACY_PRE_1990',
        stateName: INDIAN_STATE_CODES.has(prefix.slice(0, 2))
          ? `${STATE_NAMES[prefix.slice(0, 2)]} (Pre-1990 Legacy)`
          : 'Indian Pre-1990 Legacy Series',
        reason: `Verified legacy pre-1990 Indian registration format ("${prefix}").`,
        parts: { prefix, number },
      };
    }

    return {
      status: VALIDATION_STATUS.INVALID,
      normalized: text,
      category: 'UNKNOWN_LEGACY_PREFIX',
      reason: `Legacy prefix "${prefix}" is not a verified Indian state legacy code.`,
      parts: { prefix, number },
    };
  }

  // 6. Partial/Uncertain: starts with valid state code and has >= 6 chars but structure is off (e.g., extra/missing char)
  if (text.length >= 6 && INDIAN_STATE_CODES.has(text.slice(0, 2))) {
    return {
      status: VALIDATION_STATUS.UNCERTAIN,
      normalized: text,
      category: 'PARTIAL_OR_MALFORMED',
      stateName: STATE_NAMES[text.slice(0, 2)],
      reason: 'Starts with valid Indian state code but middle/trailing structure is irregular.',
      parts: null,
    };
  }

  return {
    status: VALIDATION_STATUS.INVALID,
    normalized: text,
    category: 'UNRECOGNIZED',
    reason: 'Does not match any known Indian registration format.',
    parts: null,
  };
}

/** Plate is acceptable for entry (valid or recognised special format). */
export function isAcceptablePlate(rawText) {
  const { status } = validateIndianPlate(rawText);
  return status === VALIDATION_STATUS.VALID || status === VALIDATION_STATUS.SPECIAL_OR_UNSUPPORTED;
}

/** Human-readable spacing, e.g. WB06J4432 → "WB 06 J 4432", 22BH1234AA → "22 BH 1234 AA". */
export function formatPlateDisplay(rawText) {
  const v = validateIndianPlate(rawText);
  if (!v.parts) return v.normalized || '';
  return Object.values(v.parts).filter(Boolean).join(' ');
}

export const VALIDATION_LABELS = {
  VALID: 'Valid Format',
  SPECIAL_OR_UNSUPPORTED: 'Special Format',
  UNCERTAIN: 'Check Format',
  INVALID: 'Invalid Format',
};
