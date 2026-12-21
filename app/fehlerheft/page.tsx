'use client';

import { useEffect, useMemo, useState } from 'react';
import ProgressPill from '../components/ProgressPill';
import { dueCards, INTERVALS, loadMistakes, MISTAKES_EVENT, reviewCard, type MistakeCard } from '../data/mistakes';
import { gameNames, recordAnswer } from '../data/progress';
import { shuffle } from '../data/words';

const REVIEW_XP = 8;
type Store = ReturnType<typeof loadMistakes>;

export default function Fehlerheft() {
  const [store, setStore] = useState<Store | null>(null);
  const [queue, setQueue] = useState<MistakeCard[] | null>(null);
  const [answered, setAnswered] = useState<number | null>(null);
  const [session, setSession] = useState({ right: 0, wrong: 0, mastered: 0 });

  useEffect(() => {
    const refresh = () => setStore(loadMistakes());
    refresh();
    window.addEventListener(MISTAKES_EVENT, refresh);
    return () => window.removeEventListener(MISTAKES_EVENT, refresh);
  }, []);

  const card = queue?.[0] ?? null;
  const order = useMemo(() => card ? shuffle(card.answers.map((_, index) => index)) : [], [card]);

  if (!store) return <main className="fehlerheft-page" />;

  const due = dueCards(store);
  const nextDue = store.cards.map(item => item.due).sort()[0];
  const boxes = Array.from({ length: INTERVALS.length + 1 }, (_, box) => store.cards.filter(item => item.box === box + 1).length);

  function start() {
    setQueue(shuffle(dueCards(loadMistakes())));
    setSession({ right: 0, wrong: 0, mastered: 0 });
    setAnswered(null);
  }

  function choose(index: number) {
    if (!card || answered !== null) return;
    setAnswered(index);
    const correct = index === card.correct;
    const mastered = reviewCard(card.id, correct);
    recordAnswer('review', correct, REVIEW_XP);
    setSession(value => ({ right: value.right + (correct ? 1 : 0), wrong: value.wrong + (correct ? 0 : 1), mastered: value.mastered + (mastered ? 1 : 0) }));
  }

  function next() {
    if (!queue || !card) return;
    const wrong = answered !== card.correct;
    // A wrong card comes back at the end of today's session.
    setQueue(wrong ? [...queue.slice(1), { ...card }] : queue.slice(1));
    setAnswered(null);
  }

  function stop() { setQueue(null); setStore(loadMistakes()); }

  return <main className="fehlerheft-page">
    <nav className="arcade-nav"><a className="progress-back" href="/games">← Alle Spiele</a><b>📕 FEHLERHEFT</b><ProgressPill /></nav>

    {!queue && <section className="fehlerheft-intro">
      <p>LERNEN AUS FEHLERN</p>
      <h1>{due.length ? <>{due.length} {due.length === 1 ? 'Frage ist' : 'Fragen sind'}<br/><em>heute fällig.</em></> : <>Alles<br/><em>wiederholt!</em></>}</h1>
      <span>Jeder Fehler aus den fünf Spielen landet hier. Weißt du die Antwort wieder, kommt die Frage nach {INTERVALS.join(', ')} Tagen erneut – danach gilt sie als gelernt.</span>
      {due.length > 0 && <button className="fehlerheft-start" onClick={start}>WIEDERHOLEN STARTEN →</button>}
      {!due.length && store.cards.length > 0 && <strong>Nächste Wiederholung: {nextDue}</strong>}
      {!store.cards.length && <strong>Noch keine Fehler gesammelt. <a href="/games">Spiel eine Runde →</a></strong>}
      <div className="fehlerheft-boxes">{boxes.map((count, box) => <div key={box}><b>{count}</b><small>{box === 0 ? 'NEU' : `STUFE ${box + 1}`}</small></div>)}<div className="mastered"><b>{store.mastered}</b><small>GELERNT</small></div></div>
    </section>}

    {queue && card && <section className="fehlerheft-review">
      <header><span>{queue.length} übrig</span><small>{gameNames[card.game]} · {card.level} · Stufe {card.box}</small><span>✓ {session.right} · ✗ {session.wrong}</span></header>
      <h2>{card.prompt}</h2>
      <div className="fehlerheft-answers">{order.map((index, position) => <button key={card.answers[index]} disabled={answered !== null} onClick={() => choose(index)} className={answered === null ? '' : index === card.correct ? 'right' : index === answered ? 'wrong' : ''}><i>{String.fromCharCode(65 + position)}</i>{card.answers[index]}</button>)}</div>
      {answered !== null && <div className="fehlerheft-result"><p>{answered !== card.correct && card.why?.[card.answers[answered]] && <span className="why">Warum nicht „{card.answers[answered]}“? {card.why[card.answers[answered]]}</span>}<b>{answered === card.correct ? `Richtig! +${REVIEW_XP} XP` : 'Noch nicht – die Frage kommt gleich noch einmal.'}</b> {card.note}</p><button onClick={next}>Weiter →</button></div>}
      <button className="fehlerheft-stop" onClick={stop}>Pause machen</button>
    </section>}

    {queue && !card && <section className="fehlerheft-intro">
      <p>SITZUNG BEENDET</p>
      <h1>Gut gemacht!<br/><em>{session.right} richtig.</em></h1>
      <span>{session.mastered ? `${session.mastered} ${session.mastered === 1 ? 'Frage ist' : 'Fragen sind'} jetzt gelernt. ` : ''}Die übrigen Fragen kommen nach Plan wieder.</span>
      <button className="fehlerheft-start" onClick={stop}>ZURÜCK ZUR ÜBERSICHT</button>
    </section>}
  </main>;
}
