export type ElementId = {
  app: string;
  project: string;
  pid: string;
  /** The URI of the .p.json file of the process. */
  uri: string;
};

export type SelectedElement = ElementId | undefined;
