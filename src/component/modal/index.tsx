import { ParentComponent, ParentProps, JSX, onMount, onCleanup } from 'solid-js';
import Button, { ButtonProps } from '../button';

export interface ModalProps extends ParentProps {
  width?: number;
  title?: JSX.Element;
  buttons?: ButtonProps[];
  onClose?: () => void;
  class?: string;
}

const Modal: ParentComponent<ModalProps> = (props) => {
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') {
      props.onClose?.();
    }
  };

  onMount(() => window.addEventListener('keydown', onKeyDown));
  onCleanup(() => window.removeEventListener('keydown', onKeyDown));

  return (
    <div
      class={`klinecharts-pro-modal ${props.class ?? ''}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) props.onClose?.();
      }}
    >
      <div
        style={{ width: `${props.width ?? 460}px`, 'max-width': '92vw' }}
        class="inner"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div class="title-container">
          <span>{props.title}</span>
          <button
            type="button"
            class="modal-close-btn"
            aria-label="Close"
            title="Close (Esc)"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              props.onClose?.();
            }}
          >
            <svg viewBox="0 0 18 18" width="16" height="16">
              <path
                fill="currentColor"
                d="M3.7 3.7a1 1 0 0 1 1.4 0L9 7.58l3.9-3.89a1 1 0 1 1 1.4 1.42L10.42 9l3.89 3.9a1 1 0 0 1-1.42 1.4L9 10.42l-3.9 3.89a1 1 0 0 1-1.4-1.42L7.58 9 3.7 5.1a1 1 0 0 1 0-1.4Z"
              />
            </svg>
          </button>
        </div>
        <div class="content-container">{props.children}</div>
        {props.buttons && props.buttons.length > 0 && (
          <div class="button-container">
            {props.buttons.map((button) => (
              <Button {...button}>{button.children}</Button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Modal;
