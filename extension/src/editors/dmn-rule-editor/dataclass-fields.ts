import fs from 'fs';
import path from 'path';
import type { DmnType } from './dmn-generator';

export type DataClassField = { name: string; type: string };
export type DataClass = { simpleName: string; namespace: string; project: string; fields: DataClassField[] };
export type RuleField = {
  id: string;
  name: string;
  dataClass: string;
  namespace: string;
  project: string;
  type: string;
  supported: boolean;
};

const withPackage = (javaPackage: string, names: string[]) => names.flatMap(name => [name, `${javaPackage}.${name}`]);

const STRING_TYPES = withPackage('java.lang', ['String']);
const BOOLEAN_TYPES = [...withPackage('java.lang', ['Boolean']), 'boolean'];
const NUMBER_TYPES = [
  ...withPackage('java.lang', ['Number', 'Integer', 'Long', 'Short', 'Byte', 'Double', 'Float']),
  ...withPackage('java.math', ['BigDecimal', 'BigInteger']),
  ...['int', 'long', 'short', 'byte', 'double', 'float']
];

export const dmnTypeOf = (fieldType: string): DmnType | undefined => {
  if (STRING_TYPES.includes(fieldType)) {
    return 'string';
  }
  if (BOOLEAN_TYPES.includes(fieldType)) {
    return 'boolean';
  }
  if (NUMBER_TYPES.includes(fieldType)) {
    return 'number';
  }
  return undefined;
};

export const parseDataClass = (json: string, projectDirectory: string): DataClass | undefined => {
  const content = JSON.parse(json) as { simpleName?: string; namespace?: string; fields?: Array<{ name?: string; type?: string }> };
  if (!content.simpleName) {
    return undefined;
  }
  return {
    simpleName: content.simpleName,
    namespace: content.namespace ?? '',
    project: path.basename(projectDirectory),
    fields: (content.fields ?? []).flatMap(field => (field.name ? [{ name: field.name, type: field.type?.trim() || 'String' }] : []))
  };
};

export const readDataClasses = async (projectDirectories: string[], logWarning: (message: string) => void) => {
  const dataClasses: DataClass[] = [];
  for (const projectDirectory of projectDirectories) {
    const dataClassDirectory = path.join(projectDirectory, 'dataclass');
    if (!fs.existsSync(dataClassDirectory)) {
      continue;
    }
    const files = await fs.promises.readdir(dataClassDirectory, { recursive: true });
    for (const file of files.filter(file => file.endsWith('.d.json'))) {
      try {
        const dataClass = parseDataClass(await fs.promises.readFile(path.join(dataClassDirectory, file), 'utf-8'), projectDirectory);
        if (dataClass) {
          dataClasses.push(dataClass);
        }
      } catch (error) {
        logWarning(`Cannot read the data class ${path.join(dataClassDirectory, file)}: ${error}`);
      }
    }
  }
  return dataClasses;
};

export const fieldId = (dataClass: DataClass, field: DataClassField) =>
  `${dataClass.project}:${dataClass.namespace}.${dataClass.simpleName}.${field.name}`;

export const ruleFields = (dataClasses: DataClass[]): RuleField[] =>
  dataClasses.flatMap(dataClass =>
    dataClass.fields.map(field => ({
      id: fieldId(dataClass, field),
      name: field.name,
      dataClass: dataClass.simpleName,
      namespace: dataClass.namespace,
      project: dataClass.project,
      // java.util.List<com.acme.Address> is shown as List<Address>
      type: field.type.replace(/[\w$]+\./g, ''),
      supported: dmnTypeOf(field.type) !== undefined
    }))
  );
