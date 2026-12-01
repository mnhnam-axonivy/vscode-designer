import type { InscriptionContext } from '@axonivy/process-editor-inscription-protocol';
import { Button, Flex, Message, Spinner } from '@axonivy/ui-components';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HOST_EXTENSION } from 'vscode-messenger-common';
import type { Messenger } from 'vscode-messenger-webview';
import { FieldList } from './FieldList';
import { type ChosenField, DmnRuleEditorApplyRequest, DmnRuleEditorRuleRequest, DmnRuleEditorSkipNotification } from './protocol';
import { useRuleFields } from './useRuleFields';

const Loading = () => (
  <Flex alignItems='center' justifyContent='center' className='h-screen'>
    <Spinner />
  </Flex>
);

const PageHeader = ({ model }: { model: string }) => {
  const { t } = useTranslation();
  return (
    <Flex direction='column' gap={1}>
      <h2 className='m-0 text-lg font-semibold'>{t('title', { model })}</h2>
      <span className='text-n700'>{t('intro')}</span>
    </Flex>
  );
};

const NoDataClasses = ({ model, onSkip }: { model: string; onSkip: () => void }) => {
  const { t } = useTranslation();
  return (
    <Flex direction='column' gap={4} className='max-w-3xl p-6'>
      <PageHeader model={model} />
      <Message variant='warning' message={t('noDataClasses')} />
      <Flex>
        <Button size='large' onClick={onSkip}>
          {t('skip')}
        </Button>
      </Flex>
    </Flex>
  );
};

export const DmnRulePage = ({ messenger, context }: { messenger: Messenger; context?: InscriptionContext }) => {
  const { t } = useTranslation();
  const [inputs, setInputs] = useState<string[]>([]);
  const [outputs, setOutputs] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [applying, setApplying] = useState(false);
  const rule = useQuery({
    queryKey: ['dmnRuleEditor', 'rule'],
    queryFn: () => messenger.sendRequest(DmnRuleEditorRuleRequest, HOST_EXTENSION)
  });
  const { loading, fields } = useRuleFields(context, rule.data?.supportedTypes ?? []);

  if (!rule.data || loading) {
    return <Loading />;
  }
  const model = rule.data.model;
  const skip = () => messenger.sendNotification(DmnRuleEditorSkipNotification, HOST_EXTENSION);
  if (fields.length === 0) {
    return <NoDataClasses model={model} onSkip={skip} />;
  }

  const fieldsById = new Map(fields.map(field => [field.id, field]));
  const chosen = (ids: string[]): ChosenField[] =>
    ids.flatMap(id => {
      const field = fieldsById.get(id);
      return field ? [{ dataClass: field.dataClass, name: field.name, type: field.type }] : [];
    });

  const apply = async () => {
    setApplying(true);
    try {
      const result = await messenger.sendRequest(DmnRuleEditorApplyRequest, HOST_EXTENSION, {
        inputs: chosen(inputs),
        outputs: chosen(outputs)
      });
      setError(result.error);
    } finally {
      setApplying(false);
    }
  };

  return (
    <Flex direction='column' gap={4} className='max-w-3xl p-6'>
      <PageHeader model={model} />
      <FieldList title={t('inputs')} help={t('inputsHelp')} fields={fields} value={inputs} onChange={setInputs} excludedIds={outputs} />
      <FieldList title={t('outputs')} help={t('outputsHelp')} fields={fields} value={outputs} onChange={setOutputs} excludedIds={inputs} />
      {error && <Message variant='error' message={error} />}
      <Flex gap={2}>
        <Button variant='primary' size='large' disabled={applying || inputs.length === 0 || outputs.length === 0} onClick={apply}>
          {t('create')}
        </Button>
        <Button size='large' onClick={skip}>
          {t('skip')}
        </Button>
      </Flex>
    </Flex>
  );
};
