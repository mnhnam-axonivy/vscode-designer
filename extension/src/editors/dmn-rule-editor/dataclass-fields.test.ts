import fs from 'fs';
import os from 'os';
import path from 'path';
import { expect, test } from 'vitest';
import { type DataClass, dmnTypeOf, parseDataClass, readDataClasses, ruleFields } from './dataclass-fields';

test('dmnTypeOf: a text, a number and a truth value, with or without their own Java package', () => {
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

test('parseDataClass: a field without a type is a String, a file without a simple name is no data class', () => {
  const json = JSON.stringify({
    simpleName: 'Member',
    namespace: 'com.acme',
    fields: [{ name: 'name' }, { name: 'amount', type: 'Number' }]
  });
  expect(parseDataClass(json, '/work/demo')).toEqual({
    simpleName: 'Member',
    namespace: 'com.acme',
    project: 'demo',
    fields: [
      { name: 'name', type: 'String' },
      { name: 'amount', type: 'Number' }
    ]
  });
  expect(parseDataClass('{"fields": []}', '/work/demo')).toBeUndefined();
});

test('ruleFields: every field with its type without packages, and whether a rule supports it', () => {
  const order: DataClass = {
    simpleName: 'Order',
    namespace: 'com.acme',
    project: 'demo',
    fields: [
      { name: 'amount', type: 'java.math.BigDecimal' },
      { name: 'lines', type: 'java.util.List<com.acme.Line>' }
    ]
  };
  const field = { dataClass: 'Order', namespace: 'com.acme', project: 'demo' };
  expect(ruleFields([order])).toEqual([
    { ...field, id: 'demo:com.acme.Order.amount', name: 'amount', type: 'BigDecimal', supported: true },
    { ...field, id: 'demo:com.acme.Order.lines', name: 'lines', type: 'List<Line>', supported: false }
  ]);
});

test('readDataClasses: a data class that cannot be read is logged, a project without data classes is skipped', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dmn-rule-'));
  try {
    fs.mkdirSync(path.join(dir, 'dataclass'));
    fs.writeFileSync(path.join(dir, 'dataclass', 'Broken.d.json'), '{ not json');
    fs.writeFileSync(path.join(dir, 'dataclass', 'Member.d.json'), JSON.stringify({ simpleName: 'Member', fields: [{ name: 'name' }] }));
    const warnings: string[] = [];
    const dataClasses = await readDataClasses([dir, path.join(dir, 'missing')], message => warnings.push(message));
    expect(dataClasses.map(({ simpleName }) => simpleName)).toEqual(['Member']);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('Broken.d.json');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
