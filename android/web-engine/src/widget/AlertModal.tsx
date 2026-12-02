import { Component, For, Show, createSignal } from 'solid-js';
import { Input, Modal, Select } from '../component';
import type { SelectDataSourceItem } from '../component';
import type { AlertItem } from '../types';

export interface AlertModalProps {
  symbolName: string;
  currentPrice: number;
  alerts: AlertItem[];
  onCreateAlert: (alert: Omit<AlertItem, 'id' | 'triggered' | 'createdAt'>) => void;
  onRemoveAlert: (id: string) => void;
  onClose: () => void;
}

const CONDITIONS: SelectDataSourceItem[] = [
  { key: 'crossing_up', text: 'Crossing Up (Price >= Level)' },
  { key: 'crossing_down', text: 'Crossing Down (Price <= Level)' },
];

const AlertModal: Component<AlertModalProps> = (props) => {
  const [condition, setCondition] = createSignal<'crossing_up' | 'crossing_down'>('crossing_up');
  const [price, setPrice] = createSignal<string>(String(props.currentPrice || 0));
  const [note, setNote] = createSignal<string>(`${props.symbolName} Alert`);

  return (
    <Modal
      title={`Price Alerts — ${props.symbolName}`}
      width={480}
      onClose={props.onClose}
      buttons={[
        { type: 'cancel', children: 'Close', onClick: props.onClose },
        {
          type: 'confirm',
          children: 'Create Alert',
          onClick: () => {
            const num = Number(price());
            if (!Number.isFinite(num) || num <= 0) return;
            props.onCreateAlert({
              symbol: props.symbolName,
              condition: condition(),
              price: num,
              note: note().trim() || `${props.symbolName} @ ${num}`,
            });
          },
        },
      ]}
    >
      <div class="tv-settings-grid">
        <span>Condition</span>
        <Select
          style={{ width: '250px' }}
          value={CONDITIONS.find((c) => c.key === condition())?.text}
          dataSource={CONDITIONS}
          onSelected={(item) => setCondition((item as SelectDataSourceItem).key as 'crossing_up' | 'crossing_down')}
        />

        <span>Target Price</span>
        <Input
          style={{ width: '250px' }}
          value={price()}
          onChange={(v) => setPrice(String(v))}
        />

        <span>Alert Note</span>
        <Input
          style={{ width: '250px' }}
          value={note()}
          onChange={(v) => setNote(String(v))}
        />
      </div>

      <Show when={props.alerts.length > 0}>
        <div style={{ 'margin-top': '14px', 'border-top': '1px solid var(--tv-border)', 'padding-top': '10px' }}>
          <div style={{ 'font-size': '11px', 'font-weight': '700', color: 'var(--tv-text-muted)', 'margin-bottom': '6px', 'text-transform': 'uppercase' }}>
            Saved Alerts ({props.alerts.length})
          </div>
          <div style={{ 'max-height': '160px', 'overflow-y': 'auto' }}>
            <For each={props.alerts}>
              {(al) => (
                <div
                  style={{
                    display: 'flex',
                    'align-items': 'center',
                    'justify-content': 'space-between',
                    padding: '6px 4px',
                    'border-bottom': '1px solid color-mix(in srgb, var(--tv-border) 45%, transparent)',
                    'font-size': '12.5px',
                  }}
                >
                  <div>
                    <b>{al.symbol}</b> {al.condition === 'crossing_up' ? '≥' : '≤'} <b>{al.price}</b>
                    <span style={{ 'margin-left': '8px', 'font-size': '11px', color: al.triggered ? 'var(--tv-up)' : 'var(--tv-text-muted)' }}>
                      ({al.triggered ? 'Triggered ✓' : 'Active'})
                    </span>
                  </div>
                  <button
                    type="button"
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: 'var(--tv-down)',
                      cursor: 'pointer',
                      padding: '4px 8px',
                      'border-radius': '4px',
                    }}
                    title="Delete Alert"
                    onClick={() => props.onRemoveAlert(al.id)}
                  >
                    ✕
                  </button>
                </div>
              )}
            </For>
          </div>
        </div>
      </Show>
    </Modal>
  );
};

export default AlertModal;
