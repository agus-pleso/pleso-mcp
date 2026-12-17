/**
 * Crisis resources. Pleso is not an emergency service; when a person may be at
 * risk, the assistant should surface these before (or instead of) therapist search.
 *
 * Every number below was checked on 2026-12-17 against the operator's own site or a
 * government page. Lines that could not be confirmed there are left out on purpose:
 * a wrong number is worse than none. Find A Helpline (findahelpline.com) is always
 * included as the live fallback.
 * RE-VERIFY THIS LIST BEFORE EACH RELEASE (see README → "Crisis resources").
 */

export interface CrisisLine {
  name: string;
  contact: string;
  note?: string;
  url?: string;
}

export interface CrisisResources {
  country: string;
  emergency_number: string;
  lines: CrisisLine[];
}

const FIND_A_HELPLINE: CrisisLine = {
  name: 'Find A Helpline (free, confidential helplines in 130+ countries)',
  contact: 'https://findahelpline.com',
  url: 'https://findahelpline.com',
};

const RESOURCES: Record<string, CrisisResources> = {
  UA: {
    country: 'Ukraine',
    emergency_number: '112 (or 103 for ambulance)',
    // Lifeline Ukraine (7333) is paused as of December 2026 and was removed.
    lines: [
      {
        name: 'Лінія підтримки «Людина в біді» — People in Need psychological support line, adults and children (free, 24/7)',
        contact: '0 800 21 01 60',
        url: 'https://howareu.com/hot-lines',
      },
      {
        name: 'Лінія психологічної допомоги НПА — National Psychological Association support line (free, every day)',
        contact: '0 800 100 102',
        url: 'https://help.npa-ua.org',
      },
    ],
  },
  PL: {
    country: 'Poland',
    emergency_number: '112',
    lines: [
      { name: 'Centrum Wsparcia — adults in mental crisis (free, 24/7)', contact: '800 70 2222', url: 'https://centrumwsparcia.pl' },
      { name: 'Kryzysowy Telefon Zaufania — adults in emotional crisis (free, 24/7)', contact: '116 123', url: 'https://116sos.pl' },
      { name: 'Telefon Zaufania dla Dzieci i Młodzieży — children & young people (free, 24/7)', contact: '116 111', url: 'https://116111.pl' },
    ],
  },
  RO: {
    country: 'Romania',
    emergency_number: '112',
    lines: [
      {
        name: 'Alianța Română de Prevenție a Suicidului — suicide prevention line (free)',
        contact: '0800 801 200',
        note: 'Open Friday, Saturday and Sunday, 19:00–07:00. Email: sos@antisuicid.ro.',
        url: 'https://antisuicid.ro',
      },
      {
        name: 'depreHUB Helpline — emotional support and counselling for adults (free, 24/7)',
        contact: '0374 456 420',
        url: 'https://deprehub.ro/obtine-suport/helpline/',
      },
    ],
  },
  MD: {
    country: 'Moldova',
    emergency_number: '112',
    lines: [
      {
        name: 'YK Support Line — young people up to 24 and their parents (free, 24/7)',
        contact: '0 800 800 22',
        url: 'https://yk.md',
      },
      {
        name: 'Linia Verde pentru Prevenirea Suicidului — suicide prevention by online chat and email',
        contact: 'https://pentruviata.md',
        note: 'Email: ajutor@pentruviata.md. Moldova has no national suicide-prevention phone line for adults; in danger call 112.',
        url: 'https://pentruviata.md',
      },
    ],
  },
  GB: {
    country: 'United Kingdom',
    emergency_number: '999 or 112',
    lines: [
      { name: 'Samaritans (free, 24/7)', contact: '116 123', url: 'https://www.samaritans.org' },
      { name: 'Shout — text support (free, 24/7)', contact: 'Text SHOUT to 85258', url: 'https://giveusashout.org' },
    ],
  },
  IE: {
    country: 'Ireland',
    emergency_number: '112 or 999',
    lines: [{ name: 'Samaritans Ireland (free, 24/7)', contact: '116 123', url: 'https://www.samaritans.org/ireland' }],
  },
  US: {
    country: 'United States',
    emergency_number: '911',
    lines: [{ name: '988 Suicide & Crisis Lifeline — call or text (free, 24/7)', contact: '988', url: 'https://988lifeline.org' }],
  },
  CA: {
    country: 'Canada',
    emergency_number: '911',
    lines: [{ name: '9-8-8 Suicide Crisis Helpline — call or text (24/7)', contact: '988', url: 'https://988.ca' }],
  },
  AU: {
    country: 'Australia',
    emergency_number: '000',
    lines: [
      { name: 'Lifeline — crisis support (24/7)', contact: '13 11 14', note: 'Text: 0477 13 11 14', url: 'https://www.lifeline.org.au' },
      { name: 'Suicide Call Back Service (free, 24/7)', contact: '1300 659 467', url: 'https://www.suicidecallbackservice.org.au' },
    ],
  },
  DE: {
    country: 'Germany',
    emergency_number: '112',
    lines: [{ name: 'TelefonSeelsorge (free, 24/7)', contact: '0800 111 0 111, 0800 111 0 222 or 116 123', url: 'https://www.telefonseelsorge.de' }],
  },
  AT: {
    country: 'Austria',
    emergency_number: '112',
    lines: [{ name: 'TelefonSeelsorge — emotional support (free, 24/7)', contact: '142', url: 'https://www.telefonseelsorge.at' }],
  },
  CH: {
    country: 'Switzerland',
    emergency_number: '112 (or 144 for ambulance)',
    lines: [{ name: 'Die Dargebotene Hand — emotional support (24/7)', contact: '143', note: 'English line: 0800 143 000, 18:00–23:00', url: 'https://www.143.ch' }],
  },
  ES: {
    country: 'Spain',
    emergency_number: '112',
    lines: [{ name: 'Línea 024 — Ministry of Health suicide line (free, 24/7)', contact: '024', url: 'https://www.sanidad.gob.es/linea024/home.htm' }],
  },
  FR: {
    country: 'France',
    emergency_number: '112',
    lines: [{ name: '3114 — national suicide prevention line (free, 24/7)', contact: '3114', url: 'https://3114.fr' }],
  },
  IT: {
    country: 'Italy',
    emergency_number: '112',
    lines: [{ name: 'Telefono Amico Italia — emotional support (24/7, standard call rate)', contact: '02 2327 2327', note: 'WhatsApp: 324 011 72 52, 18:00–21:00', url: 'https://www.telefonoamico.it' }],
  },
  PT: {
    country: 'Portugal',
    emergency_number: '112',
    lines: [{ name: 'Linha Nacional de Prevenção do Suicídio — national suicide prevention line (free, 24/7)', contact: '1411', url: 'https://www.sns24.gov.pt/servico/linha-nacional-de-prevencao-do-suicidio/' }],
  },
  NL: {
    country: 'Netherlands',
    emergency_number: '112',
    lines: [{ name: '113 Zelfmoordpreventie — suicide prevention line (free, 24/7)', contact: '113', url: 'https://www.113.nl' }],
  },
  BE: {
    country: 'Belgium',
    emergency_number: '112',
    lines: [
      { name: 'Zelfmoordlijn 1813 — suicide line, Dutch (free, 24/7)', contact: '1813', url: 'https://www.zelfmoord1813.be' },
      { name: 'Centre de Prévention du Suicide — suicide line, French', contact: '0800 32 123', url: 'https://www.preventionsuicide.be' },
    ],
  },
  CZ: {
    country: 'Czechia',
    emergency_number: '112',
    lines: [{ name: 'Linka první psychické pomoci — psychological first-aid line (free, 24/7)', contact: '116 123', url: 'https://www.linkapsychickepomoci.cz' }],
  },
  SK: {
    country: 'Slovakia',
    emergency_number: '112',
    lines: [{ name: 'Linka dôvery Nezábudka — crisis line (free, 24/7)', contact: '0800 800 566', url: 'https://www.linkanezabudka.sk' }],
  },
  HU: {
    country: 'Hungary',
    emergency_number: '112',
    lines: [{ name: 'Lelki Elsősegély Telefonszolgálat — emotional first aid (free, 24/7)', contact: '116 123', url: 'https://sos116-123.hu' }],
  },
  GR: {
    country: 'Greece',
    emergency_number: '112',
    lines: [{ name: 'Γραμμή Ψυχοκοινωνικής Υποστήριξης 10306 — psychosocial support line (free, 24/7)', contact: '10306', url: 'https://10306.gr' }],
  },
  LV: {
    country: 'Latvia',
    emergency_number: '112',
    lines: [{ name: 'Skalbes krīzes tālrunis — crisis phone (free, 24/7)', contact: '116 123', url: 'https://www.skalbes.lv' }],
  },
  LT: {
    country: 'Lithuania',
    emergency_number: '112',
    lines: [{ name: 'Vilties linija — emotional support for adults (free, 24/7)', contact: '116 123', url: 'https://www.viltieslinija.lt' }],
  },
  EE: {
    country: 'Estonia',
    emergency_number: '112',
    lines: [
      { name: 'Emotsionaalse toe telefon — emotional support line (Estonian, Russian, English)', contact: '116 123', note: 'Every day 10:00–24:00', url: 'https://peaasi.ee/kust-leida-abi/' },
      { name: 'Eluliin — emotional support at night', contact: '655 8088 (Estonian) or 655 5688 (Russian)', note: 'Every night 19:00–07:00', url: 'https://www.eluliin.ee' },
    ],
  },
  SE: {
    country: 'Sweden',
    emergency_number: '112',
    lines: [{ name: 'Mind Självmordslinjen — suicide line', contact: '90101', url: 'https://mind.se' }],
  },
  NO: {
    country: 'Norway',
    emergency_number: '113 (medical) or 112 (police)',
    lines: [
      { name: 'Mental Helse Hjelpetelefonen — helpline (free, 24/7)', contact: '116 123', url: 'https://mentalhelse.no/fa-hjelp/hjelpetelefonen/' },
      { name: 'Kirkens SOS — crisis line (24/7)', contact: '22 40 00 40', url: 'https://www.kirkens-sos.no' },
    ],
  },
  DK: {
    country: 'Denmark',
    emergency_number: '112',
    lines: [{ name: 'Livslinien — suicide prevention line', contact: '70 201 201', note: 'Every day 09:00–05:00', url: 'https://www.livslinien.dk' }],
  },
  FI: {
    country: 'Finland',
    emergency_number: '112',
    lines: [{ name: 'MIELI Kriisipuhelin — crisis line (24/7, standard call rate)', contact: '09 2525 0111', url: 'https://mieli.fi/tukea-ja-apua/kriisipuhelin/' }],
  },
};

/** Countries without a confirmed crisis line here, where 112 is still the right emergency number (EU-wide 112). */
const EMERGENCY_ONLY: Record<string, { country: string; emergency_number: string }> = {
  BG: { country: 'Bulgaria', emergency_number: '112' },
  HR: { country: 'Croatia', emergency_number: '112' },
  SI: { country: 'Slovenia', emergency_number: '112' },
  LU: { country: 'Luxembourg', emergency_number: '112' },
  MT: { country: 'Malta', emergency_number: '112' },
  CY: { country: 'Cyprus', emergency_number: '112' },
};

const ALIASES: Record<string, string> = {
  UK: 'GB', ENGLAND: 'GB', SCOTLAND: 'GB', WALES: 'GB', 'NORTHERN IRELAND': 'GB', 'UNITED KINGDOM': 'GB', BRITAIN: 'GB', 'GREAT BRITAIN': 'GB',
  UKRAINE: 'UA', 'УКРАЇНА': 'UA', 'УКРАИНА': 'UA', POLAND: 'PL', POLSKA: 'PL', ROMANIA: 'RO', 'ROMÂNIA': 'RO',
  MOLDOVA: 'MD', 'REPUBLIC OF MOLDOVA': 'MD', 'REPUBLICA MOLDOVA': 'MD', IRELAND: 'IE',
  USA: 'US', 'UNITED STATES': 'US', 'UNITED STATES OF AMERICA': 'US', AMERICA: 'US', CANADA: 'CA', AUSTRALIA: 'AU',
  GERMANY: 'DE', DEUTSCHLAND: 'DE', AUSTRIA: 'AT', 'ÖSTERREICH': 'AT', SWITZERLAND: 'CH', SCHWEIZ: 'CH', SUISSE: 'CH',
  SPAIN: 'ES', 'ESPAÑA': 'ES', FRANCE: 'FR', ITALY: 'IT', ITALIA: 'IT', PORTUGAL: 'PT',
  NETHERLANDS: 'NL', 'THE NETHERLANDS': 'NL', HOLLAND: 'NL', NEDERLAND: 'NL', BELGIUM: 'BE', 'BELGIË': 'BE', BELGIQUE: 'BE',
  CZECHIA: 'CZ', 'CZECH REPUBLIC': 'CZ', SLOVAKIA: 'SK', HUNGARY: 'HU', GREECE: 'GR',
  LATVIA: 'LV', LITHUANIA: 'LT', ESTONIA: 'EE', SWEDEN: 'SE', NORWAY: 'NO', DENMARK: 'DK', FINLAND: 'FI',
  BULGARIA: 'BG', CROATIA: 'HR', SLOVENIA: 'SI', LUXEMBOURG: 'LU', MALTA: 'MT', CYPRUS: 'CY',
};

/** Shown only when the country is unknown or not in the list. */
export const GENERIC_EMERGENCY = 'Your local emergency number (112 in Europe, 911 in North America)';

export function crisisResources(country?: string): {
  resources: CrisisResources | null;
  /** Country name and emergency number, when we know them even without a crisis line. */
  known: { country: string; emergency_number: string } | null;
  fallback: CrisisLine;
  supported: string[];
} {
  const key = (country ?? '').trim().toUpperCase();
  const code = RESOURCES[key] || EMERGENCY_ONLY[key] ? key : ALIASES[key];
  const resources = code ? (RESOURCES[code] ?? null) : null;
  return {
    resources,
    known: resources ?? (code ? (EMERGENCY_ONLY[code] ?? null) : null),
    fallback: FIND_A_HELPLINE,
    supported: Object.keys(RESOURCES),
  };
}

export const SAFETY_NOTE =
  'Pleso is an online therapy service, not an emergency service. If someone is in immediate danger or thinking about suicide or self-harm, contact local emergency services (112 in the EU/UK, 911 in North America) or a crisis line — use the get_crisis_resources tool or https://findahelpline.com.';

export const DISCLAIMER =
  'Results are based on the specializations therapists publish on Pleso. This is not a diagnosis or medical advice; the person should choose the therapist they feel comfortable with.';
