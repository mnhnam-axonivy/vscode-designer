import { EventEmitter, type Event } from 'vscode';
import type { SelectedElement } from '../base/process-editor-connector';

/**
 * What other extensions can use, as the exports of this extension:
 * <code>extensions.getExtension('axonivy.vscode-designer-14')?.exports</code>.
 */
export interface DesignerApi {
  /** Fires when the selection of the active process editor changes: its first selected element, or undefined. */
  onDidChangeSelectedElement: Event<SelectedElement>;
}

const selectedElementEmitter = new EventEmitter<SelectedElement>();

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event
};

export const fireSelectedElement = (element: SelectedElement) => selectedElementEmitter.fire(element);
