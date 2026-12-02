import { Component, For, Show, createSignal, onCleanup, onMount } from 'solid-js';
import type { DrawingTypeKey, SnapMode } from '@luxalgo/vela';
import { DRAWING_TOOL_GROUPS, type DrawingToolOption, Icon } from '../drawing-icons';
import type { DrawingToolbarState } from '../types';

export interface DrawingBarProps {
  state: DrawingToolbarState;
  onSelectTool: (tool: DrawingTypeKey | null) => void;
  onSnapModeChange: (mode: SnapMode) => void;
  onToggleStayMode: () => void;
  onDrawModeChange: (mode: 'measure' | 'eraser' | null) => void;
  onToggleLockAll: () => void;
  onToggleVisibility: () => void;
  onClearAll: () => void;
}

const DrawingBar: Component<DrawingBarProps> = (props) => {
  const [selectedByGroup, setSelectedByGroup] = createSignal<Record<string, DrawingToolOption>>(
    Object.fromEntries(DRAWING_TOOL_GROUPS.map((g) => [g.key, g.items[0]!])),
  );
  const [popoverKey, setPopoverKey] = createSignal<string>('');
  const [flyoutTop, setFlyoutTop] = createSignal<number>(80);

  onMount(() => {
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Element | null;
      if (!target?.closest?.('[data-drawing-popover]')) {
        setPopoverKey('');
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    onCleanup(() => document.removeEventListener('pointerdown', onPointerDown));
  });

  const openFlyout = (key: string, targetEl: HTMLElement) => {
    if (popoverKey() === key) {
      setPopoverKey('');
      return;
    }
    const rect = targetEl.getBoundingClientRect();
    const clampedTop = Math.max(40, Math.min(window.innerHeight - 280, rect.top));
    setFlyoutTop(clampedTop);
    setPopoverKey(key);
  };

  const cycleMagnet = () => {
    const cur = props.state.snapMode;
    const next: SnapMode = cur === 'off' ? 'weak' : cur === 'weak' ? 'strong' : 'off';
    props.onSnapModeChange(next);
  };

  return (
    <aside class="klinecharts-pro-drawing-bar">
      {/* 1. Crosshair / Pointer Reset */}
      <div class="item" title="Crosshair Cursor (Esc)">
        <button
          type="button"
          class={`tool-btn ${props.state.activeTool === null && props.state.drawMode === null ? 'selected' : ''}`}
          onClick={() => {
            props.onDrawModeChange(null);
            props.onSelectTool(null);
          }}
        >
          <Icon name="crosshair" />
        </button>
      </div>

      <span class="split-line" />

      {/* 2. Ported KLineChart Pro Tool Groups -> Vela 79 Drawing Tools */}
      <For each={DRAWING_TOOL_GROUPS}>
        {(group) => {
          let rowRef: HTMLDivElement | undefined;
          const currentChoice = () => selectedByGroup()[group.key] ?? group.items[0]!;
          const isGroupActive = () => group.items.some((it) => it.velaTool === props.state.activeTool);

          return (
            <div ref={rowRef} class="item" data-drawing-popover>
              <button
                type="button"
                class={`tool-btn ${isGroupActive() ? 'selected' : ''}`}
                title={currentChoice().text}
                onClick={() => {
                  const chosen = currentChoice();
                  props.onSelectTool(props.state.activeTool === chosen.velaTool ? null : chosen.velaTool);
                  setPopoverKey('');
                }}
              >
                <Icon name={currentChoice().iconKey} />
              </button>

              <button
                type="button"
                class="icon-arrow"
                title={`${group.title} Menu`}
                onClick={() => rowRef && openFlyout(group.key, rowRef)}
              >
                <svg class={popoverKey() === group.key ? 'rotate' : ''} viewBox="0 0 4 6">
                  <path d="M1.07 0.16a.62.62 0 0 0-.89 0 .52.52 0 0 0 0 .77L2.61 3 .26 5.07a.52.52 0 0 0 0 .77.62.62 0 0 0 .89 0l2.67-2.31a.56.56 0 0 0-.08-1.06L1.07.16Z" />
                </svg>
              </button>

              <Show when={popoverKey() === group.key}>
                <div class="drawing-flyout" style={{ position: 'fixed', top: `${flyoutTop()}px`, left: '56px', 'z-index': '9999' }}>
                  <div class="flyout-header">{group.title}</div>
                  <For each={group.items}>
                    {(opt) => (
                      <div
                        class={`flyout-row ${props.state.activeTool === opt.velaTool ? 'selected' : ''}`}
                        onClick={() => {
                          setSelectedByGroup((prev) => ({ ...prev, [group.key]: opt }));
                          props.onSelectTool(opt.velaTool);
                          setPopoverKey('');
                        }}
                      >
                        <div class="flyout-row-left">
                          <Icon name={opt.iconKey} />
                          <span>{opt.text}</span>
                        </div>
                        <Show when={opt.shortcut}>
                          <span class="flyout-shortcut">{opt.shortcut}</span>
                        </Show>
                      </div>
                    )}
                  </For>
                </div>
              </Show>
            </div>
          );
        }}
      </For>

      <span class="split-line" />

      {/* 3. Measure Ruler & Eraser */}
      <div class="item" title="Measure Price & Time Range (Shift+Click)">
        <button
          type="button"
          class={`tool-btn ${props.state.drawMode === 'measure' ? 'selected' : ''}`}
          onClick={() => props.onDrawModeChange('measure')}
        >
          <Icon name="ruler" />
        </button>
      </div>

      <div class="item" title="Eraser Mode">
        <button
          type="button"
          class={`tool-btn ${props.state.drawMode === 'eraser' ? 'selected' : ''}`}
          onClick={() => props.onDrawModeChange('eraser')}
        >
          <Icon name="eraser" />
        </button>
      </div>

      <span class="split-line" />

      {/* 4. Magnet Mode (Off / Weak / Strong) + Flyout */}
      {(() => {
        let magRef: HTMLDivElement | undefined;
        return (
          <div ref={magRef} class="item" data-drawing-popover title={`Magnet Mode: ${props.state.snapMode}`}>
            <button
              type="button"
              class={`tool-btn ${props.state.snapMode !== 'off' ? 'selected' : ''}`}
              onClick={cycleMagnet}
            >
              <Icon name={props.state.snapMode === 'strong' ? 'strong_magnet' : 'weak_magnet'} />
            </button>
            <button
              type="button"
              class="icon-arrow"
              title="Magnet Options"
              onClick={() => magRef && openFlyout('magnet', magRef)}
            >
              <svg class={popoverKey() === 'magnet' ? 'rotate' : ''} viewBox="0 0 4 6">
                <path d="M1.07 0.16a.62.62 0 0 0-.89 0 .52.52 0 0 0 0 .77L2.61 3 .26 5.07a.52.52 0 0 0 0 .77.62.62 0 0 0 .89 0l2.67-2.31a.56.56 0 0 0-.08-1.06L1.07.16Z" />
              </svg>
            </button>
            <Show when={popoverKey() === 'magnet'}>
              <div class="drawing-flyout" style={{ position: 'fixed', top: `${flyoutTop()}px`, left: '56px', 'z-index': '9999' }}>
                <div class="flyout-header">OHLC Magnet Snap</div>
                <div
                  class={`flyout-row ${props.state.snapMode === 'off' ? 'selected' : ''}`}
                  onClick={() => { props.onSnapModeChange('off'); setPopoverKey(''); }}
                >
                  <span>Magnet Off</span>
                </div>
                <div
                  class={`flyout-row ${props.state.snapMode === 'weak' ? 'selected' : ''}`}
                  onClick={() => { props.onSnapModeChange('weak'); setPopoverKey(''); }}
                >
                  <div class="flyout-row-left">
                    <Icon name="weak_magnet" />
                    <span>Weak Magnet</span>
                  </div>
                </div>
                <div
                  class={`flyout-row ${props.state.snapMode === 'strong' ? 'selected' : ''}`}
                  onClick={() => { props.onSnapModeChange('strong'); setPopoverKey(''); }}
                >
                  <div class="flyout-row-left">
                    <Icon name="strong_magnet" />
                    <span>Strong Magnet</span>
                  </div>
                </div>
              </div>
            </Show>
          </div>
        );
      })()}

      {/* 5. Stay in Drawing Mode */}
      <div class="item" title="Stay in Drawing Mode">
        <button
          type="button"
          class={`tool-btn ${props.state.stayMode ? 'selected' : ''}`}
          onClick={props.onToggleStayMode}
        >
          <Icon name="stayMode" />
        </button>
      </div>

      {/* 6. Lock All Drawings */}
      <div class="item" title={props.state.locked ? 'Unlock All Drawings' : 'Lock All Drawings'}>
        <button
          type="button"
          class={`tool-btn ${props.state.locked ? 'selected' : ''}`}
          onClick={props.onToggleLockAll}
        >
          <Icon name={props.state.locked ? 'lock' : 'unlock'} />
        </button>
      </div>

      {/* 7. Hide / Show Drawings */}
      <div class="item" title={props.state.visible ? 'Hide All Drawings' : 'Show All Drawings'}>
        <button
          type="button"
          class={`tool-btn ${!props.state.visible ? 'selected' : ''}`}
          onClick={props.onToggleVisibility}
        >
          <Icon name={props.state.visible ? 'visible' : 'invisible'} />
        </button>
      </div>

      <span class="split-line" />

      {/* 8. Remove All Drawings */}
      <div class="item" title="Remove All Drawings">
        <button type="button" class="tool-btn" onClick={props.onClearAll}>
          <Icon name="remove" />
        </button>
      </div>
    </aside>
  );
};

export default DrawingBar;
