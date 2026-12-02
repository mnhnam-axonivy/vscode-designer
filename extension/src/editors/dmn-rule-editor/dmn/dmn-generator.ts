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
  requirementId,
  typeId
} from './dmn-format';
import { decisionName, objectName, onlyOutput, outputTypeName, typeName } from './dmn-names';

export type DmnType = 'string' | 'number' | 'boolean';
export type DmnField = { name: string; type: DmnType };
/** A data class with its fields of a DMN type. */
export type DmnObject = { dataClass: string; fullQualifiedName: string; fields: DmnField[] };
export type DmnRule = { model: string; input: DmnObject; output: DmnObject; description: string };

type ItemDefinition = { name: string; components: DmnField[] };
type Variable = { name: string; typeRef: string };
/** One decision with its table, the input data it reads and the types they need. An input column is named by its expression. */
type DecisionModel = {
  model: string;
  description: string;
  itemDefinitions: ItemDefinition[];
  inputData: Variable[];
  decision: Variable;
  inputColumns: DmnField[];
  outputColumns: DmnField[];
};

const xmlBuilder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true, suppressBooleanAttributes: false });

const itemDefinitions = (definitions: ItemDefinition[]) =>
  definitions.map((definition, index) => ({
    ...attributes({ id: typeId(index), name: definition.name, isCollection: false }),
    itemComponent: definition.components.map((component, componentIndex) => ({
      ...attributes({ id: `${typeId(index)}_${componentIndex + 1}`, name: component.name, isCollection: false }),
      typeRef: component.type
    }))
  }));

const inputData = (inputs: Variable[]) =>
  inputs.map((input, index) => ({
    ...attributes({ id: inputId(index), name: input.name }),
    variable: attributes({ id: `${inputId(index)}_variable`, name: input.name, typeRef: input.typeRef })
  }));

const decisionTable = (inputs: DmnField[], outputs: DmnField[]) => ({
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

const writeDmn = (dmn: DecisionModel) => {
  const definitions = {
    ...attributes({
      xmlns: DMN_NAMESPACES.model,
      'xmlns:dmndi': DMN_NAMESPACES.dmndi,
      'xmlns:dc': DMN_NAMESPACES.dc,
      'xmlns:di': DMN_NAMESPACES.di,
      id: '_definitions',
      name: dmn.model,
      namespace: modelNamespace(dmn.model),
      expressionLanguage: FEEL,
      typeLanguage: FEEL,
      exporter: EXPORTER
    }),
    description: dmn.description,
    itemDefinition: itemDefinitions(dmn.itemDefinitions),
    inputData: inputData(dmn.inputData),
    decision: {
      ...attributes({ id: DECISION_ID, name: dmn.decision.name }),
      variable: attributes({ id: `${DECISION_ID}_variable`, name: dmn.decision.name, typeRef: dmn.decision.typeRef }),
      informationRequirement: dmn.inputData.map((_, index) => ({
        ...attributes({ id: requirementId(index) }),
        requiredInput: attributes({ href: `#${inputId(index)}` })
      })),
      decisionTable: decisionTable(dmn.inputColumns, dmn.outputColumns)
    },
    'dmndi:DMNDI': diagram(dmn.inputData.length)
  };
  return xmlBuilder.build({ '?xml': attributes({ version: '1.0', encoding: 'UTF-8' }), definitions }) as string;
};

/**
 * The input data class is one input data, typed by its data class, with a column per field: invoice.amount.
 * The output data class types the result of the decision, with a column per field. A single output is the result itself.
 */
export const generateDmn = ({ model, input, output, description }: DmnRule) => {
  const inputName = objectName(input.dataClass);
  const inputType = typeName(input.dataClass);
  const outputType = output.fullQualifiedName === input.fullQualifiedName ? inputType : outputTypeName(output.dataClass, inputType);
  const single = onlyOutput(output.fields);
  return writeDmn({
    model,
    description,
    itemDefinitions: [
      { name: inputType, components: input.fields },
      ...(single || outputType === inputType ? [] : [{ name: outputType, components: output.fields }])
    ],
    inputData: [{ name: inputName, typeRef: inputType }],
    decision: { name: decisionName(model, inputName, output.fields), typeRef: single?.type ?? outputType },
    inputColumns: input.fields.map(field => ({ name: `${inputName}.${field.name}`, type: field.type })),
    outputColumns: output.fields
  });
};

/** A table that reads a text and gives a text, to be renamed in the DMN editor. */
export const generateTemplate = (model: string) =>
  writeDmn({
    model,
    description: 'Rename the input and the output, then add your rules.',
    itemDefinitions: [],
    inputData: [{ name: 'input', typeRef: 'string' }],
    decision: { name: 'output', typeRef: 'string' },
    inputColumns: [{ name: 'input', type: 'string' }],
    outputColumns: [{ name: 'output', type: 'string' }]
  });
