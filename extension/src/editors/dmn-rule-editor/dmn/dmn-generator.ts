import { XMLBuilder } from 'fast-xml-parser';
import { diagram } from './dmn-diagram';
import {
  ANNOTATION_COLUMN,
  ANY_VALUE,
  attributes,
  DECISION_ID,
  DEFAULT_VALUES,
  DMN_NAMESPACES,
  EXPORTER,
  FEEL,
  HIT_POLICY,
  inputId,
  modelNamespace,
  requirementId
} from './dmn-format';
import { type Column, columnNames, decisionName, onlyOutput, resultTypeName } from './dmn-names';

export type DmnType = 'string' | 'number' | 'boolean';
export type DmnField = { dataClass: string; name: string; type: DmnType };
export type DmnRule = { model: string; inputs: DmnField[]; outputs: DmnField[]; description: string };

const xmlBuilder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true, suppressBooleanAttributes: false });

const itemDefinition = (resultType: string, outputs: Column[]) => ({
  ...attributes({ id: '_type', name: resultType, isCollection: false }),
  itemComponent: outputs.map((output, index) => ({
    ...attributes({ id: `_type_${index + 1}`, name: output.name, isCollection: false }),
    typeRef: output.type
  }))
});

const inputData = (inputs: Column[]) =>
  inputs.map((input, index) => ({
    ...attributes({ id: inputId(index), name: input.name }),
    variable: attributes({ id: `${inputId(index)}_variable`, name: input.name, typeRef: input.type })
  }));

const decisionTable = (inputs: Column[], outputs: Column[]) => ({
  ...attributes({ id: '_table', hitPolicy: HIT_POLICY }),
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
  annotation: attributes({ name: ANNOTATION_COLUMN }),
  rule: {
    ...attributes({ id: '_rule' }),
    inputEntry: inputs.map((_, index) => ({ ...attributes({ id: `_rule_input_${index + 1}` }), text: ANY_VALUE })),
    outputEntry: outputs.map((output, index) => ({
      ...attributes({ id: `_rule_output_${index + 1}` }),
      text: DEFAULT_VALUES[output.type]
    })),
    annotationEntry: { text: 'Placeholder: matches everything. Add your rules above this one.' }
  }
});

export const generateDmn = (rule: DmnRule) => {
  const columns = columnNames([...rule.inputs, ...rule.outputs]);
  const inputs = columns.slice(0, rule.inputs.length);
  const outputs = columns.slice(rule.inputs.length);
  const decision = decisionName(rule.model, inputs, outputs);
  const resultType = onlyOutput(outputs)?.type ?? resultTypeName(decision);
  const definitions = {
    ...attributes({
      xmlns: DMN_NAMESPACES.model,
      'xmlns:dmndi': DMN_NAMESPACES.dmndi,
      'xmlns:dc': DMN_NAMESPACES.dc,
      'xmlns:di': DMN_NAMESPACES.di,
      id: '_definitions',
      name: rule.model,
      namespace: modelNamespace(rule.model),
      expressionLanguage: FEEL,
      typeLanguage: FEEL,
      exporter: EXPORTER
    }),
    description: rule.description,
    ...(onlyOutput(outputs) ? {} : { itemDefinition: itemDefinition(resultType, outputs) }),
    inputData: inputData(inputs),
    decision: {
      ...attributes({ id: DECISION_ID, name: decision }),
      variable: attributes({ id: `${DECISION_ID}_variable`, name: decision, typeRef: resultType }),
      informationRequirement: inputs.map((_, index) => ({
        ...attributes({ id: requirementId(index) }),
        requiredInput: attributes({ href: `#${inputId(index)}` })
      })),
      decisionTable: decisionTable(inputs, outputs)
    },
    'dmndi:DMNDI': diagram(inputs.length)
  };
  return xmlBuilder.build({ '?xml': attributes({ version: '1.0', encoding: 'UTF-8' }), definitions }) as string;
};
