import { EventEmitter, type Event } from 'vscode';
import type { SelectedElement } from '../base/process-editor-connector';
import { engineDataClasses, type DataClass, type Engine } from './engine-data-classes';

export type { DataClass, DataClassField } from './engine-data-classes';

export interface DesignerApi {
  onDidChangeSelectedElement: Event<SelectedElement>;
  dataClasses(projectDirectory: string): Promise<DataClass[]>;
}

const selectedElementEmitter = new EventEmitter<SelectedElement>();
let engine: Engine | undefined;

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event,
  dataClasses: projectDirectory => engineDataClasses(engine, projectDirectory)
};

export const fireSelectedElement = (element: SelectedElement) => selectedElementEmitter.fire(element);

export const setEngine = (running: Engine) => {
  engine = running;
};
