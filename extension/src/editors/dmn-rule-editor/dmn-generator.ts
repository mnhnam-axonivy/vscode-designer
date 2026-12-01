import { XMLBuilder } from 'fast-xml-parser';

export type DmnType = 'string' | 'number' | 'boolean';
export type DmnField = { dataClass: string; name: string; type: DmnType };
export type DmnRule = { model: string; inputs: DmnField[]; outputs: DmnField[]; description: string };

type Column = { name: string; type: DmnType };

const PLACEHOLDERS: Record<DmnType, string> = { string: '""', number: '0', boolean: 'false' };
const NODE_WIDTH = 160;
const NODE_HEIGHT = 80;
const NODE_GAP = 40;
const MARGIN = 60;
const DECISION_Y = 80;
const INPUT_Y = 300;

const xmlBuilder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true, suppressBooleanAttributes: false });

const attributes = (values: Record<string, string | number | boolean>) =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [`@_${name}`, value]));

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const decapitalize = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** Fields that share a name are named after their data class too: Customer.name and Invoice.name become customerName and invoiceName. */
export const columnNames = (fields: DmnField[]): Column[] =>
  fields.map(field => {
    const shared = fields.some(other => other !== field && other.name === field.name);
    return { name: shared ? decapitalize(field.dataClass) + capitalize(field.name) : field.name, type: field.type };
  });

const onlyOutput = (outputs: Column[]) => (outputs.length === 1 ? outputs[0] : undefined);

export const decisionName = (model: string, inputs: Column[], outputs: Column[]) => {
  const output = onlyOutput(outputs);
  if (output) {
    return output.name;
  }
  const name = model.replace(/[.-]/g, '_');
  return [...inputs, ...outputs].some(column => column.name === name) ? `${name}Result` : name;
};

const itemDefinition = (resultType: string, outputs: Column[]) => ({
  ...attributes({ id: '_type', name: resultType, isCollection: false }),
  itemComponent: outputs.map((output, index) => ({
    ...attributes({ id: `_type_${index + 1}`, name: output.name, isCollection: false }),
    typeRef: output.type
  }))
});

const inputData = (inputs: Column[]) =>
  inputs.map((input, index) => ({
    ...attributes({ id: `_input_${index + 1}`, name: input.name }),
    variable: attributes({ id: `_input_${index + 1}_variable`, name: input.name, typeRef: input.type })
  }));

const decisionTable = (inputs: Column[], outputs: Column[]) => ({
  ...attributes({ id: '_table', hitPolicy: 'FIRST' }),
  input: inputs.map((input, index) => ({
    ...attributes({ id: `_table_input_${index + 1}`, label: input.name }),
    inputExpression: { ...attributes({ id: `_table_input_${index + 1}_expression`, typeRef: input.type }), text: input.name }
  })),
  // a single output gets its type from the decision
  output: outputs.map((output, index) =>
    attributes(
      onlyOutput(outputs)
        ? { id: `_table_output_${index + 1}`, label: output.name }
        : { id: `_table_output_${index + 1}`, name: output.name, typeRef: output.type }
    )
  ),
  annotation: attributes({ name: 'Description' }),
  rule: {
    ...attributes({ id: '_rule' }),
    inputEntry: inputs.map((_, index) => ({ ...attributes({ id: `_rule_input_${index + 1}` }), text: '-' })),
    outputEntry: outputs.map((output, index) => ({ ...attributes({ id: `_rule_output_${index + 1}` }), text: PLACEHOLDERS[output.type] })),
    annotationEntry: { text: 'Placeholder: matches everything. Add your rules above this one.' }
  }
});

const shape = (id: string, element: string, x: number, y: number) => ({
  ...attributes({ id, dmnElementRef: element, isCollapsed: false, isListedInputData: false }),
  'dc:Bounds': attributes({ x, y, width: NODE_WIDTH, height: NODE_HEIGHT })
});

/** The decision above its inputs, each input joined to the decision. */
const diagram = (inputs: Column[]) => {
  const inputX = (index: number) => MARGIN + index * (NODE_WIDTH + NODE_GAP);
  const decisionX = Math.trunc((inputX(0) + inputX(inputs.length - 1)) / 2);
  return {
    'dmndi:DMNDiagram': {
      ...attributes({ id: '_diagram', name: 'Default DRD', useAlternativeInputDataShape: false }),
      'dmndi:DMNShape': [
        shape('_decision_shape', '_decision', decisionX, DECISION_Y),
        ...inputs.map((_, index) => shape(`_input_${index + 1}_shape`, `_input_${index + 1}`, inputX(index), INPUT_Y))
      ],
      'dmndi:DMNEdge': inputs.map((_, index) => ({
        ...attributes({
          id: `_requirement_${index + 1}_edge`,
          dmnElementRef: `_requirement_${index + 1}`,
          sourceElement: `_input_${index + 1}_shape`,
          targetElement: '_decision_shape'
        }),
        'di:waypoint': [
          attributes({ x: inputX(index) + NODE_WIDTH / 2, y: INPUT_Y }),
          attributes({ x: decisionX + NODE_WIDTH / 2, y: DECISION_Y + NODE_HEIGHT })
        ]
      }))
    }
  };
};

export const generateDmn = (rule: DmnRule) => {
  const columns = columnNames([...rule.inputs, ...rule.outputs]);
  const inputs = columns.slice(0, rule.inputs.length);
  const outputs = columns.slice(rule.inputs.length);
  const decision = decisionName(rule.model, inputs, outputs);
  const resultType = onlyOutput(outputs)?.type ?? `t${capitalize(decision)}`;
  const definitions = {
    ...attributes({
      xmlns: 'https://www.omg.org/spec/DMN/20230324/MODEL/',
      'xmlns:dmndi': 'https://www.omg.org/spec/DMN/20230324/DMNDI/',
      'xmlns:dc': 'http://www.omg.org/spec/DMN/20180521/DC/',
      'xmlns:di': 'http://www.omg.org/spec/DMN/20180521/DI/',
      id: '_definitions',
      name: rule.model,
      namespace: `https://axonivy.com/dmn/${rule.model}`,
      expressionLanguage: 'https://www.omg.org/spec/DMN/20230324/FEEL/',
      typeLanguage: 'https://www.omg.org/spec/DMN/20230324/FEEL/',
      exporter: 'Axon Ivy PRO Designer'
    }),
    description: rule.description,
    ...(onlyOutput(outputs) ? {} : { itemDefinition: itemDefinition(resultType, outputs) }),
    inputData: inputData(inputs),
    decision: {
      ...attributes({ id: '_decision', name: decision }),
      variable: attributes({ id: '_decision_variable', name: decision, typeRef: resultType }),
      informationRequirement: inputs.map((_, index) => ({
        ...attributes({ id: `_requirement_${index + 1}` }),
        requiredInput: attributes({ href: `#_input_${index + 1}` })
      })),
      decisionTable: decisionTable(inputs, outputs)
    },
    'dmndi:DMNDI': diagram(inputs)
  };
  return xmlBuilder.build({ '?xml': attributes({ version: '1.0', encoding: 'UTF-8' }), definitions }) as string;
};
