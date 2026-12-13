import { chapters } from '../content/chapters';
import { inquiries } from '../content/inquiries';
import { buildSpeciesIndex } from '../core/species-search';
import type { GameStore } from '../core/store';
import type { Species } from '../core/types';
import { $, escape, icon } from '../core/ui';
import { specimenArt } from '../scene/creatures';

const tabs = { all: '全部物种', collected: '我的收藏', discovered: '已发现', inquiry: '可探究' };
type Filter = keyof typeof tabs;
const examples = ['恐龙 植食', '海洋', '三叠纪', '始祖鸟'];

export function createCodex(species: Species[], store: GameStore, onOpen: (s: Species) => void) {
  const search = buildSpeciesIndex(species);
  const topics = new Set(inquiries.map(a => a.speciesId));
  let filter: Filter = 'all', query = '', chapter = 0;

  function scope(next: Filter, chapterId = 0) {
    filter = next;
    chapter = chapterId;
    query = '';
  }

  function mount(main: HTMLElement) {
    main.innerHTML = `
      <div class="section-heading"><div>
        <h1>物种图鉴</h1><p>所有档案都可提前阅读。开启所属纪元后，观察与收藏会记入你的旅程。</p></div>
        <div class="codex-count"><strong><b id="codex-collected-count">${store.state.collected.length}</b><span> / ${species.length}</span></strong><small>已收藏的生命</small></div>
      </div>
      <div class="codex-toolbar">
        <div class="filter-tabs" role="group" aria-label="档案范围">${Object.entries(tabs).map(([id, label]) => `<button data-filter="${id}">${label}</button>`).join('')}</div>
        <div class="codex-search-tools">
          <label class="search-field">${icon('Search',17)}<input type="search" id="codex-search" placeholder="搜索生命档案" aria-label="搜索中文名、拉丁名、类群、食性、生境或年代" aria-describedby="codex-hint" maxlength="96" value="${escape(query)}"></label>
          <select id="codex-chapter" aria-label="按纪元筛选"><option value="0">全部纪元</option>${chapters.map(c => `<option value="${c.id}" ${chapter === c.id ? 'selected' : ''}>${escape(c.name)}</option>`).join('')}</select>
        </div>
      </div>
      <div class="search-suggestions"><span id="codex-hint">用空格组合条件，试试</span>${examples.map(term => `<button class="text-btn" data-example="${term}">${term}</button>`).join('')}</div>
      <div class="codex-result-row"><p id="codex-results" class="codex-results" role="status" aria-live="polite"></p>
        <button class="text-btn" id="reset-codex-filters" hidden>清除筛选 ${icon('X',14)}</button></div>
      <div class="codex-grid" id="codex-grid"></div>
      <p class="scene-note">结构示意用于学习。开放许可模型与馆藏化石会在展台内分别署名。</p>`;
    const input = main.querySelector<HTMLInputElement>('#codex-search')!;
    main.querySelectorAll<HTMLButtonElement>('[data-filter]').forEach(button => button.addEventListener('click', () => {
      filter = button.dataset.filter as Filter;
      refresh();
    }));
    input.addEventListener('input', event => {
      if (!(event as InputEvent).isComposing) { query = input.value; refresh(); }
    });
    input.addEventListener('compositionend', () => { query = input.value; refresh(); });
    main.querySelectorAll<HTMLButtonElement>('[data-example]').forEach(button => button.addEventListener('click', () => {
      query = input.value = button.dataset.example!;
      refresh();
      input.focus({preventScroll:true});
    }));
    $('#codex-chapter').addEventListener('change', e => { chapter = Number((e.target as HTMLSelectElement).value); refresh(); });
    $('#reset-codex-filters').addEventListener('click', reset);
    $('#codex-grid').addEventListener('click', event => {
      const button = (event.target as Element).closest('button');
      if (button?.id === 'clear-filters') return reset();
      const entry = species.find(s => s.id === button?.dataset.codexId);
      if (entry) onOpen(entry);
    });
    refresh();
  }

  function reset() {
    scope('all');
    const input = document.querySelector<HTMLInputElement>('#codex-search')!;
    input.value = '';
    document.querySelector<HTMLSelectElement>('#codex-chapter')!.value = '0';
    refresh();
    input.focus({preventScroll:true});
  }

  function card(s: Species) {
    const collected = store.state.collected.includes(s.id);
    const unlocked = store.state.unlockedChapters.includes(s.chapter);
    return `<button class="codex-card ${collected ? 'is-collected' : ''}" data-codex-id="${s.id}" data-collected-id="${s.id}">
      <div class="codex-art"><span class="codex-era">${escape(s.period)}</span>${specimenArt(s)}<span class="codex-state">${icon(collected ? 'BookmarkCheck' : 'BookOpen',17)}</span></div>
      <div class="codex-card-copy"><div><h3>${escape(s.name)}</h3><span class="rarity ${s.rarity}">${s.rarity === 'star' ? '明星' : s.rarity === 'rare' ? '珍稀' : '常见'}</span></div>
        <i>${escape(s.latin)}</i><p>${escape(s.definition)}</p>
        <div class="codex-card-bottom"><span>${escape(s.sizeLabel)}</span><span>${collected ? '已收藏' : unlocked ? '翻开档案' : '提前阅读'} ${icon('ArrowUpRight',13)}</span></div>
      </div></button>`;
  }

  function refresh() {
    const filtered = search(query).filter(s => {
      if (chapter && s.chapter !== chapter) return false;
      if (filter === 'inquiry') return topics.has(s.id);
      if (filter === 'collected') return store.state.collected.includes(s.id);
      if (filter === 'discovered') return store.state.observed.includes(s.id);
      return true;
    });
    document.querySelectorAll<HTMLButtonElement>('.filter-tabs [data-filter]').forEach(button => {
      const active = filter === button.dataset.filter;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    $('#codex-results').textContent = `找到 ${filtered.length} 个生命档案`;
    $('#reset-codex-filters').hidden = filter === 'all' && !chapter && !query;
    const noProgress = !chapter && !query && (filter === 'collected' || filter === 'discovered');
    $('#codex-grid').innerHTML = filtered.length ? filtered.map(card).join('') : `
      <div class="empty-state">${icon('Search',42)}<h2>${noProgress ? '这里还没有档案' : '没有匹配的档案'}</h2>
      <p>${noProgress ? '打开已开启纪元的档案即可观察，第一件藏品可免费收藏。' : '试试减少关键词，或清除纪元与档案范围限制。'}</p>
      <button class="btn" id="clear-filters">查看全部物种</button></div>`;
  }
  return {mount, refresh, scope};
}
