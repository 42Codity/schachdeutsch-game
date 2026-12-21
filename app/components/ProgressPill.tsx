'use client';

import { useEffect, useState } from 'react';
import { currentStreak, levelInfo, loadProfile, PROGRESS_EVENT, type ProgressNews } from '../data/progress';

type Summary = { level: number; streak: number; xp: number };

/** Small link to the progress page that shows level, daily streak and XP, plus toasts for new badges. */
export default function ProgressPill() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);

  useEffect(() => {
    const refresh = () => {
      const profile = loadProfile();
      setSummary({ level: levelInfo(profile.xp).level, streak: currentStreak(profile), xp: profile.xp });
    };
    const onProgress = (event: Event) => {
      refresh();
      const news = (event as CustomEvent<ProgressNews>).detail;
      if (!news) return;
      const texts = [
        ...news.badges.map(badge => `${badge.icon} Neues Abzeichen: ${badge.name}`),
        ...(news.dailyDone ? ['🎯 Tagesaufgabe geschafft! +50 XP'] : []),
        ...(news.levelUp ? [`⭐ Level ${news.levelUp} erreicht!`] : []),
      ];
      if (!texts.length) return;
      const added = texts.map(text => ({ id: Math.random(), text }));
      setToasts(current => [...current, ...added]);
      window.setTimeout(() => setToasts(current => current.filter(toast => !added.includes(toast))), 3800);
    };
    refresh();
    window.addEventListener(PROGRESS_EVENT, onProgress);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener(PROGRESS_EVENT, onProgress); window.removeEventListener('storage', refresh); };
  }, []);

  return <>
    <a className="progress-pill" href="/progress" title="Dein Fortschritt">
      {summary ? <><b>Lv {summary.level}</b><span>🔥 {summary.streak}</span><span>{summary.xp} XP</span></> : <b>Fortschritt</b>}
    </a>
    {toasts.length > 0 && <div className="progress-toasts" role="status">{toasts.map(toast => <p key={toast.id}>{toast.text}</p>)}</div>}
  </>;
}
