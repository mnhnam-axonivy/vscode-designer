import { expect, test } from 'vitest';
import { dmnTypeOf, SUPPORTED_JAVA_TYPES } from './java-types';

const NUMBERS = ['Number', 'Byte', 'Short', 'Integer', 'Long', 'Float', 'Double', 'BigDecimal'];

test('dmnTypeOf: String, Boolean and the number types, as the engine names them', () => {
  expect(dmnTypeOf('String')).toBe('string');
  expect(dmnTypeOf('Boolean')).toBe('boolean');
  expect(NUMBERS.map(dmnTypeOf)).toEqual(NUMBERS.map(() => 'number'));
});

test('dmnTypeOf: other types are refused', () => {
  const others = ['Date', 'java.util.Date', 'List<String>', 'com.acme.Number', 'java.lang.String', 'int', 'constructor'];
  expect(others.map(dmnTypeOf)).toEqual(others.map(() => undefined));
});

test('SUPPORTED_JAVA_TYPES: the types that have a DMN type', () => {
  expect(SUPPORTED_JAVA_TYPES).toEqual(['String', 'Boolean', ...NUMBERS]);
});
