import type { ElementId } from '../base/process-editor-connector';
import type { ProjectBean } from '../engine/api/generated/client';
import { dataClasses, engineProject, type DataClass, type ProjectContext } from './engine-data-classes';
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
  programConfig(element: ElementId): Promise<ProgramConfig | undefined>;
  saveProgramConfig(element: ElementId, values: Record<string, string | undefined>): Promise<ValidationMessage[]>;
  processData(element: ElementId): Promise<ProcessData>;
  project(projectDirectory: string): Promise<ProjectContext | undefined>;
  dataClasses(project: ProjectContext): Promise<DataClass[]>;
}

let websocketUrl: URL | undefined;
let engineProjects: () => Promise<ProjectBean[] | undefined> = async () => undefined;

export const designerApi: DesignerApi = {
  programConfig: element => programConfig(websocketUrl, element),
  saveProgramConfig: (element, values) => saveProgramConfig(websocketUrl, element, values),
  processData: element => processData(websocketUrl, element),
  project: async projectDirectory => engineProject((await engineProjects()) ?? [], projectDirectory),
  dataClasses: project => dataClasses(websocketUrl, project)
};

export const setEngine = (url: URL, projects: () => Promise<ProjectBean[] | undefined>) => {
  websocketUrl = url;
  engineProjects = projects;
};
