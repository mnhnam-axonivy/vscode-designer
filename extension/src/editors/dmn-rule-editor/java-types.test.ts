import { expect, test } from 'vitest';
import { dmnTypeOf, SUPPORTED_JAVA_TYPES } from './java-types';

test('dmnTypeOf: String, Number and Boolean, with or without their own Java package', () => {
  expect(['String', 'java.lang.String'].map(dmnTypeOf)).toEqual(['string', 'string']);
  expect(['Boolean', 'java.lang.Boolean', 'boolean'].map(dmnTypeOf)).toEqual(['boolean', 'boolean', 'boolean']);
  const numbers = [
    'Number',
    'Integer',
    'Long',
    'Short',
    'Byte',
    'Double',
    'Float',
    'BigDecimal',
    'BigInteger',
    'int',
    'long',
    'short',
    'byte',
    'double',
    'float',
    'java.lang.Number',
    'java.lang.Integer',
    'java.lang.Long',
    'java.lang.Short',
    'java.lang.Byte',
    'java.lang.Double',
    'java.lang.Float',
    'java.math.BigDecimal',
    'java.math.BigInteger'
  ];
  expect(numbers.map(dmnTypeOf)).toEqual(numbers.map(() => 'number'));
  const others = ['Date', 'java.util.Date', 'com.acme.Number', 'List<String>', 'java.math.String', 'java.lang.BigDecimal', 'java.lang.int'];
  expect(others.map(dmnTypeOf)).toEqual(others.map(() => undefined));
});

test('SUPPORTED_JAVA_TYPES: exactly the types that have a DMN type', () => {
  expect(SUPPORTED_JAVA_TYPES.every(type => dmnTypeOf(type) !== undefined)).toBe(true);
  expect(SUPPORTED_JAVA_TYPES).toHaveLength(29);
});
