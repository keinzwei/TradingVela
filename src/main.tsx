import { render } from 'solid-js/web';
import './styles/tradingview.less';
import TradingVelaApp from './TradingVelaApp';

const root = document.getElementById('root');
if (!root) {
  throw new Error('Root element #root not found');
}

render(() => <TradingVelaApp />, root);
