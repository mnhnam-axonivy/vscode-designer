import type { InscriptionContext } from '@axonivy/process-editor-inscription-protocol';
import { Button, Flex, Message, PanelMessage, Spinner } from '@axonivy/ui-components';
import { IvyIcons } from '@axonivy/ui-icons';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDmnRuleEditor } from './context/useDmnRuleEditor';
import { FieldList } from './FieldList';
import type { ChosenField } from './protocol';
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

export const DmnRulePage = ({ context }: { context?: InscriptionContext }) => {
  const { t } = useTranslation();
  const [inputs, setInputs] = useState<string[]>([]);
  const [outputs, setOutputs] = useState<string[]>([]);
  const { rule, apply, skip } = useDmnRuleEditor();
  const ruleFields = useRuleFields(context, rule.data?.supportedTypes ?? []);

  if (rule.isPending || ruleFields.loading) {
    return <Loading />;
  }
  if (rule.isError || ruleFields.error) {
    const error = rule.error ?? ruleFields.error;
    return <PanelMessage icon={IvyIcons.ErrorXMark} message={t('error', { error: error?.message })} />;
  }
  const model = rule.data.model;
  const fields = ruleFields.fields;
  if (fields.length === 0) {
    return <NoDataClasses model={model} onSkip={skip} />;
  }

  const fieldsById = new Map(fields.map(field => [field.id, field]));
  const chosen = (ids: string[]): ChosenField[] =>
    ids.flatMap(id => {
      const field = fieldsById.get(id);
      return field ? [{ dataClass: field.dataClass, name: field.name, type: field.type }] : [];
    });
  const create = () => apply.mutate({ inputs: chosen(inputs), outputs: chosen(outputs) });

  return (
    <Flex direction='column' gap={4} className='max-w-3xl p-6'>
      <PageHeader model={model} />
      <FieldList title={t('inputs')} help={t('inputsHelp')} fields={fields} value={inputs} onChange={setInputs} excludedIds={outputs} />
      <FieldList title={t('outputs')} help={t('outputsHelp')} fields={fields} value={outputs} onChange={setOutputs} excludedIds={inputs} />
      {apply.isError && <Message variant='error' message={apply.error.message} />}
      <Flex gap={2}>
        <Button
          variant='primary'
          size='large'
          disabled={apply.isPending || inputs.length === 0 || outputs.length === 0}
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
