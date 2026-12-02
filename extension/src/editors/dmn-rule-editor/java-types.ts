import type { DmnType } from './dmn/dmn-generator';

// The engine names a java.lang or java.math type without its package, so the class name is enough.
// Temporary: remove it once composite objects can be sent to the DMN file.
const DMN_TYPES = new Map<string, DmnType>([
  ['String', 'string'],
  ['Boolean', 'boolean'],
  ['Number', 'number'],
  ['Byte', 'number'],
  ['Short', 'number'],
  ['Integer', 'number'],
  ['Long', 'number'],
  ['Float', 'number'],
  ['Double', 'number'],
  ['BigDecimal', 'number']
]);

export const SUPPORTED_JAVA_TYPES = [...DMN_TYPES.keys()];

export const dmnTypeOf = (fieldType: string) => DMN_TYPES.get(fieldType);
