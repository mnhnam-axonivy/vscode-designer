import { EventEmitter, type Event } from 'vscode';
import type { ElementId, SelectedElement } from '../base/process-editor-connector';
import { engineDataClasses, type DataClass, type ProjectContext } from './engine-data-classes';
import {
  processData,
  programConfig,
  saveProgramConfig,
  type ProcessData,
  type ProgramConfig,
  type ValidationMessage
} from './program-elements';

export type { DataClass, DataClassField, ProjectContext } from './engine-data-classes';
export type { ProcessData, ProgramConfig, ValidationMessage } from './program-elements';

export interface DesignerApi {
  onDidChangeSelectedElement: Event<SelectedElement>;
  dataClasses(context: ProjectContext): Promise<DataClass[]>;
  programConfig(element: ElementId): Promise<ProgramConfig | undefined>;
  saveProgramConfig(element: ElementId, values: Record<string, string | undefined>): Promise<ValidationMessage[]>;
  processData(element: ElementId): Promise<ProcessData>;
}

const selectedElementEmitter = new EventEmitter<SelectedElement>();
let websocketUrl: URL | undefined;

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event,
  dataClasses: context => engineDataClasses(websocketUrl, context),
  programConfig: element => programConfig(websocketUrl, element),
  saveProgramConfig: (element, values) => saveProgramConfig(websocketUrl, element, values),
  processData: element => processData(websocketUrl, element)
};

export const fireSelectedElement = (element: SelectedElement) => selectedElementEmitter.fire(element);

export const setEngine = (url: URL) => {
  websocketUrl = url;
};
