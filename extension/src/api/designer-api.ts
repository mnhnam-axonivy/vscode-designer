import { EventEmitter, type Event } from 'vscode';
import type { ElementId, SelectedElement } from '../base/process-editor-connector';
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

export interface DesignerApi {
  onDidChangeSelectedElement: Event<SelectedElement>;
  dataClasses(projectDirectory: string): Promise<DataClass[]>;
  programConfig(element: ElementId): Promise<ProgramConfig | undefined>;
  saveProgramConfig(element: ElementId, values: Record<string, string | undefined>): Promise<ValidationMessage[]>;
  processData(element: ElementId): Promise<ProcessData>;
}

const selectedElementEmitter = new EventEmitter<SelectedElement>();
let engine: Engine | undefined;

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event,
  dataClasses: projectDirectory => engineDataClasses(engine, projectDirectory),
  programConfig: element => programConfig(engine, element),
  saveProgramConfig: (element, values) => saveProgramConfig(engine, element, values),
  processData: element => processData(engine, element)
};

export const fireSelectedElement = (element: SelectedElement) => selectedElementEmitter.fire(element);

export const setEngine = (running: Engine) => {
  engine = running;
};
