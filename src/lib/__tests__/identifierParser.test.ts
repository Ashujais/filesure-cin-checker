import { describe, expect, it } from 'vitest';
import {
  exportResultsToCsv,
  generateStressBatch,
  parseBatchInput,
  parseIdentifier,
} from '../identifierParser';

describe('parseIdentifier — valid CINs', () => {
  it('decodes the Reliance Industries CIN from the assignment spec using NIC-2004 textile context', () => {
    const res = parseIdentifier('L17110MH1973PLC019786', 1, 2026);
    expect(res.isValid).toBe(true);
    expect(res.status).toBe('valid');
    expect(res.identifierType).toBe('CIN');
    expect(res.entityKind).toBe('Company');
    expect(res.listingStatus).toBe('Listed');
    expect(res.stateCode).toBe('MH');
    expect(res.stateName).toBe('Maharashtra');
    expect(res.yearOfIncorporation).toBe(1973);
    expect(res.companyTypeCode).toBe('PLC');
    expect(res.companyTypeLabel).toBe('Public Limited Company');
    expect(res.nicDecoded?.description.toLowerCase()).toContain('textile');
  });

  it('decodes all major MCA company type codes accurately', () => {
    const cases: Array<[string, string, string]> = [
      ['U72900TG2020PTC146598', 'PTC', 'Private Limited Company'],
      ['U22100MP2017OPC043595', 'OPC', 'One Person Company (OPC)'],
      ['L40101DL1975GOI007966', 'GOI', 'Government of India Company (Central PSU)'],
      ['U40109KA2002SGC030482', 'SGC', 'State Government Company (State PSU)'],
      ['U99999DL1956NPL002635', 'NPL', 'Not-for-Profit Company (Section 8)'],
      ['U74999TG2017FTC116069', 'FTC', 'Subsidiary of a Foreign Company'],
      ['U65910MH1995FLC084111', 'FLC', 'Financial Lease Company (Public Limited)'],
      ['U91110MH1988GAP047123', 'GAP', 'Public Company Limited by Guarantee'],
      ['U91110MH2011GAT123456', 'GAT', 'Private Company Limited by Guarantee'],
      ['U74140DL2001ULL110110', 'ULL', 'Public Company with Unlimited Liability'],
      ['U74140DL2001ULT110111', 'ULT', 'Private Company with Unlimited Liability'],
    ];

    for (const [cin, code, expectedLabel] of cases) {
      const res = parseIdentifier(cin, 1, 2026);
      expect(res.isValid).toBe(true);
      expect(res.companyTypeCode).toBe(code);
      expect(res.companyTypeLabel).toBe(expectedLabel);
    }
  });

  it('supports legacy, alternate, and newer state/UT codes plus pre-1900 companies', () => {
    expect(parseIdentifier('L99999MH1863PLC000002', 1, 2026).isValid).toBe(true);
    expect(parseIdentifier('U15312OR1947PTC000123', 1, 2026).stateName).toBe('Odisha');
    expect(parseIdentifier('U70109OD2016PTC025765', 1, 2026).stateName).toBe('Odisha');
    expect(parseIdentifier('U74910UR2022PTC014916', 1, 2026).stateName).toBe('Uttarakhand');
    expect(parseIdentifier('U31001UT2025PTC020301', 1, 2026).stateName).toBe('Uttarakhand');
    expect(parseIdentifier('U62013LA2022PTC000101', 1, 2026).stateName).toBe('Ladakh');
    expect(parseIdentifier('U62013CT2022PTC000101', 1, 2026).stateName).toBe('Chhattisgarh');
    expect(parseIdentifier('U62013DN2022PTC000101', 1, 2026).stateName).toBe('Dadra & Nagar Haveli');
    expect(parseIdentifier('U62013DD2015PTC000101', 1, 2026).stateName).toBe('Daman & Diu');
    expect(parseIdentifier('U72900TS2020PTC146598', 1, 2026).stateName).toBe('Telangana');
  });

  it('normalizes lowercase, padding whitespace, and invisible characters', () => {
    const res = parseIdentifier('  \u200Bl17110mh1973plc019786\u00A0 ', 3, 2026);
    expect(res.isValid).toBe(true);
    expect(res.normalized).toBe('L17110MH1973PLC019786');
    expect(res.normalizationNotes.length).toBeGreaterThan(0);
  });
});

describe('parseIdentifier — valid LLPINs', () => {
  it('decodes standard LLPINs like AAA-1234', () => {
    const res = parseIdentifier('AAA-1234', 2, 2026);
    expect(res.isValid).toBe(true);
    expect(res.status).toBe('valid');
    expect(res.identifierType).toBe('LLPIN');
    expect(res.entityKind).toBe('LLP');
    expect(res.listingStatus).toBe('Unlisted');
    expect(res.stateName).toBe('Not encoded');
    expect(res.yearDisplay).toBe('Not encoded');
    expect(res.companyTypeLabel).toBe('Limited Liability Partnership');
  });

  it('accepts lowercase LLPIN and normalizes to uppercase', () => {
    const res = parseIdentifier('aab-0042', 1, 2026);
    expect(res.isValid).toBe(true);
    expect(res.normalized).toBe('AAB-0042');
  });
});

describe('parseIdentifier — tricky inputs & exact diagnostics', () => {
  it('flags missing hyphen in LLPIN and offers a 1-click fix', () => {
    const res = parseIdentifier('AAA1234', 1, 2026);
    expect(res.isValid).toBe(false);
    expect(res.identifierType).toBe('LLPIN');
    expect(res.errors[0].message.toLowerCase()).toContain('hyphen');
    expect(res.suggestedFix).toBe('AAA-1234');
  });

  it('flags Unicode en-dash in LLPIN and offers a 1-click fix', () => {
    const res = parseIdentifier('AAA–1234', 1, 2026);
    expect(res.isValid).toBe(false);
    expect(res.identifierType).toBe('LLPIN');
    expect(res.errors[0].message.toLowerCase()).toContain('unicode dash');
    expect(res.suggestedFix).toBe('AAA-1234');
  });

  it('rejects all-zero LLPIN serial AAA-0000 and all-zero CIN serial 000000', () => {
    const llpZero = parseIdentifier('AAA-0000', 1, 2026);
    expect(llpZero.isValid).toBe(false);
    expect(llpZero.errors[0].message).toContain('0000');

    const cinZero = parseIdentifier('U62013MH2020PTC000000', 2, 2026);
    expect(cinZero.isValid).toBe(false);
    expect(cinZero.errors.some((e) => e.segment === 'serial')).toBe(true);
  });

  it('rejects NIC division 00 as invalid', () => {
    const res = parseIdentifier('U00000MH2020PTC123456', 1, 2026);
    expect(res.isValid).toBe(false);
    expect(res.errors.some((e) => e.segment === 'nic')).toBe(true);
  });

  it('pinpoints near-miss CIN lengths by segment (e.g. 20 chars short ROC serial or 2-digit year)', () => {
    const shortSerial = parseIdentifier('L17110MH1973PLC01978', 1, 2026);
    expect(shortSerial.isValid).toBe(false);
    expect(shortSerial.errors.some((e) => e.segment === 'length')).toBe(true);
    expect(shortSerial.errors.some((e) => e.message.includes('ROC registration number'))).toBe(true);

    const shortYear = parseIdentifier('L17110MH73PLC019786', 2, 2026);
    expect(shortYear.isValid).toBe(false);
    expect(shortYear.errors.some((e) => e.message.includes('Incorporation year'))).toBe(true);
  });

  it('detects OCR lookalike typos and multiple simultaneous errors', () => {
    const res = parseIdentifier('L1711OMH2099XYZ000000', 1, 2026);
    expect(res.isValid).toBe(false);
    expect(res.errors.some((e) => e.segment === 'nic' && e.hint?.includes("'0'"))).toBe(true);
    expect(res.errors.some((e) => e.segment === 'year' && e.message.includes('future'))).toBe(true);
    expect(res.errors.some((e) => e.segment === 'companyType')).toBe(true);
    expect(res.errors.some((e) => e.segment === 'serial')).toBe(true);
  });

  it('gives specific MCA guidance for common wrong state/type abbreviations', () => {
    const cg = parseIdentifier('U62013CG2020PTC123456', 1, 2026);
    expect(cg.isValid).toBe(false);
    expect(cg.errors[0].hint).toContain('CT');

    const pvt = parseIdentifier('U62013MH2020PVT123456', 1, 2026);
    expect(pvt.isValid).toBe(false);
    expect(pvt.errors[0].hint).toContain('PTC');
  });

  it('blocks Listed OPC as a legal contradiction, while treating Listed PTC and pre-2014 OPC as compliance notes', () => {
    const listedOpc = parseIdentifier('L74999MH2020OPC123456', 1, 2026);
    expect(listedOpc.isValid).toBe(false);
    expect(listedOpc.errors.some((e) => e.segment === 'crossCheck')).toBe(true);

    const listedPtc = parseIdentifier('L17110MH1973PTC019786', 2, 2026);
    expect(listedPtc.isValid).toBe(true);
    expect(listedPtc.status).toBe('warning');
    expect(listedPtc.warnings[0].hint?.toLowerCase()).toContain('debt-listed');

    const pre2014Opc = parseIdentifier('U74999MH2010OPC123456', 3, 2026);
    expect(pre2014Opc.isValid).toBe(true);
    expect(pre2014Opc.status).toBe('warning');
    expect(pre2014Opc.warnings[0].hint?.toLowerCase()).toContain('converted');
  });

  it('recognizes FCRNs like F04662 and internal-space CINs with suggested fix', () => {
    const fcrn = parseIdentifier('F04662', 1, 2026);
    expect(fcrn.isValid).toBe(false);
    expect(fcrn.errors[0].message).toContain('Foreign Company Registration Number');

    const spaced = parseIdentifier('L17110 MH 1973 PLC 019786', 2, 2026);
    expect(spaced.isValid).toBe(false);
    expect(spaced.suggestedFix).toBe('L17110MH1973PLC019786');
  });
});

describe('parseBatchInput — empty, duplicates, 500 lines & CSV export', () => {
  it('handles empty input and skips blank lines while preserving 1-based line numbers', () => {
    const empty = parseBatchInput('   \n\n  ');
    expect(empty.items).toHaveLength(0);
    expect(empty.summary.blankLinesSkipped).toBe(3);

    const mixed = parseBatchInput('\nL17110MH1973PLC019786\n\nAAA-1234\nL17110MH1973PLC019786');
    expect(mixed.items).toHaveLength(3);
    expect(mixed.items[0].lineNumber).toBe(2);
    expect(mixed.items[1].lineNumber).toBe(4);
    expect(mixed.items[2].lineNumber).toBe(5);
    expect(mixed.items[2].duplicateOfLine).toBe(2);
    expect(mixed.summary.duplicateCount).toBe(1);
  });

  it('parses a 500-line batch cleanly and rapidly and exports valid CSV', () => {
    const raw500 = generateStressBatch(500);
    const batch = parseBatchInput(raw500, 2026);
    expect(batch.items).toHaveLength(500);
    expect(batch.summary.validCount).toBeGreaterThan(350);
    expect(batch.summary.invalidCount).toBeGreaterThan(30);
    expect(batch.summary.llpCount).toBeGreaterThan(50);
    expect(batch.summary.parseDurationMs).toBeLessThan(250);

    const csv = exportResultsToCsv(batch.items.slice(0, 5));
    expect(csv.split('\r\n')).toHaveLength(6);
    expect(csv).toContain('Listing Status,State,Year of Incorporation,Company Type');
  });
});
