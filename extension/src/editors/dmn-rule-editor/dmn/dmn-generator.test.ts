import { XMLValidator } from 'fast-xml-parser';
import { expect, test } from 'vitest';
import { type DmnField, type DmnType, generateDmn } from './dmn-generator';
import { columnNames, decisionName } from './dmn-names';

const field = (dataClass: string, name: string, type: DmnType = 'number'): DmnField => ({ dataClass, name, type });
const column = (name: string) => ({ name, type: 'number' as const });

test('columnNames: fields that share a name are named after their data class, also an input and an output', () => {
  const fields = [field('Customer', 'name'), field('Invoice', 'name'), field('Order', 'amount')];
  expect(columnNames(fields).map(({ name }) => name)).toEqual(['customerName', 'invoiceName', 'amount']);
});

test('decisionName: like its single output, otherwise like the model, but never like a field', () => {
  expect(decisionName('pricing', [column('amount')], [column('discount')])).toBe('discount');
  expect(decisionName('member-discount', [column('amount')], [column('discount'), column('reason')])).toBe('member_discount');
  expect(decisionName('discount', [column('amount')], [column('discount'), column('reason')])).toBe('discountResult');
});

test('a single output is the result of the decision', () => {
  const dmn = generateDmn({
    model: 'pricing',
    inputs: [field('Order', 'amount')],
    outputs: [field('Order', 'discount')],
    description: 'd'
  });
  expect(dmn).toContain('<inputData id="_input_1" name="amount">');
  expect(dmn).toContain(
    '<decision id="_decision" name="discount">\n    <variable id="_decision_variable" name="discount" typeRef="number"/>'
  );
  expect(dmn).toContain('<output id="_table_output_1" label="discount"/>');
  expect(dmn).not.toContain('<itemDefinition');
});

test('several outputs are the components of the result type', () => {
  const outputs = [field('Order', 'discount'), field('Order', 'reason', 'string')];
  const dmn = generateDmn({ model: 'member-discount', inputs: [field('Order', 'amount')], outputs, description: 'd' });
  expect(dmn).toContain('<itemDefinition id="_type" name="tMember_discount" isCollection="false">');
  expect(dmn).toContain('<variable id="_decision_variable" name="member_discount" typeRef="tMember_discount"/>');
  expect(dmn).toContain('<output id="_table_output_2" name="reason" typeRef="string"/>');
});

test('the file is well-formed and every reference points to an element of it', () => {
  const dmn = generateDmn({
    model: 'pricing',
    inputs: [field('Customer', 'name', 'string'), field('Invoice', 'name', 'string'), field('Order', 'express', 'boolean')],
    outputs: [field('Order', 'discount'), field('Order', 'reason', 'string')],
    description: 'd'
  });
  expect(XMLValidator.validate(dmn)).toBe(true);
  const ids = [...dmn.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
  const references = [...dmn.matchAll(/ (?:href="#|dmnElementRef="|sourceElement="|targetElement=")([^"]+)"/g)].map(([, id]) => id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(references.filter(reference => !ids.includes(reference))).toEqual([]);
});
