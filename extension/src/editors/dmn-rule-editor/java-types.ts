import type { DmnType } from './dmn/dmn-generator';

const withPackage = (javaPackage: string, names: string[]) => names.flatMap(name => [name, `${javaPackage}.${name}`]);

const STRING_TYPES = withPackage('java.lang', ['String']);
const BOOLEAN_TYPES = [...withPackage('java.lang', ['Boolean']), 'boolean'];
const NUMBER_TYPES = [
  ...withPackage('java.lang', ['Number', 'Integer', 'Long', 'Short', 'Byte', 'Double', 'Float']),
  ...withPackage('java.math', ['BigDecimal', 'BigInteger']),
  ...['int', 'long', 'short', 'byte', 'double', 'float']
];

/** The Java types a rule supports, as the engine names the type of a field. */
export const SUPPORTED_JAVA_TYPES = [...STRING_TYPES, ...BOOLEAN_TYPES, ...NUMBER_TYPES];

export const dmnTypeOf = (fieldType: string): DmnType | undefined => {
  if (STRING_TYPES.includes(fieldType)) {
    return 'string';
  }
  if (BOOLEAN_TYPES.includes(fieldType)) {
    return 'boolean';
  }
  if (NUMBER_TYPES.includes(fieldType)) {
    return 'number';
  }
  return undefined;
};
