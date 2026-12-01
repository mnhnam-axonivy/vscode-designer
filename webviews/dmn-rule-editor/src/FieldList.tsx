import { BasicMultiCombobox, cn, Flex, Label, type BasicComboboxItem } from '@axonivy/ui-components';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { RuleField } from './protocol';

const MAX_RESULTS = 50;

type FieldItem = BasicComboboxItem & { field: RuleField };

const fieldItem = (field: RuleField): FieldItem => ({ value: field.id, label: `${field.dataClass}.${field.name}`, field });

// built once per field: the search runs for every field on every keystroke
const searchTexts = new WeakMap<RuleField, string>();
const searchText = (field: RuleField) => {
  let text = searchTexts.get(field);
  if (text === undefined) {
    text = `${field.dataClass}.${field.name} ${field.type} ${field.namespace} ${field.project}`.toLowerCase();
    searchTexts.set(field, text);
  }
  return text;
};

const matchesQuery = ({ field }: FieldItem, query: string) => {
  const text = searchText(field);
  // two blanks in a row give an empty word, which is in every text
  return query
    .toLowerCase()
    .split(' ')
    .every(word => text.includes(word));
};

type FieldListProps = {
  title: string;
  help: string;
  fields: RuleField[];
  /** ids of the chosen fields */
  value: string[];
  onChange: (value: string[]) => void;
  /** ids of the fields chosen in the other list: a field is an input or an output, not both */
  excludedIds: string[];
};

export const FieldList = ({ title, help, fields, value, onChange, excludedIds }: FieldListProps) => {
  const { t } = useTranslation();
  const items = useMemo(() => {
    const excluded = new Set(excludedIds);
    return fields.filter(field => !excluded.has(field.id)).map(fieldItem);
  }, [fields, excludedIds]);
  const chosen = useMemo(() => {
    const itemsById = new Map(items.map(item => [item.value, item]));
    return value.flatMap(id => itemsById.get(id) ?? []);
  }, [items, value]);
  // a field of an unsupported type is listed, but choosing it changes nothing
  const choose = (selected: FieldItem[]) => onChange(selected.filter(item => item.field.supported).map(item => item.value));
  return (
    <Flex direction='column' gap={2}>
      <Flex direction='column' gap={1}>
        <Label>{title}</Label>
        <span className='text-xs text-n700'>{help}</span>
      </Flex>
      <BasicMultiCombobox<FieldItem>
        items={items}
        value={chosen}
        onValueChange={choose}
        filter={matchesQuery}
        limit={MAX_RESULTS}
        autoHighlight
        placeholder={chosen.length === 0 ? t('searchPlaceholder') : undefined}
        emptyLabel={t('noFieldFound')}
        chipRemoveLabel={t('remove')}
        itemRenderer={({ field }) => (
          <Flex alignItems='center' gap={2} className={cn('w-full min-w-0', !field.supported && 'opacity-50')}>
            <span className='truncate'>
              {!field.supported && `${t('unsupportedType')} `}
              {field.dataClass}.<b>{field.name}</b>
            </span>
            <span className='ml-auto shrink-0 text-n700'>{field.type}</span>
          </Flex>
        )}
      />
    </Flex>
  );
};
