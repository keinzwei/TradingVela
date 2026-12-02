/**
 * Compatibility re-export: TradingVela v1.2 replaced RealMarketProvider with
 * OpenBBMultiSourceProvider (simultaneous multi-source real-time market engine).
 */
export {
  DEFAULT_OPENBB_CONFIG,
  DEFAULT_XAUUSD_SYMBOL,
  OPENBB_GLOBAL_INSTRUMENTS,
  OPENBB_GLOBAL_INSTRUMENTS as REAL_GLOBAL_INSTRUMENTS,
  OpenBBMultiSourceProvider,
  OpenBBMultiSourceProvider as RealMarketProvider,
  computeConsensusQuote,
  type OpenBBInstrumentConfig,
  type OpenBBInstrumentConfig as RealInstrumentConfig,
} from './OpenBBMultiSourceProvider';
