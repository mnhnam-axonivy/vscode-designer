import { EventEmitter, type Event } from 'vscode';
import { engineDataClasses, type DataClass, type Engine } from './engine-data-classes';

export type { DataClass, DataClassField } from './engine-data-classes';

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
}

const selectedElementEmitter = new EventEmitter<ProcessElement | undefined>();
let engine: Engine | undefined;

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event,
  engineWebSocketUrl: () => engine?.websocketUrl.toString(),
  dataClasses: projectDirectory => engineDataClasses(engine, projectDirectory)
};

export const fireSelectedElement = (element: ProcessElement | undefined) => selectedElementEmitter.fire(element);

export const setEngine = (running: Engine) => {
  engine = running;
};
