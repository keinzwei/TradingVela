import { Component, JSX } from 'solid-js';
import type { DrawingTypeKey } from '@luxalgo/vela';

import horizontalStraightLine from './horizontalStraightLine';
import horizontalRayLine from './horizontalRayLine';
import horizontalSegment from './horizontalSegment';
import verticalStraightLine from './verticalStraightLine';
import verticalRayLine from './verticalRayLine';
import verticalSegment from './verticalSegment';
import straightLine from './straightLine';
import rayLine from './rayLine';
import segment from './segment';
import arrow from './arrow';
import priceLine from './priceLine';
import priceChannelLine from './priceChannelLine';
import parallelStraightLine from './parallelStraightLine';
import fibonacciLine from './fibonacciLine';
import fibonacciSegment from './fibonacciSegment';
import fibonacciCircle from './fibonacciCircle';
import fibonacciSpiral from './fibonacciSpiral';
import fibonacciSpeedResistanceFan from './fibonacciSpeedResistanceFan';
import fibonacciExtension from './fibonacciExtension';
import gannBox from './gannBox';
import circle from './circle';
import triangle from './triangle';
import rect from './rect';
import parallelogram from './parallelogram';
import threeWaves from './threeWaves';
import fiveWaves from './fiveWaves';
import eightWaves from './eightWaves';
import anyWaves from './anyWaves';
import abcd from './abcd';
import xabcd from './xabcd';

import weakMagnet from './weakMagnet';
import strongMagnet from './strongMagnet';
import visible from './visible';
import invisible from './invisible';
import lock from './lock';
import unlock from './unlock';
import remove from './remove';

// Extra TradingView drawing icons (Crosshair, Brush, Text, Long/Short Position, FVG/SMC, Ruler, Eraser, StayMode)
const crosshairSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <path fill="currentColor" d="M13.5 3h1v8.5H23v1h-8.5V21h-1v-8.5H5v-1h8.5V3Z" transform="translate(0, 2)" />
  </svg>
);

const brushSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <path fill="currentColor" d="M20.7 6.3a1 1 0 0 1 0 1.4l-8.9 8.9-2.8.7.7-2.8 8.9-8.9a1 1 0 0 1 1.4 0l.7.7ZM7.5 18.5c1.4 0 2.5 1.1 2.5 2.5 0 1.7-1.5 2.5-3.5 2.5-.8 0-1.5-.3-2-.8.7-.2 1.2-.8 1.2-1.7 0-1.4.8-2.5 1.8-2.5Z" />
  </svg>
);

const textSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <path fill="currentColor" d="M7 7h14v3h-1.5V8.5h-4.75V20H17v1.5h-6V20h2.25V8.5H8.5V10H7V7Z" />
  </svg>
);

const positionSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <rect x="6" y="6" width="16" height="7" rx="1" fill="currentColor" opacity="0.32" />
    <rect x="6" y="15" width="16" height="6" rx="1" fill="currentColor" opacity="0.16" />
    <path fill="currentColor" d="M5 13.5h18v1.2H5zM6 6h16v1H6zm0 14h16v1H6z" />
  </svg>
);

const smcSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <rect x="7" y="11" width="15" height="6" rx="1" fill="currentColor" opacity="0.28" />
    <path fill="currentColor" d="M8 5v6H7V5h1Zm0 12v6H7v-6h1Zm13-8v2h-1V9h1Zm0 8v4h-1v-4h1ZM6 11h16v1H6zm0 5h16v1H6z" />
  </svg>
);

const rulerSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <path fill="currentColor" d="M6.2 18.8 18.8 6.2a1.5 1.5 0 0 1 2.1 0l1.9 1.9a1.5 1.5 0 0 1 0 2.1L10.2 22.8a1.5 1.5 0 0 1-2.1 0l-1.9-1.9a1.5 1.5 0 0 1 0-2.1Zm3.2-1.1 1.8 1.8.8-.8-1.8-1.8-.8.8Zm3.2-3.2 2.4 2.4.8-.8-2.4-2.4-.8.8Zm3.2-3.2 1.8 1.8.8-.8-1.8-1.8-.8.8Z" />
  </svg>
);

const eraserSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <path fill="currentColor" d="m16.2 6.6 5.2 5.2a1.8 1.8 0 0 1 0 2.5l-6.8 6.8H8.4l-3-3a1.8 1.8 0 0 1 0-2.5l8.3-9a1.8 1.8 0 0 1 2.5 0ZM9.2 19.6h4.6l3.3-3.3-4.9-4.9-5.1 5.5 2.1 2.7ZM16 20h6v1.3h-6V20Z" />
  </svg>
);

const stayModeSvg = (cls?: string): JSX.Element => (
  <svg class={`icon-overlay ${cls ?? ''}`} viewBox="0 0 28 28">
    <path fill="currentColor" d="M18.4 6.1a1.5 1.5 0 0 1 2.1 0l1.4 1.4a1.5 1.5 0 0 1 0 2.1l-9.2 9.2-3.7.9.9-3.7 8.5-9.9Zm.7 10.9a2.5 2.5 0 0 1 2.5 2.5V21h1v3h-7v-3h1v-1.5a2.5 2.5 0 0 1 2.5-2.5Zm0 1.2a1.3 1.3 0 0 0-1.3 1.3V21h2.6v-1.5a1.3 1.3 0 0 0-1.3-1.3Z" />
  </svg>
);

export const mapping: Record<string, (cls?: string) => JSX.Element> = {
  crosshair: crosshairSvg,
  horizontalStraightLine,
  horizontalRayLine,
  horizontalSegment,
  verticalStraightLine,
  verticalRayLine,
  verticalSegment,
  straightLine,
  rayLine,
  segment,
  arrow,
  priceLine,
  priceChannelLine,
  parallelStraightLine,
  fibonacciLine,
  fibonacciSegment,
  fibonacciCircle,
  fibonacciSpiral,
  fibonacciSpeedResistanceFan,
  fibonacciExtension,
  gannBox,
  circle,
  triangle,
  rect,
  parallelogram,
  threeWaves,
  fiveWaves,
  eightWaves,
  anyWaves,
  abcd,
  xabcd,
  brush: brushSvg,
  text: textSvg,
  position: positionSvg,
  smc: smcSvg,
  ruler: rulerSvg,
  eraser: eraserSvg,
  stayMode: stayModeSvg,
  weak_magnet: weakMagnet,
  strong_magnet: strongMagnet,
  lock,
  unlock,
  visible,
  invisible,
  remove,
};

export interface DrawingToolOption {
  /** Icon name in KLineChart Pro icon map */
  iconKey: string;
  /** Vela engine DrawingTypeKey */
  velaTool: DrawingTypeKey;
  /** Display label */
  text: string;
  /** Optional keyboard shortcut hint */
  shortcut?: string;
}

export interface DrawingToolGroup {
  key: string;
  title: string;
  items: DrawingToolOption[];
}

export const DRAWING_TOOL_GROUPS: DrawingToolGroup[] = [
  {
    key: 'lines',
    title: 'Trend Line Tools',
    items: [
      { iconKey: 'segment', velaTool: 'trendline', text: 'Trend Line', shortcut: 'Alt+T' },
      { iconKey: 'rayLine', velaTool: 'ray', text: 'Ray' },
      { iconKey: 'horizontalSegment', velaTool: 'infoline', text: 'Info Line' },
      { iconKey: 'straightLine', velaTool: 'extendedline', text: 'Extended Line' },
      { iconKey: 'verticalSegment', velaTool: 'trendangle', text: 'Trend Angle' },
      { iconKey: 'horizontalStraightLine', velaTool: 'hline', text: 'Horizontal Line', shortcut: 'Alt+H' },
      { iconKey: 'horizontalRayLine', velaTool: 'hray', text: 'Horizontal Ray', shortcut: 'Alt+J' },
      { iconKey: 'verticalStraightLine', velaTool: 'vline', text: 'Vertical Line', shortcut: 'Alt+V' },
      { iconKey: 'verticalRayLine', velaTool: 'crossline', text: 'Cross Line', shortcut: 'Alt+C' },
      { iconKey: 'arrow', velaTool: 'arrow', text: 'Arrow' },
    ],
  },
  {
    key: 'channels',
    title: 'Channels & Pitchforks',
    items: [
      { iconKey: 'priceChannelLine', velaTool: 'parallelchannel', text: 'Parallel Channel' },
      { iconKey: 'priceChannelLine', velaTool: 'flattopbottom', text: 'Flat Top / Bottom' },
      { iconKey: 'priceChannelLine', velaTool: 'disjointchannel', text: 'Disjoint Channel' },
      { iconKey: 'parallelStraightLine', velaTool: 'pitchfork', text: 'Pitchfork' },
      { iconKey: 'parallelStraightLine', velaTool: 'schiffpitchfork', text: 'Schiff Pitchfork' },
      { iconKey: 'parallelStraightLine', velaTool: 'modifiedschiffpitchfork', text: 'Modified Schiff Pitchfork' },
      { iconKey: 'parallelStraightLine', velaTool: 'insidepitchfork', text: 'Inside Pitchfork' },
    ],
  },
  {
    key: 'fib',
    title: 'Gann & Fibonacci Tools',
    items: [
      { iconKey: 'fibonacciLine', velaTool: 'fibretracement', text: 'Fib Retracement', shortcut: 'Alt+F' },
      { iconKey: 'fibonacciSegment', velaTool: 'fibextensiontrend', text: 'Trend-Based Fib Extension' },
      { iconKey: 'fibonacciExtension', velaTool: 'fibchannel', text: 'Fib Channel' },
      { iconKey: 'fibonacciLine', velaTool: 'fibtimezones', text: 'Fib Time Zones' },
      { iconKey: 'fibonacciSpeedResistanceFan', velaTool: 'fibspeedfan', text: 'Fib Speed Resistance Fan' },
      { iconKey: 'fibonacciCircle', velaTool: 'fibcircles', text: 'Fib Circles' },
      { iconKey: 'fibonacciSpiral', velaTool: 'fibspiral', text: 'Fib Spiral' },
      { iconKey: 'fibonacciCircle', velaTool: 'fibarcs', text: 'Fib Speed Resistance Arcs' },
      { iconKey: 'gannBox', velaTool: 'gannbox', text: 'Gann Box' },
      { iconKey: 'fibonacciSpeedResistanceFan', velaTool: 'gannfan', text: 'Gann Fan' },
      { iconKey: 'gannBox', velaTool: 'gannsquare', text: 'Gann Square' },
    ],
  },
  {
    key: 'shapes',
    title: 'Geometric Shapes & Brush',
    items: [
      { iconKey: 'brush', velaTool: 'freehand', text: 'Brush' },
      { iconKey: 'rect', velaTool: 'box', text: 'Rectangle' },
      { iconKey: 'parallelogram', velaTool: 'rotatedrect', text: 'Rotated Rectangle' },
      { iconKey: 'circle', velaTool: 'circle', text: 'Circle' },
      { iconKey: 'circle', velaTool: 'ellipse', text: 'Ellipse' },
      { iconKey: 'triangle', velaTool: 'triangle', text: 'Triangle' },
      { iconKey: 'anyWaves', velaTool: 'polyline', text: 'Polyline' },
      { iconKey: 'anyWaves', velaTool: 'path', text: 'Path' },
      { iconKey: 'fibonacciCircle', velaTool: 'curve', text: 'Curve' },
      { iconKey: 'fibonacciCircle', velaTool: 'arc', text: 'Arc' },
    ],
  },
  {
    key: 'annotations',
    title: 'Text & Annotations',
    items: [
      { iconKey: 'text', velaTool: 'text', text: 'Text' },
      { iconKey: 'text', velaTool: 'callout', text: 'Callout' },
      { iconKey: 'text', velaTool: 'note', text: 'Anchored Note' },
      { iconKey: 'priceLine', velaTool: 'pricelabel', text: 'Price Label' },
      { iconKey: 'priceLine', velaTool: 'pricenote', text: 'Price Note' },
      { iconKey: 'text', velaTool: 'comment', text: 'Comment Balloon' },
      { iconKey: 'text', velaTool: 'signpost', text: 'Signpost' },
      { iconKey: 'arrow', velaTool: 'flagmark', text: 'Flag Mark' },
    ],
  },
  {
    key: 'patterns',
    title: 'Patterns & Elliott Waves',
    items: [
      { iconKey: 'xabcd', velaTool: 'xabcd', text: 'XABCD Pattern' },
      { iconKey: 'abcd', velaTool: 'abcd', text: 'ABCD Pattern' },
      { iconKey: 'eightWaves', velaTool: 'headshoulders', text: 'Head and Shoulders' },
      { iconKey: 'fiveWaves', velaTool: 'elliottimpulse', text: 'Elliott Impulse Wave (12345)' },
      { iconKey: 'threeWaves', velaTool: 'elliottcorrection', text: 'Elliott Triangle / ABC Wave' },
      { iconKey: 'xabcd', velaTool: 'gartley', text: 'Gartley Harmonic' },
      { iconKey: 'xabcd', velaTool: 'bat', text: 'Bat Harmonic' },
      { iconKey: 'xabcd', velaTool: 'butterfly', text: 'Butterfly Harmonic' },
      { iconKey: 'xabcd', velaTool: 'cypher', text: 'Cypher Harmonic' },
    ],
  },
  {
    key: 'forecast',
    title: 'Forecasting, Position & SMC',
    items: [
      { iconKey: 'position', velaTool: 'position', text: 'Long / Short Position' },
      { iconKey: 'rect', velaTool: 'datepricerange', text: 'Date & Price Range' },
      { iconKey: 'smc', velaTool: 'fairvaluegap', text: 'Fair Value Gap (FVG)' },
      { iconKey: 'smc', velaTool: 'orderblock', text: 'Order Block (OB)' },
      { iconKey: 'smc', velaTool: 'liquidity', text: 'Liquidity Level' },
      { iconKey: 'circle', velaTool: 'magnifier', text: 'Lower-TF Magnifier' },
    ],
  },
];

interface IconProps {
  class?: string;
  name: string;
}

export const Icon: Component<IconProps> = (props) => {
  const fn = mapping[props.name] ?? segment;
  return fn(props.class);
};
