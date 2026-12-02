// ==============================================================
// Name:    checks/schema-rules
// Goal:    Required and recommended properties of the common Google rich
//          result types, from Google Search Central's structured data
//          docs. When a doc is unclear about "required", the property is
//          listed as recommended, so it can only warn.
// Exports: SchemaRule, SCHEMA_RULES, ruleFor, hasValue, missingRequired,
//          missingRecommended
// Depends: checks/jsonld
// ==============================================================
import { isObject, type JsonObject } from './jsonld';

export interface SchemaRule {
  /** The type the rule is written for ("Article" also covers NewsArticle). */
  name: string;
  doc: string;
  /** Each entry is required; an array entry means "one of these". */
  required: readonly (string | readonly string[])[];
  recommended: readonly string[];
  /** Required properties of nested items, as dotted paths ("mainEntity[0].acceptedAnswer"). */
  nested?: (item: JsonObject) => string[];
}

// https://developers.google.com/search/docs/appearance/structured-data/article
// No required property; every listed property is recommended.
const ARTICLE: SchemaRule = {
  name: 'Article',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/article',
  required: [],
  recommended: ['headline', 'image', 'datePublished', 'dateModified', 'author'],
};

// https://developers.google.com/search/docs/appearance/structured-data/breadcrumb
// itemListElement with at least two ListItems; each needs name and position, and item except the last.
const BREADCRUMB: SchemaRule = {
  name: 'BreadcrumbList',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/breadcrumb',
  required: ['itemListElement'],
  recommended: [],
  nested: (item) => {
    const list = item['itemListElement'];
    if (!Array.isArray(list)) return [];
    const out: string[] = list.length < 2 ? ['itemListElement (at least 2 items)'] : [];
    list.forEach((entry, i) => {
      const li = isObject(entry) ? entry : {};
      for (const key of ['name', 'position']) {
        if (!hasValue(li[key]) && !(key === 'name' && isObject(li['item']) && hasValue(li['item']['name']))) {
          out.push(`itemListElement[${i}].${key}`);
        }
      }
      if (i < list.length - 1 && !hasValue(li['item'])) out.push(`itemListElement[${i}].item`);
    });
    return out;
  },
};

// https://developers.google.com/search/docs/appearance/structured-data/product-snippet
// name, plus one of review, aggregateRating or offers. The others are listed as recommended here.
const PRODUCT: SchemaRule = {
  name: 'Product',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/product-snippet',
  required: ['name', ['review', 'aggregateRating', 'offers']],
  recommended: ['image', 'description', 'brand', 'offers'],
};

// https://developers.google.com/search/docs/appearance/structured-data/faqpage
// mainEntity of Questions; each Question needs name and acceptedAnswer, each Answer needs text.
const FAQ: SchemaRule = {
  name: 'FAQPage',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/faqpage',
  required: ['mainEntity'],
  recommended: [],
  nested: (item) => {
    const raw = item['mainEntity'];
    const list = Array.isArray(raw) ? raw : raw === undefined ? [] : [raw];
    const out: string[] = [];
    list.forEach((q, i) => {
      const question = isObject(q) ? q : {};
      if (!hasValue(question['name'])) out.push(`mainEntity[${i}].name`);
      const answer = question['acceptedAnswer'];
      if (!hasValue(answer)) out.push(`mainEntity[${i}].acceptedAnswer`);
      else if (isObject(answer) && !hasValue(answer['text'])) out.push(`mainEntity[${i}].acceptedAnswer.text`);
    });
    return out;
  },
};

// https://developers.google.com/search/docs/appearance/structured-data/recipe
const RECIPE: SchemaRule = {
  name: 'Recipe',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/recipe',
  required: ['name', 'image'],
  recommended: ['author', 'datePublished', 'description', 'recipeIngredient', 'recipeInstructions', 'totalTime', 'recipeYield', 'aggregateRating'],
};

// https://developers.google.com/search/docs/appearance/structured-data/event
const EVENT: SchemaRule = {
  name: 'Event',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/event',
  required: ['name', 'startDate', 'location'],
  recommended: ['description', 'endDate', 'eventStatus', 'eventAttendanceMode', 'image', 'offers', 'organizer', 'performer'],
};

// https://developers.google.com/search/docs/appearance/structured-data/organization
// No required property.
const ORGANIZATION: SchemaRule = {
  name: 'Organization',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/organization',
  required: [],
  recommended: ['name', 'url', 'logo', 'sameAs'],
};

// https://developers.google.com/search/docs/appearance/structured-data/local-business
const LOCAL_BUSINESS: SchemaRule = {
  name: 'LocalBusiness',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/local-business',
  required: ['name', 'address'],
  recommended: ['url', 'telephone', 'geo', 'openingHoursSpecification', 'priceRange', 'image'],
};

// https://developers.google.com/search/docs/appearance/structured-data/video
const VIDEO: SchemaRule = {
  name: 'VideoObject',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/video',
  required: ['name', 'thumbnailUrl', 'uploadDate'],
  recommended: ['description', 'duration', 'contentUrl', 'embedUrl'],
};

// https://developers.google.com/search/docs/appearance/structured-data/review-snippet
// A standalone Review names the item reviewed, its author and a rating with a value.
const REVIEW: SchemaRule = {
  name: 'Review',
  doc: 'https://developers.google.com/search/docs/appearance/structured-data/review-snippet',
  required: ['author', 'itemReviewed', 'reviewRating'],
  recommended: ['datePublished'],
  nested: (item) => {
    const rating = item['reviewRating'];
    return isObject(rating) && !hasValue(rating['ratingValue']) ? ['reviewRating.ratingValue'] : [];
  },
};

/** Rules by schema.org type, subtypes included. */
export const SCHEMA_RULES: Readonly<Record<string, SchemaRule>> = {
  Article: ARTICLE,
  NewsArticle: ARTICLE,
  BlogPosting: ARTICLE,
  BreadcrumbList: BREADCRUMB,
  Product: PRODUCT,
  FAQPage: FAQ,
  Recipe: RECIPE,
  Event: EVENT,
  Organization: ORGANIZATION,
  LocalBusiness: LOCAL_BUSINESS,
  Restaurant: LOCAL_BUSINESS,
  CafeOrCoffeeShop: LOCAL_BUSINESS,
  Bakery: LOCAL_BUSINESS,
  BarOrPub: LOCAL_BUSINESS,
  Store: LOCAL_BUSINESS,
  Hotel: LOCAL_BUSINESS,
  Dentist: LOCAL_BUSINESS,
  VideoObject: VIDEO,
  Review: REVIEW,
};

/** The rule for the first of `types` that has one, or null. */
export function ruleFor(types: readonly string[]): SchemaRule | null {
  for (const t of types) {
    const rule = SCHEMA_RULES[t];
    if (rule) return rule;
  }
  return null;
}

/** A property counts as present when it is not null, an empty string or an empty array. */
export function hasValue(value: unknown): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim().length > 0;
  if (Array.isArray(value)) return value.length > 0;
  return true;
}

/** Required properties missing from `item`: "name", "review or aggregateRating or offers", nested paths. */
export function missingRequired(item: JsonObject, rule: SchemaRule): string[] {
  const out: string[] = [];
  for (const entry of rule.required) {
    const keys = typeof entry === 'string' ? [entry] : entry;
    if (!keys.some((k) => hasValue(item[k]))) out.push(keys.join(' or '));
  }
  return [...out, ...(rule.nested?.(item) ?? [])];
}

/** Recommended properties missing from `item`. */
export function missingRecommended(item: JsonObject, rule: SchemaRule): string[] {
  return rule.recommended.filter((k) => !hasValue(item[k]));
}
