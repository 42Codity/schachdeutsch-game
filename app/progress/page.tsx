'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import FehlerheftLink from '../components/FehlerheftLink';
import {
  badges, challengeFor, challengeProgress, currentStreak, DAILY_BONUS_XP, gameNames, levelInfo, loadProfile,
  PROGRESS_EVENT, type GameId, type Profile,
} from '../data/progress';

const gameLinks: Record<GameId, string> = { chess:'/', blitz:'/blitz', bild:'/games/bild', fall:'/games/fall', satz:'/games/satz' };

export default function ProgressPage() {
  const [profile, setProfile] = useState<Profile | null>(null);

  useEffect(() => {
    const refresh = () => setProfile(loadProfile());
    refresh();
    window.addEventListener(PROGRESS_EVENT, refresh);
    return () => window.removeEventListener(PROGRESS_EVENT, refresh);
  }, []);

  if (!profile) return <main className="progress-page" />;

  const level = levelInfo(profile.xp);
  const streak = currentStreak(profile);
  const challenge = challengeFor(profile.daily.date);
  const done = Math.min(challengeProgress(profile), challenge.target);

  return <main className="progress-page">
    <nav className="arcade-nav"><Link className="brand" href="/" prefetch={false}><span className="brand-mark">♞</span><span>SCHACH<span className="brand-accent">DEUTSCH</span></span></Link><a className="progress-back" href="/games">▦ Alle Spiele</a></nav>
    <header><p>DEIN FORTSCHRITT</p><h1>Level {level.level}<br/><em>{profile.xp} XP</em></h1>
      <div className="level-track"><i style={{ width: `${level.current / level.needed * 100}%` }} /></div>
      <span>Noch {level.needed - level.current} XP bis Level {level.level + 1}</span>
    </header>

    <section className="progress-grid">
      <article className="progress-card streak">
        <small>LERNSERIE</small><b>🔥 {streak}</b>
        <p>{streak === 1 ? 'Tag' : 'Tage'} in Folge · Rekord: {profile.bestStreak}</p>
        <p>{profile.activeDays.includes(profile.daily.date) ? 'Heute schon gelernt ✓' : 'Spiel heute eine Runde, damit die Serie weiterläuft.'}</p>
      </article>
      <article className={`progress-card daily ${profile.daily.done ? 'done' : ''}`}>
        <small>TAGESAUFGABE · +{DAILY_BONUS_XP} XP</small>
        <h2>{challenge.text}</h2>
        <div className="level-track"><i style={{ width: `${done / challenge.target * 100}%` }} /></div>
        <p>{profile.daily.done ? 'Geschafft! Morgen gibt es eine neue Aufgabe.' : `${done} / ${challenge.target}`}</p>
        {challenge.game && !profile.daily.done && <a href={gameLinks[challenge.game]}>{gameNames[challenge.game]} spielen →</a>}
      </article>
      <article className="progress-card games">
        <small>RICHTIGE ANTWORTEN</small>
        {(Object.keys(gameNames) as GameId[]).map(id => <a key={id} href={gameLinks[id]}><span>{gameNames[id]}</span><b>{profile.games[id].correct}</b></a>)}
        <FehlerheftLink className="fehlerheft-link inline" />
      </article>
    </section>

    <section className="badge-section">
      <h2>Abzeichen <span>{profile.badges.length} / {badges.length}</span></h2>
      <div className="badge-grid">{badges.map(badge => {
        const earned = profile.badges.includes(badge.id);
        return <div key={badge.id} className={`badge ${earned ? 'earned' : ''}`}><i>{earned ? badge.icon : '🔒'}</i><b>{badge.name}</b><small>{badge.text}</small></div>;
      })}</div>
    </section>
  </main>;
}
