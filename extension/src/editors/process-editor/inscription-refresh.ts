import type { Disposable } from 'vscode';

const listeners = new Set<() => void>();

/** The inscription view of an open process editor reloads its element when another client changed it. */
export const onInscriptionRefresh = (listener: () => void): Disposable => {
  listeners.add(listener);
  return { dispose: () => listeners.delete(listener) };
};

/** After a change of element data that the engine does not announce to the inscription views, e.g. through the API. */
export const refreshInscriptions = () => listeners.forEach(listener => listener());
