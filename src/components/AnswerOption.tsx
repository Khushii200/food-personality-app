import type { AnswerOption as Option } from '../quiz/questions';

interface Props {
  option: Option;
  name: string;
  letter: string;
  checked: boolean;
  onSelect: () => void;
}

/**
 * One answer card. Built on a real radio input so arrow keys, screen readers
 * and form semantics work out of the box. The selected state is shown by a
 * tick mark, a thicker border and a lift, never by colour alone.
 */
export function AnswerOption({ option, name, letter, checked, onSelect }: Props) {
  return (
    <label className={`answer ${checked ? 'answer--checked' : ''}`}>
      <input
        type="radio"
        className="visually-hidden"
        name={name}
        value={option.id}
        checked={checked}
        onChange={onSelect}
      />
      <span className="answer__emoji" aria-hidden="true">{option.emoji}</span>
      <span className="answer__label">
        <span className="visually-hidden">Option {letter}: </span>
        {option.label}
      </span>
      <span className="answer__tick" aria-hidden="true">
        <svg viewBox="0 0 20 20" width="16" height="16">
          <path d="M4 10.5l4 4 8-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
    </label>
  );
}
