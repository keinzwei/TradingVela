import { Component } from 'solid-js';
import { Modal } from '../component';

export interface ScreenshotModalProps {
  url: string;
  symbolName: string;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const ScreenshotModal: Component<ScreenshotModalProps> = (props) => {
  const handleSave = async () => {
    const fileName = `TradingVela_${props.symbolName}_${new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')}.png`;
    if (window.tradingVelaDesktop) {
      const saved = await window.tradingVelaDesktop.saveScreenshot(fileName, props.url);
      if (saved) props.onNotify('Chart snapshot saved to disk');
    } else {
      const a = document.createElement('a');
      a.download = fileName;
      a.href = props.url;
      a.click();
      props.onNotify('Chart snapshot downloaded');
    }
  };

  const handleCopy = async () => {
    if (window.tradingVelaDesktop) {
      const ok = await window.tradingVelaDesktop.copyImageToClipboard(props.url);
      if (ok) {
        props.onNotify('Chart image copied to clipboard');
        return;
      }
    }
    props.onNotify('Unable to copy image in browser mode');
  };

  return (
    <Modal
      title="Chart Snapshot"
      width={620}
      onClose={props.onClose}
      buttons={[
        { type: 'cancel', children: 'Copy Image', onClick: handleCopy },
        { type: 'confirm', children: 'Save PNG', onClick: handleSave },
      ]}
    >
      <div style={{ padding: '6px 0', display: 'flex', 'justify-content': 'center' }}>
        <img
          src={props.url}
          alt="Chart Snapshot"
          style={{
            width: '100%',
            'max-height': '360px',
            'object-fit': 'contain',
            'border-radius': '6px',
            border: '1px solid var(--tv-border)',
          }}
        />
      </div>
    </Modal>
  );
};

export default ScreenshotModal;
