import { Button, Flex, Message, Spinner } from '@axonivy/ui-components';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { HOST_EXTENSION } from 'vscode-messenger-common';
import type { Messenger } from 'vscode-messenger-webview';
import { FieldList } from './FieldList';
import { DmnRuleEditorApplyRequest, DmnRuleEditorInitRequest, DmnRuleEditorSkipNotification, type DmnRuleEditorInit } from './protocol';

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

export const DmnRulePage = ({ messenger }: { messenger: Messenger }) => {
  const { t } = useTranslation();
  const [ruleData, setRuleData] = useState<DmnRuleEditorInit>();
  const [inputs, setInputs] = useState<string[]>([]);
  const [outputs, setOutputs] = useState<string[]>([]);
  const [error, setError] = useState<string>();
  const [applying, setApplying] = useState(false);

  useEffect(() => {
    messenger.sendRequest(DmnRuleEditorInitRequest, HOST_EXTENSION).then(setRuleData);
  }, [messenger]);

  if (!ruleData) {
    return <Loading />;
  }
  const skip = () => messenger.sendNotification(DmnRuleEditorSkipNotification, HOST_EXTENSION);
  if (ruleData.fields.length === 0) {
    return <NoDataClasses model={ruleData.model} onSkip={skip} />;
  }

  const apply = async () => {
    setApplying(true);
    try {
      const result = await messenger.sendRequest(DmnRuleEditorApplyRequest, HOST_EXTENSION, { inputs, outputs });
      setError(result.error);
    } finally {
      setApplying(false);
    }
  };

  return (
    <Flex direction='column' gap={4} className='max-w-3xl p-6'>
      <PageHeader model={ruleData.model} />
      <FieldList
        title={t('inputs')}
        help={t('inputsHelp')}
        fields={ruleData.fields}
        value={inputs}
        onChange={setInputs}
        excludedIds={outputs}
      />
      <FieldList
        title={t('outputs')}
        help={t('outputsHelp')}
        fields={ruleData.fields}
        value={outputs}
        onChange={setOutputs}
        excludedIds={inputs}
      />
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
