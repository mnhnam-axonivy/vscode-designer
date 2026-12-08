import type { ElementId } from '../base/process-editor-connector';
import {
  processData,
  programConfig,
  saveProgramConfig,
  type ProcessData,
  type ProgramConfig,
  type ValidationMessage
} from './program-elements';

export type { ProcessData, ProgramConfig, ValidationMessage } from './program-elements';

export interface DesignerApi {
  programConfig(element: ElementId): Promise<ProgramConfig | undefined>;
  saveProgramConfig(element: ElementId, values: Record<string, string | undefined>): Promise<ValidationMessage[]>;
  processData(element: ElementId): Promise<ProcessData>;
}

let websocketUrl: URL | undefined;

export const designerApi: DesignerApi = {
  programConfig: element => programConfig(websocketUrl, element),
  saveProgramConfig: (element, values) => saveProgramConfig(websocketUrl, element, values),
  processData: element => processData(websocketUrl, element)
};

export const setEngine = (url: URL) => {
  websocketUrl = url;
};
