// Fehlerheft: questions the player got wrong, reviewed with spaced repetition.
// Every wrong answer in any game is stored as a multiple-choice card.
// Review boxes (Leitner system): a correct review moves the card up a box and
// schedules it later; after the last box it counts as mastered and is removed.

import { today, type GameId } from './progress';
import { shuffle, words, type Level, type Word } from './words';

export type MistakeCard = {
  id: string;
  game: GameId;
  level: Level;
  prompt: string;
  answers: string[];
  correct: number;
  note: string;
  /** Optional explanation for each wrong answer (keyed by answer text). */
  why?: Record<string, string>;
  box: number;
  due: string;
  misses: number;
};

type Store = { cards: MistakeCard[]; mastered: number };

const KEY = 'schachdeutsch-mistakes-v1';
export const MISTAKES_EVENT = 'schachdeutsch-mistakes';
/** Days until the next review after a correct answer in box 1, 2, 3, 4. */
export const INTERVALS = [1, 3, 7, 14];
const MAX_CARDS = 300;

function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  return today(new Date(y, m - 1, d + days));
}

export function loadMistakes(): Store {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null') as Store | null;
    if (saved && Array.isArray(saved.cards)) return { cards: saved.cards, mastered: saved.mastered ?? 0 };
  } catch {}
  return { cards: [], mastered: 0 };
}

function save(store: Store) {
  try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {}
  window.dispatchEvent(new Event(MISTAKES_EVENT));
}

export function dueCards(store = loadMistakes(), date = today()): MistakeCard[] {
  return store.cards.filter(card => card.due <= date);
}

type NewMistake = Pick<MistakeCard, 'game' | 'level' | 'prompt' | 'answers' | 'correct' | 'note' | 'why'>;

/** Store a wrong answer. A card that is already in the Fehlerheft goes back to box 1 and is due today. */
export function recordMistake(mistake: NewMistake) {
  const store = loadMistakes();
  const id = `${mistake.game}:${mistake.prompt}`;
  const existing = store.cards.find(card => card.id === id);
  if (existing) {
    existing.box = 1; existing.due = today(); existing.misses += 1;
    if (mistake.why) existing.why = mistake.why;
  } else {
    store.cards.push({ ...mistake, id, box: 1, due: today(), misses: 1 });
    if (store.cards.length > MAX_CARDS) store.cards.splice(0, store.cards.length - MAX_CARDS);
  }
  save(store);
}

/** Result of one review. Returns true when the card was mastered and removed. */
export function reviewCard(id: string, correct: boolean): boolean {
  const store = loadMistakes();
  const card = store.cards.find(item => item.id === id);
  if (!card) return false;
  if (!correct) {
    card.box = 1; card.due = today(); card.misses += 1;
    save(store);
    return false;
  }
  if (card.box > INTERVALS.length) {
    store.cards = store.cards.filter(item => item.id !== id);
    store.mastered += 1;
    save(store);
    return true;
  }
  card.due = addDays(today(), INTERVALS[card.box - 1]);
  card.box += 1;
  save(store);
  return false;
}

/** A translation card for a word, with three other words of the same level as wrong options. */
export function vocabularyMistake(game: GameId, level: Level, word: Word): NewMistake {
  const distractors = shuffle(words[level].filter(other => other.de !== word.de)).slice(0, 3);
  const others = distractors.map(other => other.en);
  return {
    game, level,
    prompt: `Was bedeutet „${word.de}“?`,
    answers: [word.en, ...others],
    correct: 0,
    note: word.note ? `${word.de} = ${word.en}. ${word.note}` : `${word.de} = ${word.en}.`,
    why: Object.fromEntries(distractors.map(other => [other.en, `„${other.en}“ heißt auf Deutsch „${other.de}“.`])),
  };
}

/** A sentence card: the correct word order against two scrambled versions. */
export function sentenceMistake(level: Level, sentence: { de: string; en: string }): NewMistake {
  const tokens = sentence.de.split(' ');
  const variants = new Set<string>([sentence.de]);
  for (let tries = 0; variants.size < 3 && tries < 20; tries++) variants.add(shuffle(tokens).join(' '));
  return {
    game: 'satz', level,
    prompt: `Welcher Satz bedeutet „${sentence.en}“?`,
    answers: [...variants],
    correct: 0,
    note: `Richtig: ${sentence.de}.`,
  };
}
