import { EventEmitter, type Event } from 'vscode';
import type { SelectedElement } from '../base/process-editor-connector';
import { engineDataClasses, type DataClass, type ProjectContext } from './engine-data-classes';

export type { DataClass, DataClassField, ProjectContext } from './engine-data-classes';

export interface DesignerApi {
  onDidChangeSelectedElement: Event<SelectedElement>;
  dataClasses(context: ProjectContext): Promise<DataClass[]>;
}

const selectedElementEmitter = new EventEmitter<SelectedElement>();
let websocketUrl: URL | undefined;

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event,
  dataClasses: context => engineDataClasses(websocketUrl, context)
};

export const fireSelectedElement = (element: SelectedElement) => selectedElementEmitter.fire(element);

export const setEngine = (url: URL) => {
  websocketUrl = url;
};
