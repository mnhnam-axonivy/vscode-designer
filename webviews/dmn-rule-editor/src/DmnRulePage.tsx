import type { InscriptionContext } from '@axonivy/process-editor-inscription-protocol';
import { Button, Flex, Message, PanelMessage, Spinner } from '@axonivy/ui-components';
import { IvyIcons } from '@axonivy/ui-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDmnRuleEditor } from './context/useDmnRuleEditor';
import { DataClassPicker } from './DataClassPicker';
import type { ChosenObject, RuleDataClass } from './protocol';
import { useDataClasses } from './useDataClasses';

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

const chosenObject = ({ name, fullQualifiedName, fields }: RuleDataClass): ChosenObject => ({
  dataClass: name,
  fullQualifiedName,
  fields: fields.map(field => ({ name: field.name, type: field.type }))
});

const hasSupportedField = (dataClass?: RuleDataClass) => dataClass?.fields.some(field => field.supported) ?? false;

export const DmnRulePage = ({ context }: { context?: InscriptionContext }) => {
  const { t } = useTranslation();
  const [input, setInput] = useState<string>();
  const [output, setOutput] = useState<string>();
  const { rule, apply, skip } = useDmnRuleEditor();
  const ruleDataClasses = useDataClasses(context, rule.data?.supportedTypes ?? []);

  if (rule.isPending || ruleDataClasses.loading) {
    return <Loading />;
  }
  if (rule.isError || ruleDataClasses.error) {
    const error = rule.error ?? ruleDataClasses.error;
    return <PanelMessage icon={IvyIcons.ErrorXMark} message={t('error', { error: error?.message })} />;
  }
  const model = rule.data.model;
  const dataClasses = ruleDataClasses.dataClasses;
  if (dataClasses.length === 0) {
    return <NoDataClasses model={model} onSkip={skip} />;
  }

  const inputClass = dataClasses.find(dataClass => dataClass.fullQualifiedName === input);
  const outputClass = dataClasses.find(dataClass => dataClass.fullQualifiedName === output);
  const create = () => {
    if (inputClass && outputClass) {
      apply.mutate({ input: chosenObject(inputClass), output: chosenObject(outputClass) });
    }
  };

  return (
    <Flex direction='column' gap={4} className='max-w-3xl p-6'>
      <PageHeader model={model} />
      <DataClassPicker title={t('input')} help={t('inputHelp')} dataClasses={dataClasses} value={input} onChange={setInput} />
      <DataClassPicker title={t('output')} help={t('outputHelp')} dataClasses={dataClasses} value={output} onChange={setOutput} />
      {apply.isError && <Message variant='error' message={apply.error.message} />}
      <Flex gap={2}>
        <Button
          variant='primary'
          size='large'
          disabled={apply.isPending || !hasSupportedField(inputClass) || !hasSupportedField(outputClass)}
          icon={apply.isPending ? IvyIcons.Spinner : IvyIcons.Plus}
          spin={apply.isPending}
          onClick={create}
        >
          {t('create')}
        </Button>
        <Button size='large' onClick={skip}>
          {t('skip')}
        </Button>
      </Flex>
    </Flex>
  );
};
