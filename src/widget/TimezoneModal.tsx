import { Component, createSignal } from 'solid-js';
import { Modal, Select } from '../component';
import type { SelectDataSourceItem } from '../component';

export const TIMEZONE_OPTIONS: SelectDataSourceItem[] = [
  { key: 'Etc/UTC', text: '(UTC) Coordinated Universal Time' },
  { key: 'Asia/Jakarta', text: '(UTC+7) Bangkok / Jakarta / WIB' },
  { key: 'Asia/Singapore', text: '(UTC+8) Singapore / Hong Kong / WITA' },
  { key: 'Asia/Tokyo', text: '(UTC+9) Tokyo / Seoul / WIT' },
  { key: 'Europe/London', text: '(UTC+0) London' },
  { key: 'Europe/Berlin', text: '(UTC+1) Frankfurt / Berlin / Paris' },
  { key: 'America/New_York', text: '(UTC-5) New York (US Equities)' },
  { key: 'America/Chicago', text: '(UTC-6) Chicago (CME)' },
  { key: 'America/Los_Angeles', text: '(UTC-8) Los Angeles' },
  { key: 'Australia/Sydney', text: '(UTC+10) Sydney' },
];

export interface TimezoneModalProps {
  timezone: string;
  onConfirm: (tz: string) => void;
  onClose: () => void;
}

const TimezoneModal: Component<TimezoneModalProps> = (props) => {
  const [selected, setSelected] = createSignal(props.timezone);

  return (
    <Modal
      title="Select Timezone"
      width={420}
      onClose={props.onClose}
      buttons={[
        { type: 'cancel', children: 'Cancel', onClick: props.onClose },
        {
          type: 'confirm',
          children: 'Apply',
          onClick: () => {
            props.onConfirm(selected());
            props.onClose();
          },
        },
      ]}
    >
      <div style={{ padding: '18px 0', display: 'flex', 'justify-content': 'center' }}>
        <Select
          style={{ width: '340px' }}
          value={TIMEZONE_OPTIONS.find((z) => z.key === selected())?.text ?? selected()}
          dataSource={TIMEZONE_OPTIONS}
          onSelected={(z) => setSelected((z as SelectDataSourceItem).key)}
        />
      </div>
    </Modal>
  );
};

export default TimezoneModal;
