export interface StateInfo {
  code: string;
  name: string;
  status: 'active' | 'legacy' | 'alternate';
  note?: string;
}

export interface CompanyTypeInfo {
  code: string;
  shortLabel: string;
  fullLabel: string;
  scope: 'public' | 'private' | 'government' | 'nonprofit';
  liability: string;
  summary: string;
}

export const EARLIEST_COMPANY_YEAR = 1850; // Joint Stock Companies Act, 1850

export const MCA_STATES: Record<string, StateInfo> = {
  AN: { code: 'AN', name: 'Andaman & Nicobar Islands', status: 'active' },
  AP: { code: 'AP', name: 'Andhra Pradesh', status: 'active' },
  AR: { code: 'AR', name: 'Arunachal Pradesh', status: 'active' },
  AS: { code: 'AS', name: 'Assam', status: 'active' },
  BR: { code: 'BR', name: 'Bihar', status: 'active' },
  CH: { code: 'CH', name: 'Chandigarh', status: 'active' },
  CT: { code: 'CT', name: 'Chhattisgarh', status: 'active' },
  DD: {
    code: 'DD',
    name: 'Daman & Diu',
    status: 'legacy',
    note: 'Merged with Dadra & Nagar Haveli in 2020; retained on legacy CINs',
  },
  DL: { code: 'DL', name: 'Delhi', status: 'active' },
  DN: {
    code: 'DN',
    name: 'Dadra & Nagar Haveli',
    status: 'active',
    note: 'Dadra & Nagar Haveli and Daman & Diu',
  },
  GA: { code: 'GA', name: 'Goa', status: 'active' },
  GJ: { code: 'GJ', name: 'Gujarat', status: 'active' },
  HP: { code: 'HP', name: 'Himachal Pradesh', status: 'active' },
  HR: { code: 'HR', name: 'Haryana', status: 'active' },
  JH: { code: 'JH', name: 'Jharkhand', status: 'active' },
  JK: { code: 'JK', name: 'Jammu & Kashmir', status: 'active' },
  KA: { code: 'KA', name: 'Karnataka', status: 'active' },
  KL: { code: 'KL', name: 'Kerala', status: 'active' },
  LA: { code: 'LA', name: 'Ladakh', status: 'active' },
  LD: { code: 'LD', name: 'Lakshadweep', status: 'active' },
  MH: { code: 'MH', name: 'Maharashtra', status: 'active' },
  ML: { code: 'ML', name: 'Meghalaya', status: 'active' },
  MN: { code: 'MN', name: 'Manipur', status: 'active' },
  MP: { code: 'MP', name: 'Madhya Pradesh', status: 'active' },
  MZ: { code: 'MZ', name: 'Mizoram', status: 'active' },
  NL: { code: 'NL', name: 'Nagaland', status: 'active' },
  OD: { code: 'OD', name: 'Odisha', status: 'active' },
  OR: {
    code: 'OR',
    name: 'Odisha',
    status: 'legacy',
    note: 'Legacy Orissa code; newer filings use OD',
  },
  PB: { code: 'PB', name: 'Punjab', status: 'active' },
  PY: { code: 'PY', name: 'Puducherry', status: 'active' },
  RJ: { code: 'RJ', name: 'Rajasthan', status: 'active' },
  SK: { code: 'SK', name: 'Sikkim', status: 'active' },
  TG: { code: 'TG', name: 'Telangana', status: 'active' },
  TN: { code: 'TN', name: 'Tamil Nadu', status: 'active' },
  TR: { code: 'TR', name: 'Tripura', status: 'active' },
  TS: {
    code: 'TS',
    name: 'Telangana',
    status: 'alternate',
    note: 'Alternate Telangana code; standard MCA code is TG',
  },
  UP: { code: 'UP', name: 'Uttar Pradesh', status: 'active' },
  UR: {
    code: 'UR',
    name: 'Uttarakhand',
    status: 'legacy',
    note: 'Legacy code (Uttaranchal / Uttarakhand); newer filings use UT',
  },
  UT: { code: 'UT', name: 'Uttarakhand', status: 'active' },
  WB: { code: 'WB', name: 'West Bengal', status: 'active' },
};

export const STATE_TYPO_HINTS: Record<string, string> = {
  CG: "Chhattisgarh uses 'CT' in MCA CINs, not 'CG' (RTO/ISO code).",
  UK: "Uttarakhand uses 'UT' (or legacy 'UR') in MCA CINs, not 'UK'.",
  UA: "Uttarakhand uses 'UT' (or legacy 'UR') in MCA CINs, not 'UA'.",
  DH: "Use 'DN' (Dadra & Nagar Haveli) or 'DD' (Daman & Diu), not 'DH'.",
  TL: "Telangana uses 'TG' (or 'TS') in MCA CINs, not 'TL'.",
  ND: "Delhi uses 'DL' in MCA CINs, not 'ND'.",
  BL: "Karnataka / Bengaluru uses 'KA' in MCA CINs, not 'BL'.",
  MM: "Maharashtra / Mumbai uses 'MH' in MCA CINs, not 'MM'.",
  BO: "Maharashtra / Mumbai uses 'MH' in MCA CINs, not 'BO'.",
  CA: "West Bengal / Kolkata uses 'WB' in MCA CINs, not 'CA'.",
  MD: "Tamil Nadu / Chennai uses 'TN' in MCA CINs, not 'MD'.",
  HY: "Telangana / Hyderabad uses 'TG' (or legacy 'AP'), not 'HY'.",
  PO: "Puducherry uses 'PY' in MCA CINs, not 'PO'.",
};

export const MCA_COMPANY_TYPES: Record<string, CompanyTypeInfo> = {
  PTC: {
    code: 'PTC',
    shortLabel: 'Private Limited',
    fullLabel: 'Private Limited Company',
    scope: 'private',
    liability: 'Limited by shares',
    summary: 'Privately held company; restricts share transfers and caps members at 200.',
  },
  PLC: {
    code: 'PLC',
    shortLabel: 'Public Limited',
    fullLabel: 'Public Limited Company',
    scope: 'public',
    liability: 'Limited by shares',
    summary: 'Public company eligible to invite public shareholding (listed or unlisted).',
  },
  OPC: {
    code: 'OPC',
    shortLabel: 'One Person Company',
    fullLabel: 'One Person Company (OPC)',
    scope: 'private',
    liability: 'Limited by shares',
    summary: 'Single-member private company framework introduced under Companies Act, 2013.',
  },
  NPL: {
    code: 'NPL',
    shortLabel: 'Section 8 / Not-for-Profit',
    fullLabel: 'Not-for-Profit Company (Section 8)',
    scope: 'nonprofit',
    liability: 'Licensed non-profit',
    summary: 'Charitable/non-profit company formed for art, science, commerce, education, or welfare.',
  },
  FTC: {
    code: 'FTC',
    shortLabel: 'Foreign Subsidiary (Pvt)',
    fullLabel: 'Subsidiary of a Foreign Company',
    scope: 'private',
    liability: 'Limited by shares',
    summary: 'Indian private company incorporated as a subsidiary of an overseas corporate body.',
  },
  FLC: {
    code: 'FLC',
    shortLabel: 'Financial Lease (Public)',
    fullLabel: 'Financial Lease Company (Public Limited)',
    scope: 'public',
    liability: 'Limited by shares',
    summary: 'Public limited corporate entity classified for financial leasing operations.',
  },
  GOI: {
    code: 'GOI',
    shortLabel: 'Central Govt Company',
    fullLabel: 'Government of India Company (Central PSU)',
    scope: 'government',
    liability: 'Limited by shares',
    summary: 'Central Public Sector Enterprise majority-owned by the Government of India.',
  },
  SGC: {
    code: 'SGC',
    shortLabel: 'State Govt Company',
    fullLabel: 'State Government Company (State PSU)',
    scope: 'government',
    liability: 'Limited by shares',
    summary: 'State Public Sector Enterprise majority-owned by a State Government.',
  },
  GAP: {
    code: 'GAP',
    shortLabel: 'Guarantee Assoc. (Public)',
    fullLabel: 'Public Company Limited by Guarantee',
    scope: 'public',
    liability: 'Limited by guarantee',
    summary: 'Public association or chamber where member liability is capped by a fixed guarantee.',
  },
  GAT: {
    code: 'GAT',
    shortLabel: 'Guarantee Assoc. (Private)',
    fullLabel: 'Private Company Limited by Guarantee',
    scope: 'private',
    liability: 'Limited by guarantee',
    summary: 'Private association where member liability is capped by a guaranteed contribution.',
  },
  ULL: {
    code: 'ULL',
    shortLabel: 'Unlimited Public',
    fullLabel: 'Public Company with Unlimited Liability',
    scope: 'public',
    liability: 'Unlimited liability',
    summary: 'Public company where shareholders carry unlimited personal liability on winding up.',
  },
  ULT: {
    code: 'ULT',
    shortLabel: 'Unlimited Private',
    fullLabel: 'Private Company with Unlimited Liability',
    scope: 'private',
    liability: 'Unlimited liability',
    summary: 'Private company where members carry unlimited personal liability on winding up.',
  },
};

export const COMPANY_TYPE_TYPO_HINTS: Record<string, string> = {
  PVT: "Private Limited Companies use 'PTC' in MCA CINs, not 'PVT'.",
  PUB: "Public Limited Companies use 'PLC' in MCA CINs, not 'PUB'.",
  LTD: "Use 'PTC' (Private Limited) or 'PLC' (Public Limited), not 'LTD'.",
  LLP: "LLPs do not have a 21-char CIN — they use a 7-char LLPIN (e.g., AAA-1234).",
  SEC: "Section 8 Not-for-Profit companies use 'NPL', not 'SEC'.",
  NPO: "Not-for-Profit companies use 'NPL', not 'NPO'.",
  NGO: "Section 8 companies use 'NPL', not 'NGO'.",
  GOV: "Government companies use 'GOI' (Central Govt) or 'SGC' (State Govt), not 'GOV'.",
  PSU: "Public Sector Undertakings use 'GOI' (Central) or 'SGC' (State), not 'PSU'.",
  FCO: "Indian subsidiaries of foreign companies use 'FTC', not 'FCO'.",
};

export const NIC_2008_DIVISIONS: Record<string, string> = {
  '01': 'Crop & animal production, hunting & related services',
  '02': 'Forestry & logging',
  '03': 'Fishing & aquaculture',
  '05': 'Mining of coal & lignite',
  '06': 'Extraction of crude petroleum & natural gas',
  '07': 'Mining of metal ores',
  '08': 'Other mining & quarrying',
  '09': 'Mining support service activities',
  '10': 'Manufacture of food products',
  '11': 'Manufacture of beverages',
  '12': 'Manufacture of tobacco products',
  '13': 'Manufacture of textiles',
  '14': 'Manufacture of wearing apparel',
  '15': 'Manufacture of leather & related products',
  '16': 'Manufacture of wood & cork products (except furniture)',
  '17': 'Manufacture of paper & paper products',
  '18': 'Printing & reproduction of recorded media',
  '19': 'Manufacture of coke & refined petroleum products',
  '20': 'Manufacture of chemicals & chemical products',
  '21': 'Manufacture of pharmaceuticals & medicinal botanicals',
  '22': 'Manufacture of rubber & plastics products',
  '23': 'Manufacture of other non-metallic mineral products',
  '24': 'Manufacture of basic metals',
  '25': 'Manufacture of fabricated metal products',
  '26': 'Manufacture of computer, electronic & optical products',
  '27': 'Manufacture of electrical equipment',
  '28': 'Manufacture of machinery & equipment n.e.c.',
  '29': 'Manufacture of motor vehicles, trailers & semi-trailers',
  '30': 'Manufacture of other transport equipment',
  '31': 'Manufacture of furniture',
  '32': 'Other manufacturing',
  '33': 'Repair & installation of machinery and equipment',
  '35': 'Electricity, gas, steam & air conditioning supply',
  '36': 'Water collection, treatment & supply',
  '37': 'Sewerage',
  '38': 'Waste collection, treatment, disposal & recovery',
  '39': 'Remediation & other waste management services',
  '41': 'Construction of buildings',
  '42': 'Civil engineering',
  '43': 'Specialized construction activities',
  '45': 'Wholesale & retail trade and repair of motor vehicles',
  '46': 'Wholesale trade (except motor vehicles)',
  '47': 'Retail trade (except motor vehicles)',
  '49': 'Land transport & transport via pipelines',
  '50': 'Water transport',
  '51': 'Air transport',
  '52': 'Warehousing & support activities for transportation',
  '53': 'Postal & courier activities',
  '55': 'Accommodation',
  '56': 'Food & beverage service activities',
  '58': 'Publishing activities',
  '59': 'Motion picture, video, television & music publishing',
  '60': 'Broadcasting & programming activities',
  '61': 'Telecommunications',
  '62': 'Computer programming, consultancy & related activities',
  '63': 'Information service activities',
  '64': 'Financial service activities (except insurance/pension)',
  '65': 'Insurance, reinsurance & pension funding',
  '66': 'Activities auxiliary to financial & insurance services',
  '68': 'Real estate activities',
  '69': 'Legal & accounting activities',
  '70': 'Head offices & management consultancy activities',
  '71': 'Architecture, engineering, technical testing & analysis',
  '72': 'Scientific research & development',
  '73': 'Advertising & market research',
  '74': 'Other professional, scientific & technical activities',
  '75': 'Veterinary activities',
  '77': 'Rental & leasing activities',
  '78': 'Employment activities',
  '79': 'Travel agency, tour operator & reservation services',
  '80': 'Security & investigation activities',
  '81': 'Services to buildings & landscape activities',
  '82': 'Office administrative & business support activities',
  '84': 'Public administration, defence & compulsory social security',
  '85': 'Education',
  '86': 'Human health activities',
  '87': 'Residential care activities',
  '88': 'Social work activities without accommodation',
  '90': 'Creative, arts & entertainment activities',
  '91': 'Libraries, archives, museums & cultural activities',
  '92': 'Gambling & betting activities',
  '93': 'Sports, amusement & recreation activities',
  '94': 'Activities of membership organisations',
  '95': 'Repair of computers, personal & household goods',
  '96': 'Other personal service activities',
  '97': 'Households as employers of domestic personnel',
  '98': 'Undifferentiated household goods & services for own use',
  '99': 'Extraterritorial organisations & bodies',
};

export const NIC_2004_LEGACY_DIVISIONS: Record<string, string> = {
  '15': 'Manufacture of food products & beverages',
  '17': 'Manufacture of textiles',
  '18': 'Manufacture of wearing apparel',
  '24': 'Manufacture of chemicals & chemical products',
  '29': 'Manufacture of machinery & equipment n.e.c.',
  '31': 'Manufacture of electrical machinery & apparatus',
  '34': 'Manufacture of motor vehicles, trailers & semi-trailers',
  '40': 'Electricity, gas, steam & hot water supply',
  '45': 'Construction',
  '51': 'Wholesale trade & commission trade (except motor vehicles)',
  '52': 'Retail trade & repair of personal/household goods',
  '60': 'Land transport & transport via pipelines',
  '64': 'Post & telecommunications',
  '65': 'Financial intermediation (except insurance/pension)',
  '67': 'Activities auxiliary to financial intermediation',
  '72': 'Computer & related activities',
  '74': 'Other business activities',
  '80': 'Education',
  '85': 'Health & social work',
};

export const COMMON_MCA_NIC_CODES: Record<string, { label: string; standard: string }> = {
  '17110': {
    label: 'Preparation & spinning of textile fibres (incl. weaving)',
    standard: 'NIC-2004',
  },
  '40101': {
    label: 'Generation & transmission of electric energy',
    standard: 'NIC-2004',
  },
  '45200': {
    label: 'Building of complete constructions or parts; civil engineering',
    standard: 'NIC-2004',
  },
  '51909': {
    label: 'Other wholesale trade n.e.c.',
    standard: 'NIC-2004',
  },
  '62011': {
    label: 'Writing, modifying & testing of computer programs',
    standard: 'NIC-2008',
  },
  '62013': {
    label: 'Providing software support & maintenance',
    standard: 'NIC-2008',
  },
  '62099': {
    label: 'Other IT & computer service activities n.e.c.',
    standard: 'NIC-2008',
  },
  '65999': {
    label: 'Other financial intermediation n.e.c.',
    standard: 'NIC-2004',
  },
  '70109': {
    label: 'Real estate activities on fee or contract basis',
    standard: 'NIC-2004',
  },
  '72200': {
    label: 'Software publishing, consultancy & supply',
    standard: 'NIC-2004',
  },
  '72900': {
    label: 'Other computer & related activities',
    standard: 'NIC-2004',
  },
  '74140': {
    label: 'Business & management consultancy activities',
    standard: 'NIC-2004',
  },
  '74899': {
    label: 'Other business activities n.e.c.',
    standard: 'NIC-1998/2004',
  },
  '74900': {
    label: 'Other business & professional services n.e.c.',
    standard: 'MCA Legacy',
  },
  '74999': {
    label: 'Other business activities n.e.c. (MCA catch-all)',
    standard: 'MCA / NIC-2004',
  },
  '99999': {
    label: 'Unspecified / legacy multi-sector corporate classification',
    standard: 'MCA Legacy',
  },
};

export interface NicDecoded {
  code: string;
  division: string;
  description: string;
  standardHint: string;
}

export function describeNicCode(nic5: string, year: number | null): NicDecoded {
  const exact = COMMON_MCA_NIC_CODES[nic5];
  if (exact) {
    return {
      code: nic5,
      division: nic5.slice(0, 2),
      description: exact.label,
      standardHint: exact.standard,
    };
  }

  const div = nic5.slice(0, 2);
  const nic2004 = NIC_2004_LEGACY_DIVISIONS[div];
  const nic2008 = NIC_2008_DIVISIONS[div];

  // MCA continued assigning NIC-2004 codes on pre-2009 incorporations (and many 2009-2013 filings)
  if (year !== null && year <= 2008 && nic2004) {
    return {
      code: nic5,
      division: div,
      description: nic2004,
      standardHint:
        nic2008 && nic2008 !== nic2004
          ? `NIC-2004 Div ${div} (NIC-2008 Div ${div}: ${nic2008})`
          : `NIC-2004 Div ${div}`,
    };
  }

  if (nic2008) {
    return {
      code: nic5,
      division: div,
      description: nic2008,
      standardHint:
        nic2004 && nic2004 !== nic2008
          ? `NIC-2008 Div ${div} (Legacy NIC-2004: ${nic2004})`
          : `NIC-2008 Div ${div}`,
    };
  }

  if (nic2004) {
    return {
      code: nic5,
      division: div,
      description: nic2004,
      standardHint: `NIC-2004 Div ${div}`,
    };
  }

  return {
    code: nic5,
    division: div,
    description: `Unmapped / legacy NIC division ${div}`,
    standardHint: 'MCA Historic',
  };
}
