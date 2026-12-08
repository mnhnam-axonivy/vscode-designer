import { EventEmitter, type Event } from 'vscode';
import type { SelectedElement } from '../base/process-editor-connector';

export interface DesignerApi {
  onDidChangeSelectedElement: Event<SelectedElement>;
}

const selectedElementEmitter = new EventEmitter<SelectedElement>();

export const designerApi: DesignerApi = {
  onDidChangeSelectedElement: selectedElementEmitter.event
};

export const fireSelectedElement = (element: SelectedElement) => selectedElementEmitter.fire(element);
