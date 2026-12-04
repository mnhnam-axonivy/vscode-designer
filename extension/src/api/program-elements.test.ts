import { beforeEach, describe, expect, test, vi } from 'vitest';
import { onInscriptionRefresh } from '../editors/process-editor/inscription-refresh';
import type { InscriptionRequest } from './inscription-connection';
import { readProcessData, readProgramConfig, saveProgramConfig, writeProgramConfig } from './program-elements';

vi.mock('vscode', () => ({
  l10n: { t: (message: string, ...args: string[]) => message.replace(/\{(\d+)\}/g, (_, index: string) => args[Number(index)] ?? '') }
}));
// the requests of one call go to the request of the test
let engineRequest: InscriptionRequest;
vi.mock('./inscription-connection', () => ({
  runningEngine: (engine: unknown) => engine,
  withInscription: (_url: URL, run: (request: InscriptionRequest) => unknown) => run(engineRequest)
}));

const element = { app: 'Developer-rules', project: 'rule-engine-demo', pid: '19A2B6F8D1C4E3A7-f4', uri: 'file:///InvoicePricing.p.json' };
const context = { app: 'Developer-rules', project: 'rule-engine-demo', pid: '19A2B6F8D1C4E3A7-f4' };

const ruleTask = {
  readonly: false,
  data: {
    name: 'Business Rule Task',
    config: {
      javaClass: 'com.axonivy.utils.rule.engine.BusinessRuleTask',
      userConfig: { decision: 'invoice-discount#invoice_discount', input: 'in.invoice', output: 'in.invoice' },
      exceptionHandler: 'ivy:error:program:exception'
    }
  }
};

/** Answers data with the element, saveData with the messages; remembers each request. */
const engine = (answer: unknown = ruleTask) => {
  const requests: [string, unknown][] = [];
  const request = (async (method: string, params?: unknown) => {
    requests.push([method, params]);
    return method === 'data' ? structuredClone(answer) : [];
  }) as InscriptionRequest;
  return { request, requests };
};

beforeEach(() => {
  engineRequest = engine().request;
});

describe('readProgramConfig', () => {
  test('the Java class and the values of the editor of a program element', async () => {
    expect(await readProgramConfig(engine().request, element)).toEqual({
      javaClass: 'com.axonivy.utils.rule.engine.BusinessRuleTask',
      userConfig: { decision: 'invoice-discount#invoice_discount', input: 'in.invoice', output: 'in.invoice' },
      readonly: false
    });
  });

  test('nothing for another element', async () => {
    expect(
      await readProgramConfig(engine({ readonly: false, data: { name: 'script', config: { code: 'in.x = 1;' } } }).request, element)
    ).toBeUndefined();
  });
});

describe('writeProgramConfig', () => {
  test('changes the values it gets, removes the empty ones, keeps all else', async () => {
    const { request, requests } = engine();
    await writeProgramConfig(request, element, {
      'decision[invoice-discount#invoice_discount].input.age': 'in.age',
      input: '',
      output: undefined
    });

    expect(requests[0]).toEqual(['data', context]);
    expect(requests[1]).toEqual([
      'saveData',
      {
        context,
        data: {
          name: 'Business Rule Task',
          config: {
            javaClass: 'com.axonivy.utils.rule.engine.BusinessRuleTask',
            userConfig: {
              decision: 'invoice-discount#invoice_discount',
              'decision[invoice-discount#invoice_discount].input.age': 'in.age'
            },
            exceptionHandler: 'ivy:error:program:exception'
          }
        }
      }
    ]);
  });

  test('not into another element, nor a read-only one', async () => {
    await expect(writeProgramConfig(engine({ readonly: false, data: {} }).request, element, { input: 'in' })).rejects.toThrow(
      'The element 19A2B6F8D1C4E3A7-f4 is not a program element that can be changed.'
    );
    await expect(writeProgramConfig(engine({ ...ruleTask, readonly: true }).request, element, { input: 'in' })).rejects.toThrow(
      'is not a program element that can be changed'
    );
  });
});

test('readProcessData: the variables as the fields of the program editor see them', async () => {
  const { request, requests } = engine();
  await readProcessData(request, element);
  expect(requests).toEqual([['meta/scripting/in', { context, location: 'userConfig' }]]);
});

test('saveProgramConfig: the open inscription views reload the element', async () => {
  const refreshed = vi.fn();
  const listener = onInscriptionRefresh(refreshed);
  const running = { websocketUrl: new URL('ws://localhost:8081/~Developer-rules/'), projects: async () => [] };

  await saveProgramConfig(running, element, { input: 'in.order' });
  listener.dispose();
  await saveProgramConfig(running, element, { input: 'in.invoice' });

  expect(refreshed).toHaveBeenCalledTimes(1);
});
