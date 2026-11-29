import { JSX, Component, mergeProps, Show, createSignal } from 'solid-js';

export interface InputProps {
  class?: string;
  style?: JSX.CSSProperties;
  prefix?: JSX.Element;
  suffix?: JSX.Element;
  precision?: number;
  min?: number;
  max?: number;
  placeholder?: string;
  value: string | number;
  disabled?: boolean;
  autofocus?: boolean;
  onChange?: (v: string | number) => void;
}

const Input: Component<InputProps> = (p) => {
  const props = mergeProps({ min: Number.MIN_SAFE_INTEGER, max: Number.MAX_SAFE_INTEGER }, p);
  let input: HTMLInputElement | undefined;

  const [status, setStatus] = createSignal('normal');

  const handleValue = (v: string) => {
    if ('precision' in props && props.precision !== undefined) {
      const decimalDigit = Math.max(0, Math.floor(props.precision));
      const reg = decimalDigit <= 0 ? /^[0-9]\d*$/ : new RegExp('^\\d+\\.?\\d{0,' + decimalDigit + '}$');
      if (v === '' || (reg.test(v) && +v >= props.min && +v <= props.max)) {
        props.onChange?.(v === '' ? v : +v);
      }
    } else {
      props.onChange?.(v);
    }
  };

  return (
    <div
      style={props.style}
      class={`klinecharts-pro-input ${props.class ?? ''}`}
      data-status={status()}
      onClick={() => input?.focus()}
    >
      <Show when={props.prefix}>
        <span class="prefix">{props.prefix}</span>
      </Show>
      <input
        ref={(el) => {
          input = el;
          if (props.autofocus) setTimeout(() => el.focus(), 10);
        }}
        class="value"
        disabled={props.disabled}
        placeholder={props.placeholder ?? ''}
        value={props.value}
        onFocus={() => setStatus('focus')}
        onBlur={() => setStatus('normal')}
        onInput={(e) => handleValue(e.currentTarget.value)}
        onChange={(e) => handleValue(e.currentTarget.value)}
      />
      <Show when={props.suffix}>
        <span class="suffix">{props.suffix}</span>
      </Show>
    </div>
  );
};

export default Input;
