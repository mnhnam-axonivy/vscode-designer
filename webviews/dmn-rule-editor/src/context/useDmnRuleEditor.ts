import { useMutation, useQuery } from '@tanstack/react-query';
import { HOST_EXTENSION } from 'vscode-messenger-common';
import {
  DmnRuleEditorApplyRequest,
  DmnRuleEditorRuleRequest,
  type DmnRuleEditorSelection,
  DmnRuleEditorSkipNotification
} from '../protocol';
import { genQueryKey } from '../query/query-client';
import { useMessenger } from './useMessenger';

export const useDmnRuleEditor = () => {
  const messenger = useMessenger();
  const rule = useQuery({
    queryKey: genQueryKey('rule'),
    queryFn: () => messenger.sendRequest(DmnRuleEditorRuleRequest, HOST_EXTENSION)
  });
  const apply = useMutation({
    mutationFn: async (selection: DmnRuleEditorSelection) => {
      const result = await messenger.sendRequest(DmnRuleEditorApplyRequest, HOST_EXTENSION, selection);
      if (result.error) {
        throw new Error(result.error);
      }
    }
  });
  const skip = () => messenger.sendNotification(DmnRuleEditorSkipNotification, HOST_EXTENSION);
  return { rule, apply, skip };
};
