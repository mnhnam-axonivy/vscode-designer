import fs from 'fs';
import path from 'path';
import { l10n, Uri, workspace } from 'vscode';
import { executeCommand } from '../base/commands';
import { logErrorMessage } from '../base/logging-util';
import { generateDmn } from '../editors/dmn-rule-editor/dmn-generator';
import { type AddCommandSelectionContext } from './ivy-project-explorer';
import {
  type InputStep,
  type MSStateBase,
  MultiStepCancelledError,
  MultiStepInput,
  MultiStepInvalidStateError,
  type ProjectSelection
} from './utils/multi-step-input';
import { validateProjectArtifactId } from './utils/util';

interface NewDmnRuleState extends MSStateBase {
  project?: ProjectSelection;
  name?: string;
  projectFromSelection?: ProjectSelection;
}

const DMN_FOLDER = 'dmn';

/** The panel to choose the inputs and outputs exists once the engine is started: before, the new file opens as it is. */
const openDmnRuleEditor = async (uri: Uri, model: string, projectPath: string) => {
  try {
    await executeCommand('ivyEditor.openDmnRuleEditor', uri, model, projectPath);
  } catch {
    await executeCommand('vscode.open', uri);
  }
};

export const addNewDmnRule = async (selectionContext: AddCommandSelectionContext) => {
  const dmnRuleUri = (projectPath: string, name: string) => Uri.joinPath(Uri.file(projectPath), DMN_FOLDER, `${name}.dmn`);

  const validateName = (typedName: string): string | undefined => {
    return validateProjectArtifactId(typedName) ?? validateNotExisting(typedName);
  };

  const validateNotExisting = (typedName: string): string | undefined => {
    const dmnRule = dmnRuleUri(newDmnRuleData.project?.path ?? '', typedName);
    if (fs.existsSync(dmnRule.fsPath)) {
      return l10n.t('A DMN rule with this name already exists: {0}', workspace.asRelativePath(dmnRule));
    }
  };

  const toProjectSelection = (project: string): ProjectSelection => ({
    label: project.substring(project.lastIndexOf(path.sep) + 1),
    description: project,
    path: project
  });

  const stepProject: InputStep<NewDmnRuleState> = async (input: MultiStepInput<NewDmnRuleState>, state: NewDmnRuleState) => {
    if (state.projectFromSelection && state.project === undefined) {
      state.project = state.projectFromSelection;
      state.projectFromSelection = undefined;
    } else {
      state.project = await input.showQuickPick<ProjectSelection>({
        title: state.dialogTitle,
        titleSuffix: l10n.t('Choose project'),
        placeholder: l10n.t('Select one of the available projects'),
        currentStep: state.currentStep,
        totalSteps: state.totalSteps,
        value: state.project ? state.project.label : '',
        items: selectionContext.existingIvyProjects.map(toProjectSelection)
      });
    }
  };

  const stepName: InputStep<NewDmnRuleState> = async (input: MultiStepInput<NewDmnRuleState>, state: NewDmnRuleState) => {
    state.name = await input.showTextInput({
      title: state.dialogTitle,
      titleSuffix: l10n.t('Choose name'),
      placeholder: l10n.t('Enter a rule name, e.g. member-discount'),
      currentStep: state.currentStep,
      totalSteps: state.totalSteps,
      value: state.name,
      validationFunction: validateName,
      onBack: (typedValue: string) => {
        state.name = typedValue;
      }
    });
  };

  const steps: InputStep<NewDmnRuleState>[] = [stepProject, stepName];

  const projectPathSelection = selectionContext.projectPathSelection;
  const newDmnRuleData: NewDmnRuleState = {
    dialogTitle: l10n.t('Add New DMN Rule'),
    currentStep: 1,
    totalSteps: steps.length,
    projectFromSelection: projectPathSelection ? toProjectSelection(projectPathSelection) : undefined
  };

  try {
    await new MultiStepInput<NewDmnRuleState>().stepThrough(steps, newDmnRuleData);
  } catch (err) {
    if (err instanceof MultiStepCancelledError) {
      if (err.message.trim()) {
        logErrorMessage(err.message);
      }
      return;
    } else {
      throw err;
    }
  }

  if (newDmnRuleData.name !== undefined && newDmnRuleData.project !== undefined) {
    const template = generateDmn({
      model: newDmnRuleData.name,
      inputs: [{ dataClass: '', name: 'input', type: 'string' }],
      outputs: [{ dataClass: '', name: 'output', type: 'string' }],
      description: 'Rename the input and the output, then add your rules.'
    });
    const dmnRule = dmnRuleUri(newDmnRuleData.project.path, newDmnRuleData.name);
    await workspace.fs.createDirectory(Uri.joinPath(Uri.file(newDmnRuleData.project.path), DMN_FOLDER));
    await workspace.fs.writeFile(dmnRule, new TextEncoder().encode(template));
    await openDmnRuleEditor(dmnRule, newDmnRuleData.name, newDmnRuleData.project.path);
  } else {
    throw new MultiStepInvalidStateError(
      'DMN rule creation failed due to corrupted input state. name or project selection is undefined. Current input state: ' +
        JSON.stringify(newDmnRuleData)
    );
  }
};
