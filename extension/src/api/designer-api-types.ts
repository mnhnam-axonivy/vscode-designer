/**
 * The API of the Axon Ivy Designer for other extensions, version 1:
 *
 * ```ts
 * const designer = extensions.getExtension<DesignerExports>('axonivy.vscode-designer-14');
 * const api = (designer?.isActive ? designer.exports : await designer?.activate())?.getApi(1);
 * ```
 *
 * An extension copies this file unchanged: it has no imports.
 */

/** An element of a process, as the engine addresses it: its application, its project and its pid. */
export type ElementId = { app: string; project: string; pid: string };

/** The configuration of a program element: its Java class and the values of its editor, by their keys. */
export type ProgramConfig = { javaClass: string; userConfig: Record<string, string>; readonly: boolean };

/** A variable or a field, as the fields of an inscription offer it; the type is its full name, e.g. List<com.acme.Line>. */
export type ProcessDataField = { attribute: string; type: string; simpleType: string; description: string };

/** The process data an element reads: its variables, e.g. in, and the fields of every type they lead to, by type. */
export type ProcessData = { variables: ProcessDataField[]; types: Record<string, ProcessDataField[]> };

export interface DesignerApi {
  /**
   * @returns the configuration of a program element; undefined for any other element
   * @throws while the engine does not run
   */
  programConfig(element: ElementId): Promise<ProgramConfig | undefined>;

  /**
   * @returns the process data an element reads, as the fields of its inscription offer it
   * @throws while the engine does not run
   */
  processData(element: ElementId): Promise<ProcessData>;
}

/** The exports of the Designer extension. */
export interface DesignerExports {
  /** @throws for a version that this Designer does not have */
  getApi(version: 1): DesignerApi;
}
