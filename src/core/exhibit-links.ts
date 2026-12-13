import { inquiries } from '../content/inquiries';
import type { Species } from './types';

export type Exhibit = { kind: 'species' | 'inquiry'; id: string };

export function parseExhibit(hash: string, published: Species[]): Exhibit | undefined {
  const match = /^#(species|inquiry)\/([a-z0-9-]+)$/.exec(hash);
  if (!match) return;
  const [, kind, id] = match;
  if (kind === 'species' && published.some(s => s.id === id)) return {kind, id};
  if (kind === 'inquiry' && inquiries.some(a => a.id === id && published.some(s => s.id === a.speciesId))) return {kind, id};
}

export function exhibitURL(exhibit: Exhibit, base: string) {
  const url = new URL(base);
  url.search = '';
  url.hash = `${exhibit.kind}/${exhibit.id}`;
  return url.href;
}
