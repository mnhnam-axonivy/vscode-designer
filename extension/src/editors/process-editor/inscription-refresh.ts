import type { Disposable } from 'vscode';

const listeners = new Set<() => void>();

export const onInscriptionRefresh = (listener: () => void): Disposable => {
  listeners.add(listener);
  return { dispose: () => listeners.delete(listener) };
};

export const refreshInscriptions = () => listeners.forEach(listener => listener());
