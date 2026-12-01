import { generateDmn } from './dmn-generator';

export const DMN_FOLDER = 'dmn';
export const DMN_EXTENSION = '.dmn';

export const dmnRuleName = (typed: string) => {
  const name = typed.trim();
  return name.toLowerCase().endsWith(DMN_EXTENSION) ? name.slice(0, -DMN_EXTENSION.length) : name;
};

export const dmnRuleTemplate = (model: string) =>
  generateDmn({
    modelName: model,
    inputs: [{ name: 'input', type: 'string' }],
    outputs: [{ name: 'output', type: 'string' }],
    description: 'Rename the input and the output, then add your rules.'
  });
