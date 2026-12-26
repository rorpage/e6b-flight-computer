import type { Entry } from '../lib/expr';
import { NumField } from './ui';

/**
 * A conversion box. The keypad treats it as a plain number (or a time).
 * The group separators in a calculated value are removed so that it can be edited.
 */
export function ConvField({ id, group, label, text, time, source, onChange }: { id: string; group: string; label: string; text: string; time?: boolean; source: boolean; onChange: (e: Entry) => void }) {
  return (
    <NumField id={id} group={group} label={label} cat={time ? 'time' : 'plain'} calculated={!source && text !== ''}
      entry={{ t: text.replace(/,/g, ''), u: time ? 'hr' : 'plain' }} onChange={onChange} />
  );
}
