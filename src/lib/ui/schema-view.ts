// ==============================================================
// Name:    ui/schema-view
// Goal:    The fields of a JSON-LD item that Google's rich result rule
//          for its type lists, each with its value in a few words, or
//          missing (required or recommended).
// Exports: SchemaField, schemaFields
// Depends: checks/jsonld, checks/schema-rules, checks/format, ui/format
// ==============================================================
import { shorten } from '../checks/format';
import { isObject, itemTypes, type JsonObject } from '../checks/jsonld';
import { hasValue, type SchemaRule } from '../checks/schema-rules';
import { displayUrl } from './format';

export interface SchemaField {
  /** The property, or "a or b" when one of them is enough, or a nested path. */
  key: string;
  status: 'pass' | 'warn' | 'fail';
  /** The value in a few words, or "Required, missing". */
  value: string;
}

function nameOf(value: unknown): string | null {
  if (typeof value === 'string') return value;
  if (!isObject(value)) return null;
  const name = value.name ?? (isObject(value.item) ? value.item.name : undefined);
  return typeof name === 'string' ? name : null;
}

function summary(key: string, value: unknown): string {
  if (typeof value === 'string') return shorten(/^https?:\/\//.test(value) ? displayUrl(value) : value, 60);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (Array.isArray(value)) {
    const names = value.map(nameOf);
    if (key === 'itemListElement' && names.every(Boolean)) return names.join(' › ');
    if (value.length === 1) return summary(key, value[0]);
    return `${value.length} ${key === 'image' ? 'images' : 'items'}`;
  }
  if (isObject(value)) {
    return [itemTypes(value)[0], nameOf(value)].filter(Boolean).join(', ') || 'An object';
  }
  return 'Set';
}

/** Required fields first, then recommended ones, then the nested problems the rule finds. */
export function schemaFields(item: JsonObject, rule: SchemaRule): SchemaField[] {
  const fields: SchemaField[] = [];
  for (const entry of rule.required) {
    const keys = typeof entry === 'string' ? [entry] : entry;
    const found = keys.find((k) => hasValue(item[k]));
    fields.push(
      found
        ? { key: found, status: 'pass', value: summary(found, item[found]) }
        : { key: keys.join(' or '), status: 'fail', value: 'Required, missing' },
    );
  }
  for (const key of rule.recommended) {
    fields.push(
      hasValue(item[key])
        ? { key, status: 'pass', value: summary(key, item[key]) }
        : { key, status: 'warn', value: 'Recommended, missing' },
    );
  }
  for (const path of rule.nested?.(item) ?? []) fields.push({ key: path, status: 'fail', value: 'Required, missing' });
  return fields;
}
