import { isExtensionActionPayload, type InscriptionActionArgs } from '@axonivy/process-editor-inscription-protocol';
import { commands, extensions, l10n, type Uri } from 'vscode';
import type { ProgramButtonArgs } from '../../../api/designer-api-types';
import { logErrorMessage } from '../../../base/logging-util';

const payloadOf = (payload: string): unknown => {
  try {
    return JSON.parse(payload);
  } catch {
    return undefined;
  }
};

const isContributed = (packageJSON: unknown, command: string) => {
  const contributed = (packageJSON as { contributes?: { commands?: { command?: string }[] } } | undefined)?.contributes?.commands;
  return Array.isArray(contributed) && contributed.some(candidate => candidate.command === command);
};

/**
 * A button of a program element: runs a command that the extension contributes, with the element and its process file.
 * What the command answers is not used: it changes the element through the API, see updateProgramConfig.
 */
export const handleExtensionAction = async ({ context, payload }: InscriptionActionArgs, processFile: Uri) => {
  const action = payloadOf(payload);
  if (!isExtensionActionPayload(action)) {
    logErrorMessage(l10n.t('A button of a program element names no extension and command: {0}', payload));
    return;
  }
  const { extensionId, actionId } = action;
  const extension = extensions.getExtension(extensionId);
  if (!extension || !isContributed(extension.packageJSON, actionId)) {
    logErrorMessage(l10n.t('The extension {0} has no command {1}.', extensionId, actionId));
    return;
  }
  const args: ProgramButtonArgs = { app: context.app, project: context.project, pid: context.pid, uri: processFile.toString() };
  try {
    await extension.activate();
    await commands.executeCommand(actionId, args);
  } catch (error) {
    logErrorMessage(l10n.t('The command {0} failed: {1}', actionId, error instanceof Error ? error.message : String(error)));
  }
};
