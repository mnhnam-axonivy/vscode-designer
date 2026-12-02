import type { DmnField, DmnType } from './dmn-generator';

/** A field as a column of the decision table: its name there, and its type. */
export type Column = { name: string; type: DmnType };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const decapitalize = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Fields that share a name are named after their data class too: Customer.name and Invoice.name become customerName and invoiceName. */
export const columnNames = (fields: DmnField[]): Column[] =>
  fields.map(field => {
    const shared = fields.some(other => other !== field && other.name === field.name);
    return { name: shared ? decapitalize(field.dataClass) + capitalize(field.name) : field.name, type: field.type };
  });

export const onlyOutput = (outputs: Column[]) => (outputs.length === 1 ? outputs[0] : undefined);

export const decisionName = (model: string, inputs: Column[], outputs: Column[]) => {
  const output = onlyOutput(outputs);
  if (output) {
    return output.name;
  }
  const name = model.replace(/[.-]/g, '_');
  return [...inputs, ...outputs].some(column => column.name === name) ? `${name}Result` : name;
};

/** The type of the result of a decision with several outputs, e.g. tPricing for pricing. */
export const resultTypeName = (decision: string) => `t${capitalize(decision)}`;
