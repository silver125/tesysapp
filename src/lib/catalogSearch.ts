import { normalized } from './segments';
const ignoredWords = new Set(['quero', 'procuro', 'preciso', 'buscar', 'encontrar', 'de', 'da', 'do', 'das', 'dos', 'em', 'um', 'uma', 'para', 'por', 'e', 'a', 'o', 'os', 'as']);
/** Simple word matching, including accents and casual query phrasing; no invented relevance scores. */
export function matchesCatalogQuery(query: string, ...fields: Array<string | null | undefined>): boolean {
  const tokens = normalized(query).split(/[^a-z0-9]+/).filter(token => token && !ignoredWords.has(token));
  const text = normalized(fields.filter(Boolean).join(' '));
  return tokens.every(token => text.includes(token));
}
