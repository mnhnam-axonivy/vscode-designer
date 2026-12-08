import { l10n } from 'vscode';
import type { ProjectBean } from '../engine/api/generated/client';
import type { DesignerApi, DesignerExports } from './designer-api-types';
import { dataClasses, engineProject } from './engine-data-classes';
import { runningEngine } from './inscription-connection';
import { processData, programConfig, updateProgramConfig } from './program-elements';

let websocketUrl: URL | undefined;
let engineProjects: () => Promise<ProjectBean[] | undefined> = async () => undefined;

// the API answers the types of the protocol of the process editor: here they have to fit its own copies
const designerApi: DesignerApi = {
  programConfig: element => programConfig(websocketUrl, element),
  updateProgramConfig: (element, values) => updateProgramConfig(websocketUrl, element, values),
  processData: element => processData(websocketUrl, element),
  project: async projectDirectory => {
    runningEngine(websocketUrl);
    return engineProject((await engineProjects()) ?? [], projectDirectory);
  },
  dataClasses: project => dataClasses(websocketUrl, project)
};

export const designerExports: DesignerExports = {
  getApi: version => {
    if (version !== 1) {
      throw new Error(l10n.t('The Axon Ivy Designer has no API version {0}.', String(version)));
    }
    return designerApi;
  }
};

export const setEngine = (url: URL, projects: () => Promise<ProjectBean[] | undefined>) => {
  websocketUrl = url;
  engineProjects = projects;
};
