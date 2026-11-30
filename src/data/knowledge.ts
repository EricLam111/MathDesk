import type { KnowledgeCard } from '../types';
import { analysis1Cards } from './cards/analysis1.ts';
import { analysis2Cards } from './cards/analysis2.ts';
import { analysis3Cards } from './cards/analysis3.ts';

export const knowledgeCards: KnowledgeCard[] = [...analysis1Cards, ...analysis2Cards, ...analysis3Cards];

export const cardsByChapter = new Map<string, KnowledgeCard[]>();
for (const card of knowledgeCards) {
  const current = cardsByChapter.get(card.chapterId) ?? [];
  current.push(card);
  cardsByChapter.set(card.chapterId, current);
}
