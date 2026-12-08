import { isExtensionActionPayload, type InscriptionActionArgs } from '@axonivy/process-editor-inscription-protocol';
import { commands, extensions, l10n, type Uri } from 'vscode';
import { designerApi } from '../../../api/designer-api';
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
 * The values the command answers go into the configuration of the element.
 */
export const handleExtensionAction = async ({ context, payload }: InscriptionActionArgs, process: Uri) => {
  const action = payloadOf(payload);
  if (!isExtensionActionPayload(action)) {
    return;
  }
  const { extensionId, actionId } = action;
  const extension = extensions.getExtension(extensionId);
  if (!extension || !isContributed(extension.packageJSON, actionId)) {
    logErrorMessage(l10n.t('The extension {0} has no command {1}.', extensionId, actionId));
    return;
  }
  const element = { app: context.app, project: context.project, pid: context.pid };
  try {
    await extension.activate();
    const values = await commands.executeCommand<Record<string, string> | undefined>(actionId, { ...element, uri: process.toString() });
    if (values) {
      await designerApi.saveProgramConfig(element, values);
    }
  } catch (error) {
    logErrorMessage(l10n.t('The command {0} failed: {1}', actionId, error instanceof Error ? error.message : String(error)));
  }
};
