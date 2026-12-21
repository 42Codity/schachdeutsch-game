// Shared player progress for all five games, stored in localStorage.
// XP and player level, daily streak, badges and a daily challenge.

export type GameId = 'chess' | 'blitz' | 'bild' | 'fall' | 'satz';

export const gameNames: Record<GameId, string> = {
  chess: 'SchachDeutsch',
  blitz: 'WortBlitz',
  bild: 'BildJagd',
  fall: 'WortFall',
  satz: 'SatzMeister',
};

type GameStats = { correct: number; answered: number };

export type Profile = {
  xp: number;
  activeDays: string[];
  bestStreak: number;
  chessWins: number;
  reviewsCorrect: number;
  games: Record<GameId, GameStats>;
  badges: string[];
  daily: { date: string; correct: number; answered: number; games: GameId[]; perGame: Partial<Record<GameId, number>>; done: boolean };
};

type ChallengeKind = 'correct' | 'gameCorrect' | 'games';
export type Challenge = { id: string; text: string; kind: ChallengeKind; target: number; game?: GameId };

export const DAILY_BONUS_XP = 50;

const challenges: Challenge[] = [
  { id:'correct-10', text:'Beantworte heute 10 Fragen richtig (in jedem Spiel).', kind:'correct', target:10 },
  { id:'games-2', text:'Spiele heute 2 verschiedene Spiele.', kind:'games', target:2 },
  { id:'satz-3', text:'Baue heute 3 Sätze in SatzMeister.', kind:'gameCorrect', target:3, game:'satz' },
  { id:'chess-5', text:'Löse heute 5 Sprach-Challenges im Schach.', kind:'gameCorrect', target:5, game:'chess' },
  { id:'blitz-8', text:'Schaffe heute 8 richtige Antworten in WortBlitz.', kind:'gameCorrect', target:8, game:'blitz' },
  { id:'bild-6', text:'Finde heute 6 Bilder in BildJagd.', kind:'gameCorrect', target:6, game:'bild' },
  { id:'fall-6', text:'Fange heute 6 Wörter in WortFall.', kind:'gameCorrect', target:6, game:'fall' },
  { id:'correct-20', text:'Beantworte heute 20 Fragen richtig.', kind:'correct', target:20 },
  { id:'games-3', text:'Spiele heute 3 verschiedene Spiele.', kind:'games', target:3 },
];

export type Badge = { id: string; icon: string; name: string; text: string; earned: (p: Profile) => boolean };

const totalCorrect = (p: Profile) => Object.values(p.games).reduce((sum, g) => sum + g.correct, 0);
const playedGames = (p: Profile) => (Object.keys(p.games) as GameId[]).filter(id => p.games[id].answered > 0).length;

export const badges: Badge[] = [
  { id:'first', icon:'🌱', name:'Erster Schritt', text:'Erste richtige Antwort', earned:p => totalCorrect(p) >= 1 },
  { id:'correct-50', icon:'📗', name:'Fleißig', text:'50 richtige Antworten', earned:p => totalCorrect(p) >= 50 },
  { id:'correct-250', icon:'📚', name:'Wortschatz-Profi', text:'250 richtige Antworten', earned:p => totalCorrect(p) >= 250 },
  { id:'correct-1000', icon:'🏛️', name:'Prüfungsreif', text:'1000 richtige Antworten', earned:p => totalCorrect(p) >= 1000 },
  { id:'streak-3', icon:'🔥', name:'Drei Tage', text:'3 Tage hintereinander gelernt', earned:p => p.bestStreak >= 3 },
  { id:'streak-7', icon:'📅', name:'Eine Woche', text:'7 Tage hintereinander gelernt', earned:p => p.bestStreak >= 7 },
  { id:'streak-30', icon:'🗓️', name:'Ein Monat', text:'30 Tage hintereinander gelernt', earned:p => p.bestStreak >= 30 },
  { id:'all-games', icon:'🎮', name:'Entdecker', text:'Alle 5 Spiele gespielt', earned:p => playedGames(p) >= 5 },
  { id:'chess-win', icon:'♚', name:'Schachmatt!', text:'Eine Schachpartie gewonnen', earned:p => p.chessWins >= 1 },
  { id:'satz-25', icon:'🧩', name:'Satzbauer', text:'25 Sätze richtig gebaut', earned:p => p.games.satz.correct >= 25 },
  { id:'review-25', icon:'🔁', name:'Fehlerjäger', text:'25 Fehler im Fehlerheft richtig wiederholt', earned:p => p.reviewsCorrect >= 25 },
  { id:'level-5', icon:'⭐', name:'Level 5', text:'Spielerlevel 5 erreicht', earned:p => levelInfo(p.xp).level >= 5 },
  { id:'level-10', icon:'🌟', name:'Level 10', text:'Spielerlevel 10 erreicht', earned:p => levelInfo(p.xp).level >= 10 },
];

const KEY = 'schachdeutsch-profile-v1';
export const PROGRESS_EVENT = 'schachdeutsch-progress';

export type ProgressNews = { badges: Badge[]; dailyDone: boolean; levelUp: number | null };

export function today(date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function emptyGames(): Record<GameId, GameStats> {
  return { chess:{correct:0,answered:0}, blitz:{correct:0,answered:0}, bild:{correct:0,answered:0}, fall:{correct:0,answered:0}, satz:{correct:0,answered:0} };
}

function emptyDaily(date: string): Profile['daily'] {
  return { date, correct:0, answered:0, games:[], perGame:{}, done:false };
}

/** Player level from XP: each level needs 100 XP more than the one before. */
export function levelInfo(xp: number) {
  let level = 1, floor = 0, need = 100;
  while (xp >= floor + need) { floor += need; level += 1; need += 100; }
  return { level, current: xp - floor, needed: need };
}

/** Consecutive active days ending today (or yesterday, if today has no activity yet). */
export function currentStreak(p: Profile, now = new Date()): number {
  const days = new Set(p.activeDays);
  const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!days.has(today(cursor))) cursor.setDate(cursor.getDate() - 1);
  let streak = 0;
  while (days.has(today(cursor))) { streak += 1; cursor.setDate(cursor.getDate() - 1); }
  return streak;
}

export function challengeFor(date: string): Challenge {
  let hash = 0;
  for (const char of date) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return challenges[hash % challenges.length];
}

export function challengeProgress(p: Profile): number {
  const challenge = challengeFor(p.daily.date);
  if (challenge.kind === 'correct') return p.daily.correct;
  if (challenge.kind === 'games') return p.daily.games.length;
  return p.daily.perGame[challenge.game!] ?? 0;
}

export function loadProfile(): Profile {
  const date = today();
  let profile: Profile | null = null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Partial<Profile>;
      profile = {
        xp: saved.xp ?? 0,
        activeDays: saved.activeDays ?? [],
        bestStreak: saved.bestStreak ?? 0,
        chessWins: saved.chessWins ?? 0,
        reviewsCorrect: saved.reviewsCorrect ?? 0,
        games: { ...emptyGames(), ...(saved.games ?? {}) },
        badges: saved.badges ?? [],
        daily: saved.daily ?? emptyDaily(date),
      };
    }
  } catch {}
  if (!profile) {
    // First visit with the shared profile: carry over XP and wins from the chess game.
    let legacy: { xp?: number; wins?: number } = {};
    try { legacy = JSON.parse(localStorage.getItem('schachdeutsch-game') || '{}'); } catch {}
    profile = { xp: legacy.xp ?? 0, activeDays: [], bestStreak: 0, chessWins: legacy.wins ?? 0, reviewsCorrect: 0, games: emptyGames(), badges: [], daily: emptyDaily(date) };
    try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch {}
  }
  if (profile.daily.date !== date) profile.daily = emptyDaily(date);
  return profile;
}

function save(profile: Profile, news: ProgressNews) {
  try { localStorage.setItem(KEY, JSON.stringify(profile)); } catch {}
  window.dispatchEvent(new CustomEvent<ProgressNews>(PROGRESS_EVENT, { detail: news }));
}

function finish(profile: Profile, levelBefore: number) {
  const news: ProgressNews = { badges: [], dailyDone: false, levelUp: null };
  if (!profile.daily.done && challengeProgress(profile) >= challengeFor(profile.daily.date).target) {
    profile.daily.done = true;
    profile.xp += DAILY_BONUS_XP;
    news.dailyDone = true;
  }
  for (const badge of badges) {
    if (!profile.badges.includes(badge.id) && badge.earned(profile)) {
      profile.badges.push(badge.id);
      news.badges.push(badge);
    }
  }
  const levelAfter = levelInfo(profile.xp).level;
  if (levelAfter > levelBefore) news.levelUp = levelAfter;
  save(profile, news);
}

/** Record one answer in any game, or a Fehlerheft review ('review'). Listeners get a progress event. */
export function recordAnswer(game: GameId | 'review', correct: boolean, xpGain: number) {
  const profile = loadProfile();
  const levelBefore = levelInfo(profile.xp).level;
  const date = today();
  if (!profile.activeDays.includes(date)) {
    profile.activeDays = [...profile.activeDays, date].slice(-400);
  }
  profile.bestStreak = Math.max(profile.bestStreak, currentStreak(profile));
  profile.daily.answered += 1;
  if (game === 'review') {
    if (correct) { profile.xp += xpGain; profile.reviewsCorrect += 1; profile.daily.correct += 1; }
    finish(profile, levelBefore);
    return;
  }
  profile.games[game].answered += 1;
  if (!profile.daily.games.includes(game)) profile.daily.games.push(game);
  if (correct) {
    profile.xp += xpGain;
    profile.games[game].correct += 1;
    profile.daily.correct += 1;
    profile.daily.perGame[game] = (profile.daily.perGame[game] ?? 0) + 1;
  }
  finish(profile, levelBefore);
}

export function recordChessWin() {
  const profile = loadProfile();
  const levelBefore = levelInfo(profile.xp).level;
  profile.chessWins += 1;
  finish(profile, levelBefore);
}
