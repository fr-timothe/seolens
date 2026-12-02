// ==============================================================
// Name:    checks/lang-codes
// Goal:    Validate hreflang values and <html lang>: an ISO 639-1
//          language, then an optional ISO 15924 script and an optional
//          ISO 3166-1 alpha-2 region ("en", "es-MX", "zh-Hant-TW").
// Exports: ISO_639_1, ISO_3166_1, hreflangProblem, langProblem
// ==============================================================

/** ISO 639-1 language codes (Library of Congress list, deprecated "bh" left out). */
export const ISO_639_1: ReadonlySet<string> = new Set(
  (
    'aa ab ae af ak am an ar as av ay az ba be bg bi bm bn bo br bs ca ce ch co cr cs cu cv cy da de ' +
    'dv dz ee el en eo es et eu fa ff fi fj fo fr fy ga gd gl gn gu gv ha he hi ho hr ht hu hy hz ia ' +
    'id ie ig ii ik io is it iu ja jv ka kg ki kj kk kl km kn ko kr ks ku kv kw ky la lb lg li ln lo ' +
    'lt lu lv mg mh mi mk ml mn mr ms mt my na nb nd ne ng nl nn no nr nv ny oc oj om or os pa pi pl ' +
    'ps pt qu rm rn ro ru rw sa sc sd se sg si sk sl sm sn so sq sr ss st su sv sw ta te tg th ti tk ' +
    'tl tn to tr ts tt tw ty ug uk ur uz ve vi vo wa wo xh yi yo za zh zu'
  ).split(' '),
);

/** ISO 3166-1 alpha-2 country codes, the 249 officially assigned. */
export const ISO_3166_1: ReadonlySet<string> = new Set(
  (
    'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS ' +
    'BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE ' +
    'EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM ' +
    'HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC ' +
    'LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA ' +
    'NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW ' +
    'SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO ' +
    'TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'
  ).split(' '),
);

/** Regions people often write that ISO 3166-1 spells otherwise. */
const REGION_HINTS: Readonly<Record<string, string>> = { UK: 'GB', EL: 'GR' };

/**
 * Why `code` is not a valid hreflang value, or null when it is.
 * Accepts "x-default", "ll", "ll-RR", "ll-Ssss" and "ll-Ssss-RR" (Google Search Central, hreflang).
 */
export function hreflangProblem(code: string): string | null {
  if (code.toLowerCase() === 'x-default') return null;
  if (code.includes('_')) return `${code}: use a hyphen, not an underscore`;
  const parts = code.split('-');
  const [lang = '', ...rest] = parts;
  if (!ISO_639_1.has(lang.toLowerCase())) {
    if (ISO_3166_1.has(lang.toUpperCase()) && rest.length === 0) {
      return `${code}: a country code alone is not enough, start with a language (for example en-${lang.toUpperCase()})`;
    }
    return `${code}: ${lang} is not an ISO 639-1 language code`;
  }
  let i = 0;
  if (rest[i] !== undefined && /^[a-z]{4}$/i.test(rest[i] ?? '')) i += 1;
  const region = rest[i];
  if (region !== undefined) {
    const upper = region.toUpperCase();
    if (!ISO_3166_1.has(upper)) {
      const hint = REGION_HINTS[upper];
      return hint
        ? `${code}: ${region} is not a region code, use ${hint}`
        : `${code}: ${region} is not an ISO 3166-1 region code`;
    }
    i += 1;
  }
  if (i < rest.length) return `${code}: unexpected part ${rest.slice(i).join('-')}`;
  return null;
}

/**
 * Why `<html lang>` is not valid, or null. Looser than hreflang: BCP 47 also allows
 * three-letter languages ("fil") and longer subtags, so only two-letter languages are checked.
 */
export function langProblem(code: string): string | null {
  if (!/^[a-z]{2,3}(-[a-z0-9]{1,8})*$/i.test(code)) return `${code} is not a language tag`;
  const lang = code.split('-')[0] ?? '';
  if (lang.length === 2 && !ISO_639_1.has(lang.toLowerCase())) return `${lang} is not an ISO 639-1 language code`;
  return null;
}
