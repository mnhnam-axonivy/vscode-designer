import { describe, expect, test, vi } from 'vitest';
import type { ProjectBean } from '../engine/api/generated/client';
import { engineDataClasses, engineProject, readDataClasses } from './engine-data-classes';
import type { InscriptionRequest } from './inscription-connection';

// the connection to the engine is not opened here; its module would open the log of the extension
vi.mock('../engine/ws-client', () => ({ createWebSocket: vi.fn(), toSocketConnection: vi.fn() }));

vi.mock('vscode', () => ({
  l10n: { t: (message: string, ...args: string[]) => message.replace(/\{(\d+)\}/g, (_, index: string) => args[Number(index)] ?? '') }
}));

const project = (name: string, projectDirectory: string, isIar = false) =>
  ({
    id: { id: `~Developer-rules/Developer-rules/1/${name}`, name, project: name, isIar },
    projectDirectory
  }) as ProjectBean;

const projects = [project('rule-engine', '/work/rules/rule-engine'), project('rule-engine-demo', '/work/rules/rule-engine-demo')];

describe('engineProject', () => {
  test('the application and the name of the project of a directory', () => {
    expect(engineProject(projects, '/work/rules/rule-engine-demo')).toEqual({ app: 'Developer-rules', project: 'rule-engine-demo' });
    expect(engineProject(projects, '/work/rules/rule-engine-demo/')).toEqual({ app: 'Developer-rules', project: 'rule-engine-demo' });
  });

  test('no project of another directory, nor a packed one', () => {
    expect(engineProject(projects, '/work/rules')).toBeUndefined();
    expect(engineProject([project('portal', '/work/rules/portal.iar', true)], '/work/rules/portal.iar')).toBeUndefined();
  });
});

// the answers of the engine for a data class Invoice with its lines
const answers: Record<string, unknown> = {
  'meta/scripting/dataClasses': [
    { name: 'Invoice', fullQualifiedName: 'com.acme.Invoice', packageName: 'com.acme', path: 'dataclass/com/acme/Invoice.d.json' },
    { name: 'Line', fullQualifiedName: 'com.acme.Line', packageName: 'com.acme', path: 'dataclass/com/acme/Line.d.json' }
  ],
  'meta/rest/entityInfo com.acme.Invoice': {
    variables: [{ attribute: 'param', type: 'com.acme.Invoice', simpleType: 'Invoice', description: '' }],
    types: {
      'com.acme.Invoice': [
        { attribute: 'total', type: 'BigDecimal', simpleType: 'BigDecimal', description: 'with taxes' },
        { attribute: 'lines', type: 'List<com.acme.Line>', simpleType: 'List<Line>', description: '' }
      ],
      'com.acme.Line': [{ attribute: 'amount', type: 'BigDecimal', simpleType: 'BigDecimal', description: '' }]
    }
  },
  'meta/rest/entityInfo com.acme.Line': {
    variables: [],
    types: { 'com.acme.Line': [{ attribute: 'amount', type: 'BigDecimal', simpleType: 'BigDecimal', description: '' }] }
  }
};

test('readDataClasses: each data class of the project with its fields', async () => {
  const context = { app: 'Developer-rules', project: 'rule-engine-demo' };
  const requests: unknown[] = [];
  const request = (async (method: string, params?: { fullQualifiedName?: string }) => {
    requests.push([method, params]);
    return answers[params?.fullQualifiedName ? `${method} ${params.fullQualifiedName}` : method];
  }) as InscriptionRequest;

  expect(await readDataClasses(request, context)).toEqual([
    {
      name: 'Invoice',
      fullQualifiedName: 'com.acme.Invoice',
      packageName: 'com.acme',
      path: 'dataclass/com/acme/Invoice.d.json',
      fields: [
        { name: 'total', type: 'BigDecimal', simpleType: 'BigDecimal', description: 'with taxes' },
        { name: 'lines', type: 'List<com.acme.Line>', simpleType: 'List<Line>', description: '' }
      ]
    },
    {
      name: 'Line',
      fullQualifiedName: 'com.acme.Line',
      packageName: 'com.acme',
      path: 'dataclass/com/acme/Line.d.json',
      fields: [{ name: 'amount', type: 'BigDecimal', simpleType: 'BigDecimal', description: '' }]
    }
  ]);
  expect(requests).toEqual([
    ['meta/scripting/dataClasses', context],
    ['meta/rest/entityInfo', { context, fullQualifiedName: 'com.acme.Invoice' }],
    ['meta/rest/entityInfo', { context, fullQualifiedName: 'com.acme.Line' }]
  ]);
});

test('engineDataClasses: no data classes while the engine does not run or does not know the project', async () => {
  await expect(engineDataClasses(undefined, '/work/rules/rule-engine-demo')).rejects.toThrow('The Axon Ivy Engine is not running yet.');
  const engine = { websocketUrl: new URL('ws://localhost:8081/~Developer-rules/'), projects: async () => projects };
  await expect(engineDataClasses(engine, '/work/other')).rejects.toThrow('The Axon Ivy Engine does not know the project /work/other yet.');
});
