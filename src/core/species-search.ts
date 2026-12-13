import type { Species } from './types';

const normalize = (value: string) => value.normalize('NFKC').toLowerCase().trim();
const dietAliases = new Map([['食肉', '肉食'], ['食草', '植食'], ['草食', '植食']]);

// Use the dates named on the card. A chapter may group several distinct periods.
// Index the parent as well as the specific epoch without inferring a continuous range.
function periodTerms(period: string) {
  const terms = [period];
  for (const [, name] of period.matchAll(/(泥盆|石炭|二叠|三叠|侏罗|白垩)世/gu)) terms.push(`${name}纪`);
  if (/太古宙|元古宙|埃迪卡拉纪/u.test(period)) terms.push('前寒武纪');
  if (/古新世|始新世|渐新世/u.test(period)) terms.push('古近纪');
  if (/中新世|上新世/u.test(period)) terms.push('新近纪');
  if (/更新世|全新世/u.test(period)) terms.push('第四纪');
  return normalize(terms.join(' '));
}

/** Exclude misconceptions and prose that can name unrelated organisms. */
export function buildSpeciesIndex(species: Species[]) {
  const index = species.map(entry => ({
    entry,
    text: normalize([entry.name, entry.latin, entry.taxonomy, entry.diet, entry.habitat,
      periodTerms(entry.period)].join(' ')),
  }));
  return (query: string) => {
    const terms = normalize(query).split(/\s+/u).map(term => dietAliases.get(term) ?? term);
    return index.filter(({text}) => terms.every(term => term.startsWith('寒武')
      ? text.replaceAll('前寒武', '').includes(term)
      : text.includes(term))).map(({entry}) => entry);
  };
}
