import { EventEmitter, type Event } from 'vscode';
import { engineDataClasses, type DataClass } from './engine-data-classes';
import type { Engine } from './inscription-connection';
import {
  processData,
  programConfig,
  saveProgramConfig,
  type ProcessData,
  type ProgramConfig,
  type ValidationMessage
} from './program-elements';

export type { DataClass, DataClassField } from './engine-data-classes';
export type { ProcessData, ProgramConfig, ValidationMessage } from './program-elements';

/** An element of a process, as the inscription of the engine knows it, and the process file it is in. */
export type ProcessElement = {
  app: string;
  project: string;
  pid: string;
  /** The URI of the .p.json file of the process. */
  uri: string;
};

/**
 * What other extensions can use, as the exports of this extension:
 * <code>extensions.getExtension('axonivy.vscode-designer-14')?.exports</code>.
 */
export interface DesignerApi {
  /** Fires when the selection of the active process editor changes: its first selected element, or undefined. */
  onDidChangeSelectedElement: Event<ProcessElement | undefined>;
  /**
   * @returns the web socket URL of the engine, e.g. for its inscription server at <code>ivy-inscription-lsp</code>;
   *          undefined until the engine runs
   */
  engineWebSocketUrl(): string | undefined;
  /**
   * The data classes of a project and of the projects it requires, as the engine compiled them: with their fields, of
   * the types the data class editor shows.
   *
   * @param projectDirectory the directory of the project
   * @throws while the engine does not run or does not know the project
   */
  dataClasses(projectDirectory: string): Promise<DataClass[]>;
  /**
   * The configuration of a program element, e.g. a Program Interface activity: its Java class and the values of its
   * editor, by their keys.
   *
   * @returns undefined for another element
   * @throws while the engine does not run
   */
  programConfig(element: ProcessElement): Promise<ProgramConfig | undefined>;
  /**
   * Saves values into the configuration of a program element as it is now: an empty or undefined value removes its
   * key, the other keys keep theirs. The inscription views of the open process editors reload the element.
   *
   * @returns the validation messages of the element
   * @throws for another element, one that cannot be changed, or while the engine does not run
   */
  saveProgramConfig(element: ProcessElement, values: Record<string, string | undefined>): Promise<ValidationMessage[]>;
  /**
   * The process data an element reads, as the scripts of its editor see it: the variables, e.g. in, and the fields of
   * every type they lead to.
   *
   * @throws while the engine does not run
   */
  processData(element: ProcessElement): Promise<ProcessData>;
}

const selectedElementEmitter = new EventEmitter<ProcessElement | undefined>();
let engine: Engine | undefined;

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event,
  engineWebSocketUrl: () => engine?.websocketUrl.toString(),
  dataClasses: projectDirectory => engineDataClasses(engine, projectDirectory),
  programConfig: element => programConfig(engine, element),
  saveProgramConfig: (element, values) => saveProgramConfig(engine, element, values),
  processData: element => processData(engine, element)
};

export const fireSelectedElement = (element: ProcessElement | undefined) => selectedElementEmitter.fire(element);

export const setEngine = (running: Engine) => {
  engine = running;
};
