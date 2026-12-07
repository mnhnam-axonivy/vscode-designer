import { EventEmitter, type Event } from 'vscode';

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
}

const selectedElementEmitter = new EventEmitter<ProcessElement | undefined>();

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event
};

export const fireSelectedElement = (element: ProcessElement | undefined) => selectedElementEmitter.fire(element);
