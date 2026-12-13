import { describe, expect, it } from 'vitest';
import { questions, reviewHint } from '../src/content/questions';
import { species } from '../src/content/species';
import { choiceOrder, quizRound, timelineRound } from '../src/core/quiz';
import { quizFeedbackSources } from '../src/modes/quiz';
import { GameStore } from '../src/core/store';

const options = { kind: 'quick', chapter: 1, unlockedChapters: [1], answered: [], mistakes: [], day: '2026-11-25' };
describe('quiz coverage without changing answer identity', () => {
  it('keeps all original choice IDs and a reproducible daily presentation', () => {
    for (const q of questions) {
      const order = choiceOrder(q, options.day);
      expect(order).toEqual(choiceOrder(q, options.day));
      expect([...order].sort()).toEqual([0,1,2,3]);
    }
    expect(new Set(questions.map(q => choiceOrder(q, options.day).indexOf(q.correct))).size).toBe(4);
  });
  it('gives distinct option-specific review prompts, independent of field and display order', () => {
    for (const specimen of species) {
      const hints = new Map<string,string>();
      for (const q of questions.filter(q => q.speciesId === specimen.id)) {
        for (const index of choiceOrder(q, options.day)) {
          const hint = reviewHint(q,index);
          if (index === q.correct) { expect(hint).toBeUndefined(); continue; }
          expect(hint).toMatch(/.{6,}[。？]$/);
          const option = q.options[index];
          if (hints.has(option)) expect(hint).toBe(hints.get(option));
          hints.set(option,hint!);
        }
      }
      expect(new Set(hints.values()).size).toBe(3);
    }
    const q = questions.find(q => q.speciesId === 'cyanobacteria')!;
    expect(reviewHint(q,q.options.findIndex(text => text.includes('叶绿体')))).toContain('细胞核');
  });
  it('keeps the strictly longest and shortest choice heuristics below one third of the bank', () => {
    for (const direction of [1,-1]) {
      const matches = questions.filter(q => q.options.every((option,i) =>
        i === q.correct || direction * (q.options[q.correct].length - option.length) > 0));
      expect(matches.length).toBeLessThan(questions.length/3);
    }
  });
  it('selects one question per species, prioritizes unattempted fields on later rounds and preserves rewards', () => {
    const store = new GameStore(species, questions, { persist: false });
    const first = quizRound(questions, options);
    expect(new Set(first.map(q => q.speciesId)).size).toBe(first.length);
    expect(first.length).toBe(6);
    first.forEach(q => { expect(questions.find(original => original.id === q.id)).toBe(q); expect(store.answer(q.id, q.correct).points).toBe(10); });
    const second = quizRound(questions, { ...options, answered: store.state.answered });
    expect(second.every(q => !first.includes(q))).toBe(true);
    expect(new Set(second.map(q => q.speciesId)).size).toBe(second.length);
    first.forEach(q => expect(store.answer(q.id, q.correct).points).toBe(0));
  });
  it('keeps daily selection deterministic by date regardless of progress and filters locked chapters', () => {
    const first = quizRound(questions, { ...options, kind: 'daily' });
    expect(first).toHaveLength(5); expect(first.every(q => q.chapter === 1)).toBe(true);
    expect(new Set(first.map(q => q.speciesId)).size).toBe(5);
    expect(quizRound([...questions].reverse(), { ...options, kind: 'daily', answered: first.map(q => q.id), seen: first.map(q => q.id) })).toEqual(first);
  });
  it('rotates multiple mistakes for a species without omitting them permanently', () => {
    const mistakes = questions.filter(q => q.chapter === 1).slice(0, 3).map(q => q.id);
    const first = quizRound(questions, { ...options, kind: 'mistakes', mistakes });
    expect(first).toHaveLength(1);
    const second = quizRound(questions, { ...options, kind: 'mistakes', mistakes, seen: first.map(q => q.id) });
    expect(second[0].id).not.toBe(first[0].id);
    expect(quizRound(questions, { ...options, kind: 'mistakes' })).toEqual([]);
  });
  it.each([['definition', '生命档案'], ['fact', '一个有趣的发现'], ['misconception', '换一个角度认识它']] as const)('uses the visible card field heading for %s without changing answer identities', (field, label) => {
    questions.filter(q => q.field === field).forEach(q => {
      const entryIndex = species.findIndex(s => s.id === q.speciesId), specimen = species[entryIndex];
      expect(q.id).toBe(`${specimen.id}-${field}`);
      expect(q.correct).toBe((entryIndex + ['definition', 'fact', 'misconception'].indexOf(field)) % 4);
      expect(q.options[q.correct]).toBe(specimen[field]);
      expect(q.explanation).toBe(`展品卡“${label}”写道：${specimen[field]}`);
      expect(quizFeedbackSources(q, specimen)).toContain(`知识卡：${specimen.name} · ${label}`);
    });
  });
  it('links every declared source scope, names the exact card field, and escapes rendered text', () => {
    const q = questions.find(q => q.speciesId === 'archaeopteryx' && q.field === 'fact')!;
    const s = species.find(s => s.id === q.speciesId)!;
    const html = quizFeedbackSources(q, s);
    expect(html).toContain('一个有趣的发现'); expect(html).toContain(s.name);
    s.sources.forEach(source => { expect(html).toContain(source.url.replaceAll('&', '&amp;')); if (source.scope) expect(html).toContain(source.scope); });
    expect(html).toContain('尚未逐字段记载核对范围');
    const hostile = { ...s, name: '<script>x</script>', sources: [{ ...s.sources[0], title: '<img src=x>', scope: '<b>scope</b>', url: 'https://example.org/?x="&y=1' }] };
    const escaped = quizFeedbackSources(q, hostile);
    expect(escaped).not.toContain('<script>'); expect(escaped).not.toContain('<img'); expect(escaped).toContain('&lt;b&gt;scope&lt;/b&gt;'); expect(escaped).toContain('&quot;&amp;y=1');
  });
});
describe('timeline chapter coverage', () => {
  it.each([1, 2, 3, 4, 5, 6, 7, 8])('includes current unlocked chapter %i with distinct approximate ages', chapter => {
    const unlocked = Array.from({ length: chapter }, (_, i) => i + 1);
    const round = timelineRound(species, unlocked, chapter);
    expect(round.some(s => s.chapter === chapter)).toBe(true);
    expect(round.every(s => unlocked.includes(s.chapter))).toBe(true);
    expect(round.length).toBeGreaterThanOrEqual(2); expect(round.length).toBeLessThanOrEqual(5);
    round.forEach((s, i) => round.slice(i + 1).forEach(other => expect(Math.abs(s.startMya - other.startMya)).toBeGreaterThan(.1)));
    if (chapter > 1) expect(new Set(round.map(s => s.chapter)).size).toBeGreaterThan(1);
  });
});
