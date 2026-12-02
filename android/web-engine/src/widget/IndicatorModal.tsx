import { Component, For, Show, createMemo, createResource, createSignal } from 'solid-js';
import type { NativeIndicatorInfo } from '@luxalgo/vela';
import { Input, Modal } from '../component';
import { PINE_TEMPLATES } from '../engine/pineTemplates';
import type { ActiveIndicatorItem, PineScriptTemplate } from '../types';

export interface IndicatorModalProps {
  activeIndicators: ActiveIndicatorItem[];
  fetchNativeStudies: () => Promise<NativeIndicatorInfo[]>;
  onAddNative: (type: string) => void;
  onAddPineTemplate: (tpl: PineScriptTemplate) => void;
  onRemoveIndicator: (id: string) => void;
  onClose: () => void;
}

const IndicatorModal: Component<IndicatorModalProps> = (props) => {
  const [search, setSearch] = createSignal('');
  const [tab, setTab] = createSignal<'native' | 'pine' | 'active'>('native');

  const [nativeStudies] = createResource(props.fetchNativeStudies);

  const filteredNative = createMemo(() => {
    const list = nativeStudies() ?? [];
    const q = search().trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (item) => item.title.toLowerCase().includes(q) || item.type.toLowerCase().includes(q),
    );
  });

  const filteredPine = createMemo(() => {
    const q = search().trim().toLowerCase();
    if (!q) return PINE_TEMPLATES;
    return PINE_TEMPLATES.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q),
    );
  });

  return (
    <Modal title="Indicators, Metrics & Strategies" width={620} onClose={props.onClose}>
      <Input
        autofocus
        value={search()}
        placeholder="Search 70+ Vela built-in studies or Pine Script® v5/v6 indicators & strategies..."
        onChange={(v) => setSearch(String(v))}
      />

      <div class="tv-modal-filter-tabs">
        <button
          class={`filter-pill ${tab() === 'native' ? 'active' : ''}`}
          onClick={() => setTab('native')}
        >
          Technicals ({nativeStudies()?.length ?? '70+'})
        </button>
        <button
          class={`filter-pill ${tab() === 'pine' ? 'active' : ''}`}
          onClick={() => setTab('pine')}
        >
          PineTS Scripts & Strategies ({PINE_TEMPLATES.length})
        </button>
        <button
          class={`filter-pill ${tab() === 'active' ? 'active' : ''}`}
          onClick={() => setTab('active')}
        >
          Active on Chart ({props.activeIndicators.length})
        </button>
      </div>

      <div class="tv-modal-scroll-list">
        <Show when={tab() === 'native'}>
          <For each={filteredNative()}>
            {(study) => (
              <div
                class="tv-ind-row"
                onClick={() => {
                  props.onAddNative(study.type);
                }}
              >
                <div class="row-main">
                  <div>
                    <div class="sym-ticker">{study.title}</div>
                    <div class="sym-desc">Vela Native Study · id: {study.type}</div>
                  </div>
                </div>
                <div class="row-right">
                  <Show when={study.present}>
                    <span style={{ color: 'var(--tv-up)', 'font-weight': '700' }}>ACTIVE</span>
                  </Show>
                  <span class="venue-tag">+ Add</span>
                </div>
              </div>
            )}
          </For>
        </Show>

        <Show when={tab() === 'pine'}>
          <For each={filteredPine()}>
            {(tpl) => (
              <div
                class="tv-ind-row"
                onClick={() => {
                  props.onAddPineTemplate(tpl);
                }}
              >
                <div class="row-main">
                  <div>
                    <div class="sym-ticker">{tpl.name}</div>
                    <div class="sym-desc">{tpl.description}</div>
                  </div>
                </div>
                <div class="row-right">
                  <span class="venue-tag">{tpl.category.toUpperCase()}</span>
                  <span class="venue-tag" style={{ color: 'var(--tv-active-fg)' }}>Run PineTS</span>
                </div>
              </div>
            )}
          </For>
        </Show>

        <Show when={tab() === 'active'}>
          <For each={props.activeIndicators}>
            {(ind) => (
              <div class="tv-ind-row">
                <div class="row-main">
                  <div>
                    <div class="sym-ticker">{ind.title}</div>
                    <div class="sym-desc">{ind.kind === 'pine' ? 'PineTS Runtime' : `Native (${ind.nativeType})`}</div>
                  </div>
                </div>
                <div class="row-right">
                  <button
                    class="venue-tag"
                    style={{ cursor: 'pointer', color: 'var(--tv-down)' }}
                    onClick={() => props.onRemoveIndicator(ind.id)}
                  >
                    Remove ✕
                  </button>
                </div>
              </div>
            )}
          </For>
        </Show>
      </div>
    </Modal>
  );
};

export default IndicatorModal;
