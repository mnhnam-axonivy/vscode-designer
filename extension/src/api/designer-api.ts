import { l10n } from 'vscode';
import type { DesignerApi, DesignerExports } from './designer-api-types';
import { processData, programConfig, updateProgramConfig } from './program-elements';

let websocketUrl: URL | undefined;

const designerApi: DesignerApi = {
  programConfig: element => programConfig(websocketUrl, element),
  updateProgramConfig: (element, values) => updateProgramConfig(websocketUrl, element, values),
  processData: element => processData(websocketUrl, element)
};

export const designerExports: DesignerExports = {
  getApi: version => {
    if (version !== 1) {
      throw new Error(l10n.t('The Axon Ivy Designer has no API version {0}.', String(version)));
    }
    return designerApi;
  }
};

export const setEngine = (url: URL) => {
  websocketUrl = url;
};
