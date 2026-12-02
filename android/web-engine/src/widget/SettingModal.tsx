import { Component, createSignal } from 'solid-js';
import { Modal, Select, Switch } from '../component';
import type { SelectDataSourceItem } from '../component';
import type { ChartStyleType } from '../types';

export interface SettingModalProps {
  theme: 'dark' | 'light';
  chartStyle: ChartStyleType;
  scaleState: {
    logScale: boolean;
    scaleMode: 'price' | 'percent';
    autoScale: boolean;
    gridlines: boolean;
    currentPriceLine: boolean;
    countdown: boolean;
  };
  onThemeChange: (theme: 'dark' | 'light') => void;
  onStyleChange: (style: ChartStyleType) => void;
  onScaleChange: (patch: Partial<SettingModalProps['scaleState']>) => void;
  onClose: () => void;
}

const STYLE_ITEMS: SelectDataSourceItem[] = [
  { key: 'candles', text: 'Candles' },
  { key: 'hollow_candles', text: 'Hollow Candles' },
  { key: 'bars', text: 'Bars (OHLC)' },
  { key: 'heikinashi', text: 'Heikin Ashi' },
  { key: 'line', text: 'Line' },
  { key: 'area', text: 'Area' },
  { key: 'baseline', text: 'Baseline' },
  { key: 'columns', text: 'Columns' },
];

const SCALE_ITEMS: SelectDataSourceItem[] = [
  { key: 'price', text: 'Regular Price' },
  { key: 'percent', text: 'Percentage (%)' },
];

const THEME_ITEMS: SelectDataSourceItem[] = [
  { key: 'dark', text: 'TradingView Dark (#131722)' },
  { key: 'light', text: 'TradingView Light (#FFFFFF)' },
];

const SettingModal: Component<SettingModalProps> = (props) => {
  const [localScale, setLocalScale] = createSignal({ ...props.scaleState });

  const updatePatch = (patch: Partial<SettingModalProps['scaleState']>) => {
    const merged = { ...localScale(), ...patch };
    setLocalScale(merged);
    props.onScaleChange(patch);
  };

  return (
    <Modal
      title="Chart Settings"
      width={500}
      onClose={props.onClose}
      buttons={[
        {
          type: 'cancel',
          children: 'Reset Defaults',
          onClick: () => {
            props.onStyleChange('candles');
            updatePatch({
              logScale: false,
              scaleMode: 'price',
              autoScale: true,
              gridlines: true,
              currentPriceLine: true,
              countdown: true,
            });
          },
        },
        {
          type: 'confirm',
          children: 'Ok',
          onClick: props.onClose,
        },
      ]}
    >
      <div class="tv-settings-grid">
        <span>Appearance Theme</span>
        <Select
          style={{ width: '210px' }}
          value={THEME_ITEMS.find((t) => t.key === props.theme)?.text}
          dataSource={THEME_ITEMS}
          onSelected={(item) => props.onThemeChange((item as SelectDataSourceItem).key as 'dark' | 'light')}
        />

        <span>Candle / Price Style</span>
        <Select
          style={{ width: '210px' }}
          value={STYLE_ITEMS.find((s) => s.key === props.chartStyle)?.text}
          dataSource={STYLE_ITEMS}
          onSelected={(item) => props.onStyleChange((item as SelectDataSourceItem).key as ChartStyleType)}
        />

        <span>Price Scale Mode</span>
        <Select
          style={{ width: '210px' }}
          value={SCALE_ITEMS.find((s) => s.key === localScale().scaleMode)?.text}
          dataSource={SCALE_ITEMS}
          onSelected={(item) => updatePatch({ scaleMode: (item as SelectDataSourceItem).key as 'price' | 'percent' })}
        />

        <span>Logarithmic Scale (log)</span>
        <Switch
          open={localScale().logScale}
          onChange={() => updatePatch({ logScale: !localScale().logScale })}
        />

        <span>Auto-Fit Price Scale (auto)</span>
        <Switch
          open={localScale().autoScale}
          onChange={() => updatePatch({ autoScale: !localScale().autoScale })}
        />

        <span>Last Price Dashed Line</span>
        <Switch
          open={localScale().currentPriceLine}
          onChange={() => updatePatch({ currentPriceLine: !localScale().currentPriceLine })}
        />

        <span>Countdown to Bar Close</span>
        <Switch
          open={localScale().countdown}
          onChange={() => updatePatch({ countdown: !localScale().countdown })}
        />

        <span>Background Grid Lines</span>
        <Switch
          open={localScale().gridlines}
          onChange={() => updatePatch({ gridlines: !localScale().gridlines })}
        />
      </div>
    </Modal>
  );
};

export default SettingModal;
