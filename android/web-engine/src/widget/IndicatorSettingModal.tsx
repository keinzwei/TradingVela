import { Component, For, Show, createSignal } from 'solid-js';
import type { IndicatorHandle, InputValue } from '@luxalgo/vela';
import { Input, Modal, Select, Switch } from '../component';

export interface IndicatorSettingModalProps {
  handle: IndicatorHandle;
  onClose: () => void;
}

const IndicatorSettingModal: Component<IndicatorSettingModalProps> = (props) => {
  const initialValues: Record<string, InputValue> = {};
  for (const inp of props.handle.inputs ?? []) {
    initialValues[inp.key] = inp.defval;
  }
  const [values, setValues] = createSignal<Record<string, InputValue>>(initialValues);

  const applyConfirm = () => {
    props.handle.setInputs(values());
    props.onClose();
  };

  return (
    <Modal
      title={`${props.handle.title || 'Indicator'} — Inputs`}
      width={460}
      onClose={props.onClose}
      buttons={[
        {
          type: 'cancel',
          children: 'Cancel',
          onClick: props.onClose,
        },
        {
          type: 'confirm',
          children: 'Apply',
          onClick: applyConfirm,
        },
      ]}
    >
      <Show
        when={(props.handle.inputs?.length ?? 0) > 0}
        fallback={<div style={{ padding: '16px 0', color: 'var(--tv-text-muted)' }}>This study has no configurable input parameters.</div>}
      >
        <div class="tv-settings-grid">
          <For each={props.handle.inputs}>
            {(inp) => {
              const val = () => values()[inp.key];
              return (
                <>
                  <span>{inp.title || inp.key}</span>
                  <div>
                    <Show when={inp.type === 'bool'}>
                      <Switch
                        open={Boolean(val())}
                        onChange={() => setValues((prev) => ({ ...prev, [inp.key]: !prev[inp.key] }))}
                      />
                    </Show>
                    <Show when={inp.options && inp.options.length > 0}>
                      <Select
                        style={{ width: '160px' }}
                        value={String(val() ?? '')}
                        dataSource={(inp.options ?? []).map((o) => String(o))}
                        onSelected={(sel) => setValues((prev) => ({ ...prev, [inp.key]: String(sel) }))}
                      />
                    </Show>
                    <Show when={inp.type !== 'bool' && (!inp.options || inp.options.length === 0)}>
                      <Input
                        style={{ width: '160px' }}
                        value={String(val() ?? '')}
                        onChange={(v) => {
                          const parsed = inp.type === 'int' || inp.type === 'float' ? Number(v) : String(v);
                          setValues((prev) => ({ ...prev, [inp.key]: parsed }));
                        }}
                      />
                    </Show>
                  </div>
                </>
              );
            }}
          </For>
        </div>
      </Show>
    </Modal>
  );
};

export default IndicatorSettingModal;
