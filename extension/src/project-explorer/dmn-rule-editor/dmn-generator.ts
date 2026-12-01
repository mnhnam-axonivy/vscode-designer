import { XMLBuilder } from 'fast-xml-parser';
import { isAsciiLetterOrDigit } from './characters';
import type { DmnType } from './dmn-type';
import { toFeelName } from './feel-name';

export type DmnField = { name: string; type: DmnType };

export type DmnSpec = {
  modelName: string;
  inputs: DmnField[];
  outputs: DmnField[];
  description?: string;
};

const DMN_NAMESPACE = 'https://www.omg.org/spec/DMN/20230324/MODEL/';
const FEEL_NAMESPACE = 'https://www.omg.org/spec/DMN/20230324/FEEL/';
const DMNDI_NAMESPACE = 'https://www.omg.org/spec/DMN/20230324/DMNDI/';
const DC_NAMESPACE = 'http://www.omg.org/spec/DMN/20180521/DC/';
const DI_NAMESPACE = 'http://www.omg.org/spec/DMN/20180521/DI/';
const MODEL_NAMESPACE_PREFIX = 'https://axonivy.com/dmn/';
const EXPORTER = 'Axon Ivy Designer';

const NODE_WIDTH = 160;
const NODE_HEIGHT = 80;
const NODE_GAP = 40;
const MARGIN = 60;
const DECISION_Y = 80;
const INPUT_Y = 300;

const PLACEHOLDERS: Record<DmnType, string> = { string: '""', number: '0', boolean: 'false' };

const capitalize = (name: string) => name.substring(0, 1).toUpperCase() + name.substring(1);
const decapitalize = (name: string) => name.substring(0, 1).toLowerCase() + name.substring(1);

const isIdCharacter = (character: string) => isAsciiLetterOrDigit(character) || character === '_' || character === '-';

const xmlId = (kind: string, name: string) => {
  const idName = [...name].map(character => (isIdCharacter(character) ? character : '_')).join('');
  return kind ? `_${kind}_${idName}` : `_${idName}`;
};

const firstFreeName = (wanted: string, isTaken: (name: string) => boolean, separator = '') => {
  let name = wanted;
  for (let number = 2; isTaken(name); number++) {
    name = `${wanted}${separator}${number}`;
  }
  return name;
};

/** A field chosen from a data class, e.g. name of Customer. */
export type ClassField = DmnField & { dataClass: string };

/**
 * Fields are named like themselves. Fields that share a name are named after their data class too: name of Customer
 * and name of Invoice become customerName and invoiceName. A name that is still taken gets a number.
 */
export const uniqueFieldNames = (fields: ClassField[]): DmnField[] => {
  const counts = new Map<string, number>();
  for (const field of fields) {
    const name = toFeelName(field.name);
    counts.set(name, (counts.get(name) ?? 0) + 1);
  }
  const isShared = (field: ClassField) => (counts.get(toFeelName(field.name)) ?? 0) > 1;
  const taken = new Set(fields.filter(field => !isShared(field)).map(field => toFeelName(field.name)));
  return fields.map(field => {
    if (!isShared(field)) {
      return { name: toFeelName(field.name), type: field.type };
    }
    const qualified = toFeelName(decapitalize(field.dataClass) + capitalize(field.name));
    const name = firstFreeName(qualified, candidate => taken.has(candidate));
    taken.add(name);
    return { name, type: field.type };
  });
};

/** Names that give the same id, e.g. of letters outside ASCII, get a number. */
class UniqueIds {
  private readonly idsByName = new Map<string, string>();
  private readonly takenIds = new Set<string>();

  of(kind: string, name: string) {
    const key = `${kind}\u0000${name}`;
    let id = this.idsByName.get(key);
    if (id === undefined) {
      id = firstFreeName(xmlId(kind, name), candidate => this.takenIds.has(candidate), '_');
      this.takenIds.add(id);
      this.idsByName.set(key, id);
    }
    return id;
  }
}

const onlyOutput = (spec: DmnSpec) => (spec.outputs.length === 1 ? spec.outputs[0] : undefined);

/** Never named like an input, nor like one of several outputs, so that every result has a field of its own. */
export const decisionName = (spec: DmnSpec) => {
  const name = onlyOutput(spec)?.name ?? toFeelName(decapitalize(spec.modelName));
  const otherFields = [...spec.inputs, ...(onlyOutput(spec) ? [] : spec.outputs)];
  const takenNames = new Set(otherFields.map(field => field.name));
  const isTaken = (candidate: string) => takenNames.has(candidate);
  return isTaken(name) ? firstFreeName(`${name}Result`, isTaken) : name;
};

const normalizeFields = (fields: DmnField[], kind: string) => {
  const usedNames = new Set<string>();
  return fields.map(field => {
    const name = toFeelName(field.name);
    if (usedNames.has(name)) {
      throw new Error(`Duplicate ${kind} field name '${name}'`);
    }
    usedNames.add(name);
    return { name, type: field.type };
  });
};

export const normalizeSpec = (spec: DmnSpec): DmnSpec => {
  const modelName = spec.modelName.trim();
  if (!modelName) {
    throw new Error('The model needs a name');
  }
  const inputs = normalizeFields(spec.inputs, 'input');
  const outputs = normalizeFields(spec.outputs, 'output');
  if (inputs.length === 0 || outputs.length === 0) {
    throw new Error(`Select at least one input and one output field for model '${modelName}'`);
  }
  return { modelName, inputs, outputs, description: spec.description?.trim() || undefined };
};

// one element per line, indented; an element without content is written as <element/>
const xmlBuilder = new XMLBuilder({ ignoreAttributes: false, format: true, suppressEmptyNode: true, suppressBooleanAttributes: false });

/** The attributes of an element for XMLBuilder: their names start with @_. */
const attributes = (values: Record<string, string | number | boolean>) =>
  Object.fromEntries(Object.entries(values).map(([name, value]) => [`@_${name}`, value]));

type DmnDocument = { ids: UniqueIds; spec: DmnSpec; decision: string; resultType: string };

const resultTypeElement = ({ ids, spec, resultType }: DmnDocument) => ({
  ...attributes({ id: ids.of('type', resultType), name: resultType, isCollection: false }),
  itemComponent: spec.outputs.map(output => ({
    ...attributes({ id: ids.of('type', `${resultType}_${output.name}`), name: output.name, isCollection: false }),
    typeRef: output.type
  }))
});

const inputDataElements = ({ ids, spec }: DmnDocument) =>
  spec.inputs.map(input => ({
    ...attributes({ id: ids.of('input', input.name), name: input.name }),
    variable: attributes({ id: ids.of('input_var', input.name), name: input.name, typeRef: input.type })
  }));

const inputColumn = ({ ids }: DmnDocument, input: DmnField, columnNumber: number) => ({
  ...attributes({ id: ids.of('table_input', String(columnNumber)), label: input.name }),
  inputExpression: {
    ...attributes({ id: ids.of('table_input_expression', String(columnNumber)), typeRef: input.type }),
    text: input.name
  }
});

const outputColumn = ({ ids, spec }: DmnDocument, output: DmnField) => {
  const id = ids.of('table_output', output.name);
  // a single output gets its type from the decision: the validator flags a typeRef here
  return attributes(onlyOutput(spec) ? { id, label: output.name } : { id, name: output.name, typeRef: output.type });
};

const placeholderRule = ({ ids, spec }: DmnDocument) => ({
  ...attributes({ id: ids.of('rule', '1') }),
  inputEntry: spec.inputs.map((_, index) => ({ ...attributes({ id: ids.of('rule_1_input', String(index + 1)) }), text: '-' })),
  outputEntry: spec.outputs.map(output => ({
    ...attributes({ id: ids.of('rule_1_output', output.name) }),
    text: PLACEHOLDERS[output.type]
  })),
  annotationEntry: { text: 'Placeholder: matches everything. Add your rules above this one.' }
});

const decisionTableElement = (document: DmnDocument) => {
  const { ids, spec, decision } = document;
  return {
    ...attributes({ id: ids.of('table', decision), hitPolicy: 'FIRST' }),
    input: spec.inputs.map((input, index) => inputColumn(document, input, index + 1)),
    output: spec.outputs.map(output => outputColumn(document, output)),
    annotation: attributes({ name: 'Description' }),
    rule: placeholderRule(document)
  };
};

const decisionElement = (document: DmnDocument) => {
  const { ids, spec, decision, resultType } = document;
  return {
    ...attributes({ id: ids.of('decision', decision), name: decision }),
    variable: attributes({ id: ids.of('decision_var', decision), name: decision, typeRef: resultType }),
    informationRequirement: spec.inputs.map(input => ({
      ...attributes({ id: ids.of('requirement', input.name) }),
      requiredInput: attributes({ href: `#${ids.of('input', input.name)}` })
    })),
    decisionTable: decisionTableElement(document)
  };
};

const shape = ({ ids }: DmnDocument, elementId: string, x: number, y: number) => ({
  ...attributes({ id: ids.of('shape', elementId), dmnElementRef: elementId, isCollapsed: false, isListedInputData: false }),
  'dc:Bounds': attributes({ x, y, width: NODE_WIDTH, height: NODE_HEIGHT })
});

const inputEdge = ({ ids, decision }: DmnDocument, input: DmnField, inputX: number, decisionX: number) => ({
  ...attributes({
    id: ids.of('edge', input.name),
    dmnElementRef: ids.of('requirement', input.name),
    sourceElement: ids.of('shape', ids.of('input', input.name)),
    targetElement: ids.of('shape', ids.of('decision', decision))
  }),
  'di:waypoint': [
    attributes({ x: inputX + NODE_WIDTH / 2, y: INPUT_Y }),
    attributes({ x: decisionX + NODE_WIDTH / 2, y: DECISION_Y + NODE_HEIGHT })
  ]
});

/** The decision above its inputs, the inputs in a row, each joined to the decision. */
const diagramElement = (document: DmnDocument) => {
  const { ids, spec, decision } = document;
  const inputCount = spec.inputs.length;
  const inputsWidth = inputCount * NODE_WIDTH + (inputCount - 1) * NODE_GAP;
  const decisionX = MARGIN + Math.trunc((inputsWidth - NODE_WIDTH) / 2);
  const inputX = (index: number) => MARGIN + index * (NODE_WIDTH + NODE_GAP);
  return {
    'dmndi:DMNDiagram': {
      ...attributes({ id: ids.of('diagram', spec.modelName), name: 'Default DRD', useAlternativeInputDataShape: false }),
      'dmndi:DMNShape': [
        shape(document, ids.of('decision', decision), decisionX, DECISION_Y),
        ...spec.inputs.map((input, index) => shape(document, ids.of('input', input.name), inputX(index), INPUT_Y))
      ],
      'dmndi:DMNEdge': spec.inputs.map((input, index) => inputEdge(document, input, inputX(index), decisionX))
    }
  };
};

const resultTypeOf = (spec: DmnSpec, decision: string) => onlyOutput(spec)?.type ?? `t${capitalize(decision)}`;

export const generateDmn = (rawSpec: DmnSpec) => {
  const spec = normalizeSpec(rawSpec);
  const decision = decisionName(spec);
  const document: DmnDocument = { ids: new UniqueIds(), spec, decision, resultType: resultTypeOf(spec, decision) };
  const definitions = {
    ...attributes({
      xmlns: DMN_NAMESPACE,
      'xmlns:dmndi': DMNDI_NAMESPACE,
      'xmlns:dc': DC_NAMESPACE,
      'xmlns:di': DI_NAMESPACE,
      id: document.ids.of('definitions', spec.modelName),
      name: spec.modelName,
      namespace: MODEL_NAMESPACE_PREFIX + xmlId('', spec.modelName).substring(1),
      expressionLanguage: FEEL_NAMESPACE,
      typeLanguage: FEEL_NAMESPACE,
      exporter: EXPORTER
    }),
    ...(spec.description ? { description: spec.description } : {}),
    ...(onlyOutput(spec) ? {} : { itemDefinition: resultTypeElement(document) }),
    inputData: inputDataElements(document),
    decision: decisionElement(document),
    'dmndi:DMNDI': diagramElement(document)
  };
  return xmlBuilder.build({ '?xml': attributes({ version: '1.0', encoding: 'UTF-8' }), definitions }) as string;
};
