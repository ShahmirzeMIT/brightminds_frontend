import type { EnquiryProgram } from '@brightminds/shared';
import { SITE } from './site.config';

/**
 * Every programme on the public site. Texts live in locales/site/catalog/<lang>.json under the same key;
 * this list only holds what is not text: URL, audience, colours and the decorative symbol.
 * The key is also the value the contact form sends (ENQUIRY_PROGRAMS).
 */
export interface Program {
  key: Exclude<EnquiryProgram, 'unsure'>;
  slug: string;
  audience: 'kids' | 'teachers';
  /** gradient start/end */
  from: string; to: string;
  symbol: string;
}

export const PROGRAMS: Program[] = [
  { key: 'mental', slug: 'mental-arithmetic', audience: 'kids', from: '#4f46e5', to: '#7c3aed', symbol: '∑' },
  { key: 'memory', slug: 'memory', audience: 'kids', from: '#db2777', to: '#f97316', symbol: '◎' },
  { key: 'logic', slug: 'logic', audience: 'kids', from: '#0891b2', to: '#2563eb', symbol: '∴' },
  { key: 'reading', slug: 'speed-reading', audience: 'kids', from: '#059669', to: '#0d9488', symbol: 'Aa' },
  { key: 'handwriting', slug: 'handwriting', audience: 'kids', from: '#c026d3', to: '#e11d48', symbol: '✎' },
  { key: 'teacherLogic', slug: 'logic-teacher-training', audience: 'teachers', from: '#312e81', to: '#4f46e5', symbol: '∴' },
  { key: 'teacherReading', slug: 'speed-reading-teacher-training', audience: 'teachers', from: '#134e4a', to: '#0f766e', symbol: 'Aa' },
];

export const programBySlug = (slug?: string) => PROGRAMS.find((p) => p.slug === slug);

/** Age ranges of the first two programmes still come from site.config (client to confirm them). */
export const configAges = (key: Program['key']) => (key === 'mental' || key === 'memory' ? SITE.ages[key] : undefined);

/** Content blocks of a programme page, in the order they appear in the catalog JSON. */
type Pair = { k: string; v: string };
type Card = { t: string; d: string };
export type ProgramBlock =
  | { type: 'cards'; title: string; lead?: string; items: Card[] }
  | { type: 'table' | 'facts'; title: string; lead?: string; items: Pair[] }
  | { type: 'list' | 'steps'; title: string; lead?: string; items: string[] }
  | { type: 'curriculum'; title: string; months: { t: string; weeks: { t: string; items: string[] }[] }[] }
  | { type: 'note'; title?: string; text: string; formula?: string };

export interface ProgramContent {
  name: string; tag: string; headline?: string; summary: string;
  highlights: string[]; intro: string[]; blocks: ProgramBlock[];
}
