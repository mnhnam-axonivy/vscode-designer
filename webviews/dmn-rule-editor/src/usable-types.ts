import type { JavaField } from './protocol';

// keep in sync with extension/src/editors/dmn-rule-editor/java-objects.ts, which decides what becomes a column

const LISTS = ['List', 'java.util.List'];

const listElement = (type: string) => {
  const start = type.indexOf('<');
  return start > 0 && type.endsWith('>') && LISTS.includes(type.slice(0, start)) ? type.slice(start + 1, -1) : undefined;
};

/** A value, a list of what can be used, or a data class with such a field. */
export const usableTypes = (supportedTypes: string[], types: Map<string, JavaField[]>) => {
  const supported = new Set(supportedTypes);
  const decided = new Map<string, boolean>();
  const visiting = new Set<string>();
  const isUsable = (type: string): boolean => {
    if (supported.has(type)) {
      return true;
    }
    const element = listElement(type);
    if (element !== undefined) {
      return isUsable(element);
    }
    const fields = types.get(type);
    if (!fields) {
      return false;
    }
    // a data class that is being decided contains this field, so it has a field
    if (visiting.has(type)) {
      return true;
    }
    const known = decided.get(type);
    if (known !== undefined) {
      return known;
    }
    visiting.add(type);
    const usable = fields.some(field => isUsable(field.type));
    visiting.delete(type);
    decided.set(type, usable);
    return usable;
  };
  return isUsable;
};
