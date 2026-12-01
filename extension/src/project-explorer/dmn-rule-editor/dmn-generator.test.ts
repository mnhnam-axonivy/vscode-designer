import { expect, test } from 'vitest';
import { type ClassField, decisionName, type DmnField, generateDmn, uniqueFieldNames } from './dmn-generator';
import type { DmnType } from './dmn-type';
import { toFeelName } from './feel-name';

const field = (name: string, type: DmnType = 'number'): DmnField => ({ name, type });

test('toFeelName: a field name stays, a reserved word gets a suffix, an illegal character becomes an underscore', () => {
  expect(toFeelName('purchaseAmount')).toBe('purchaseAmount');
  expect(toFeelName('function')).toBe('function_');
  expect(toFeelName('total-amount')).toBe('total_amount');
  expect(toFeelName('2nd')).toBe('_2nd');
});

test('decisionName: like its single output, with several outputs like the model', () => {
  expect(decisionName({ modelName: 'member-discount', inputs: [field('amount')], outputs: [field('discount')] })).toBe('discount');
  const outputs = [field('discount'), field('reason', 'string')];
  expect(decisionName({ modelName: 'Member-discount', inputs: [field('amount')], outputs })).toBe('member_discount');
});

test('decisionName: never like an input or like one of its several outputs', () => {
  expect(decisionName({ modelName: 'm', inputs: [field('discount')], outputs: [field('discount')] })).toBe('discountResult');
  const outputs = [field('discount'), field('discountResult')];
  expect(decisionName({ modelName: 'discount', inputs: [field('amount')], outputs })).toBe('discountResult2');
});

test('a single output is the result of the decision: its column has a label and no type of its own', () => {
  const dmn = generateDmn({ modelName: 'pricing', inputs: [field('amount')], outputs: [field('discount')] });
  expect(dmn).toContain(
    '<decision id="_decision_discount" name="discount">\n    <variable id="_decision_var_discount" name="discount" typeRef="number"/>'
  );
  expect(dmn).toContain('<output id="_table_output_discount" label="discount"/>');
  expect(dmn).not.toContain('<itemDefinition');
});

test('names of letters outside of ASCII get ids of their own', () => {
  const dmn = generateDmn({
    modelName: 'pricing',
    inputs: [field('金額'), field('数量')],
    outputs: [field('割引'), field('理由', 'string')]
  });
  const ids = dmn
    .split(' id="')
    .slice(1)
    .map(rest => rest.substring(0, rest.indexOf('"')));
  expect(new Set(ids).size).toBe(ids.length);
  expect(dmn).toContain('<inputData id="_input___" name="金額">');
  expect(dmn).toContain('<inputData id="_input____2" name="数量">');
  expect(dmn).toContain('<requiredInput href="#_input____2"/>');
});

test('two fields with the same name are refused, unless they are named after their data classes', () => {
  expect(() => generateDmn({ modelName: 'm', inputs: [field('amount'), field('amount', 'string')], outputs: [field('x')] })).toThrow(
    "Duplicate input field name 'amount'"
  );
  const chosen: ClassField[] = [
    { dataClass: 'Customer', name: 'name', type: 'string' },
    { dataClass: 'Invoice', name: 'name', type: 'string' }
  ];
  expect(uniqueFieldNames(chosen).map(({ name }) => name)).toEqual(['customerName', 'invoiceName']);
});
