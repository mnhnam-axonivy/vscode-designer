import type { DmnField } from './dmn-generator';

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const decapitalize = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** The input data of a data class: Invoice becomes invoice. */
export const objectName = (dataClass: string) => decapitalize(dataClass);

/** The type of a data class: Invoice becomes tInvoice. */
export const typeName = (dataClass: string) => `t${capitalize(dataClass)}`;

/** The type of the output data class, unlike the one of another input data class with the same name. */
export const outputTypeName = (dataClass: string, inputType: string) => {
  const name = typeName(dataClass);
  return name === inputType ? `${name}Result` : name;
};

export const onlyOutput = (outputs: DmnField[]) => (outputs.length === 1 ? outputs[0] : undefined);

/** Like its single output, otherwise like the model, but never like its input. */
export const decisionName = (model: string, input: string, outputs: DmnField[]) => {
  const name = onlyOutput(outputs)?.name ?? model.replace(/[.-]/g, '_');
  return name === input ? `${name}Result` : name;
};
