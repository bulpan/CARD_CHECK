import type { Card } from "@prisma/client";

type CardTextMatch = {
  card: Card;
  matchedKeyword: string | null;
};

function splitKeywords(input: string | null): string[] {
  if (!input) return [];
  return input
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function findMatchedKeyword(card: Card, haystack: string): string | null {
  return [card.name, ...splitKeywords(card.matchKeywords)]
    .filter(Boolean)
    .filter((keyword) => haystack.includes(keyword))
    .sort((a, b) => b.length - a.length)[0] ?? null;
}

export function matchCardForTextDetail(params: {
  cards: Card[];
  rawText: string;
  sourceCardLabel?: string;
}): CardTextMatch | null {
  const activeCards = params.cards.filter((c) => c.isActive);
  if (activeCards.length === 0) return null;

  const haystack = `${params.sourceCardLabel ?? ""}\n${params.rawText}`;
  if (activeCards.length === 1) {
    const card = activeCards[0];
    return { card, matchedKeyword: findMatchedKeyword(card, haystack) };
  }

  const matches: CardTextMatch[] = [];
  for (const card of activeCards) {
    const matchedKeyword = findMatchedKeyword(card, haystack);
    if (matchedKeyword) matches.push({ card, matchedKeyword });
  }

  if (matches.length === 1) return matches[0];

  const keywordConfiguredCards = activeCards.filter((card) => splitKeywords(card.matchKeywords).length > 0);
  const looksLikeCardAlert = Boolean(params.sourceCardLabel) || /카드|승인|취소|누적/.test(params.rawText);
  if (looksLikeCardAlert && keywordConfiguredCards.length === 1) {
    return { card: keywordConfiguredCards[0], matchedKeyword: null };
  }

  return null;
}

export function matchCardForText(params: {
  cards: Card[];
  rawText: string;
  sourceCardLabel?: string;
}): Card | null {
  return matchCardForTextDetail(params)?.card ?? null;
}
