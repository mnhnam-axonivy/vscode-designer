import { XMLValidator } from 'fast-xml-parser';
import { expect, test } from 'vitest';
import { type DmnField, type DmnObject, type DmnType, generateDmn, generateTemplate } from './dmn-generator';
import { decisionName } from './dmn-names';

const field = (name: string, type: DmnType = 'number'): DmnField => ({ name, type });
const object = (dataClass: string, fields: DmnField[], namespace = 'com.acme'): DmnObject => ({
  dataClass,
  fullQualifiedName: `${namespace}.${dataClass}`,
  fields
});
const invoice = object('Invoice', [field('customerTier', 'string'), field('orderAmount')]);
const discount = object('Discount', [field('percent'), field('reason', 'string')]);

test('decisionName: like its single output, otherwise like the model, but never like its input', () => {
  expect(decisionName('pricing', 'invoice', [field('percent')])).toBe('percent');
  expect(decisionName('invoice-discount', 'invoice', [field('percent'), field('reason')])).toBe('invoice_discount');
  expect(decisionName('invoice', 'invoice', [field('percent'), field('reason')])).toBe('invoiceResult');
});

test('the input data class is one input data with a column per field', () => {
  const dmn = generateDmn({ model: 'invoice-discount', input: invoice, output: discount, description: 'd' });
  expect(dmn).toContain('<itemDefinition id="_type_1" name="tInvoice" isCollection="false">');
  expect(dmn).toContain('<itemComponent id="_type_1_1" name="customerTier" isCollection="false">');
  expect(dmn).toContain('<variable id="_input_1_variable" name="invoice" typeRef="tInvoice"/>');
  expect(dmn).toContain('<inputExpression id="_table_input_2_expression" typeRef="number">');
  expect(dmn).toContain('<text>invoice.orderAmount</text>');
  expect(dmn).not.toContain('id="_input_2"');
});

test('the output data class is the type of the result, with a column per field', () => {
  const dmn = generateDmn({ model: 'invoice-discount', input: invoice, output: discount, description: 'd' });
  expect(dmn).toContain('<itemDefinition id="_type_2" name="tDiscount" isCollection="false">');
  expect(dmn).toContain('<variable id="_decision_variable" name="invoice_discount" typeRef="tDiscount"/>');
  expect(dmn).toContain('<output id="_table_output_2" name="reason" typeRef="string"/>');
});

test('a single output field is the result of the decision', () => {
  const dmn = generateDmn({ model: 'pricing', input: invoice, output: object('Price', [field('amount')]), description: 'd' });
  expect(dmn).toContain('<variable id="_decision_variable" name="amount" typeRef="number"/>');
  expect(dmn).toContain('<output id="_table_output_1" label="amount"/>');
  expect(dmn).not.toContain('tPrice');
});

test('a data class that is input and output has one type, data classes of the same name two', () => {
  const same = generateDmn({ model: 'pricing', input: invoice, output: invoice, description: 'd' });
  expect(same.match(/<itemDefinition /g)).toHaveLength(1);
  expect(same).toContain('<variable id="_decision_variable" name="pricing" typeRef="tInvoice"/>');
  const other = object('Invoice', [field('total'), field('paid', 'boolean')], 'com.other');
  const namesake = generateDmn({ model: 'pricing', input: invoice, output: other, description: 'd' });
  expect(namesake).toContain('<variable id="_decision_variable" name="pricing" typeRef="tInvoiceResult"/>');
});

test('the template reads a text and gives a text', () => {
  const dmn = generateTemplate('member-discount');
  expect(dmn).toContain('<inputData id="_input_1" name="input">');
  expect(dmn).toContain('<decision id="_decision" name="output">');
  expect(dmn).not.toContain('<itemDefinition');
});

test('the file is well-formed and every reference points to an element of it', () => {
  for (const dmn of [
    generateDmn({ model: 'invoice-discount', input: invoice, output: discount, description: 'd' }),
    generateTemplate('member-discount')
  ]) {
    expect(XMLValidator.validate(dmn)).toBe(true);
    const ids = [...dmn.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
    const references = [...dmn.matchAll(/ (?:href="#|dmnElementRef="|sourceElement="|targetElement=")([^"]+)"/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(references.filter(reference => !ids.includes(reference))).toEqual([]);
  }
});
