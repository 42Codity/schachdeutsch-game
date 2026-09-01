'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

type Level = 'A1' | 'A2' | 'B1' | 'B2';
type Card = { prompt: string; answers: string[]; correct: number; note: string; category: string };
type Screen = 'ready' | 'playing' | 'finished';

const levels: Level[] = ['A1', 'A2', 'B1', 'B2'];
const levelNames: Record<Level, string> = { A1: 'Starter', A2: 'Explorer', B1: 'Independent', B2: 'Advanced' };
const cards: Record<Level, Card[]> = {
  A1: [
    {prompt:'Ich ___ Anna.',answers:['heiße','heißt','heißen','bist'],correct:0,note:'With “ich”, use “heiße”.',category:'INTRODUCTIONS'},
    {prompt:'What does „Apfel“ mean?',answers:['apple','bread','water','cheese'],correct:0,note:'Der Apfel means “the apple”.',category:'FOOD'},
    {prompt:'___ du aus Berlin?',answers:['Kommst','Kommt','Komme','Kommen'],correct:0,note:'With “du”, kommen becomes “kommst”.',category:'GRAMMAR'},
    {prompt:'Choose the plural: das Kind → die ___',answers:['Kinder','Kinds','Kinde','Kindern'],correct:0,note:'The plural of Kind is Kinder.',category:'PLURALS'},
    {prompt:'What is the opposite of „kalt“?',answers:['warm','klein','langsam','dunkel'],correct:0,note:'Kalt and warm are opposites.',category:'ADJECTIVES'},
    {prompt:'Er trinkt ___ Wasser.',answers:['das','der','die','den'],correct:0,note:'Wasser is neuter: das Wasser.',category:'ARTICLES'},
    {prompt:'How do you say “See you soon”?',answers:['Bis bald!','Guten Appetit!','Keine Ahnung!','Wie bitte?'],correct:0,note:'“Bis bald” is used when you expect to meet again soon.',category:'EVERYDAY GERMAN'},
    {prompt:'Heute ist Montag. Morgen ist ___.',answers:['Dienstag','Sonntag','Freitag','Mittwoch'],correct:0,note:'Tuesday follows Monday: Dienstag.',category:'TIME'},
  ],
  A2: [
    {prompt:'Gestern ___ ich im Kino.',answers:['war','bin','habe','wäre'],correct:0,note:'The simple past of sein with “ich” is “war”.',category:'PAST TENSE'},
    {prompt:'Ich stehe jeden Tag um sieben Uhr ___.',answers:['auf','an','ein','mit'],correct:0,note:'Aufstehen is separable: ich stehe … auf.',category:'SEPARABLE VERBS'},
    {prompt:'What does „sich beeilen“ mean?',answers:['to hurry','to rest','to remember','to decide'],correct:0,note:'“Beeil dich!” means “Hurry up!”',category:'VOCABULARY'},
    {prompt:'Wir fahren ___ dem Bus.',answers:['mit','für','durch','gegen'],correct:0,note:'Transport takes mit + dative.',category:'PREPOSITIONS'},
    {prompt:'Dieses Buch ist ___ als das andere.',answers:['spannender','spannend','am spannend','mehr spannend'],correct:0,note:'Use the comparative “spannender” with als.',category:'COMPARISONS'},
    {prompt:'Ich habe meine Schlüssel ___.',answers:['verloren','verlieren','verliert','verlor'],correct:0,note:'The past participle of verlieren is verloren.',category:'PERFECT TENSE'},
    {prompt:'Which means “I agree”?',answers:['Ich stimme zu.','Ich passe auf.','Ich gebe auf.','Ich sehe nach.'],correct:0,note:'Zustimmen means to agree.',category:'EVERYDAY GERMAN'},
    {prompt:'Kannst du mir bitte ___?',answers:['helfen','hilfst','geholfen','half'],correct:0,note:'After a modal verb, use the infinitive.',category:'MODAL VERBS'},
  ],
  B1: [
    {prompt:'Ich lerne Deutsch, ___ ich in Wien arbeite.',answers:['weil','obwohl','damit','während'],correct:0,note:'Weil introduces a reason and sends the verb to the end.',category:'CONNECTORS'},
    {prompt:'Wenn ich mehr Zeit hätte, ___ ich öfter lesen.',answers:['würde','werde','wurde','will'],correct:0,note:'Use würde + infinitive for an unreal situation.',category:'KONJUNKTIV II'},
    {prompt:'What does „eine Entscheidung treffen“ mean?',answers:['to make a decision','to miss a chance','to reach a goal','to take a break'],correct:0,note:'In German, you “meet” a decision: eine Entscheidung treffen.',category:'COLLOCATIONS'},
    {prompt:'Das ist die Frau, ___ mir geholfen hat.',answers:['die','der','den','deren'],correct:0,note:'The relative pronoun is the subject here: die.',category:'RELATIVE CLAUSES'},
    {prompt:'Trotz ___ Regens gingen wir spazieren.',answers:['des','dem','den','der'],correct:0,note:'Trotz commonly takes the genitive: des Regens.',category:'CASES'},
    {prompt:'Er hat versprochen, pünktlich ___.',answers:['zu kommen','kommen','gekommen','kommt'],correct:0,note:'Versprechen is followed by an infinitive with zu.',category:'INFINITIVE CLAUSES'},
    {prompt:'Which is the most polite request?',answers:['Könnten Sie mir helfen?','Hilf mir!','Du musst helfen.','Sie helfen mir.'],correct:0,note:'Könnten Sie… is a polite formal request.',category:'REGISTER'},
    {prompt:'Nachdem sie gegessen hatte, ___ sie spazieren.',answers:['ging','geht','gegangen','ginge'],correct:0,note:'The earlier event uses past perfect; the next uses simple past.',category:'SEQUENCE'},
  ],
  B2: [
    {prompt:'Der Vorschlag wurde von allen ___.',answers:['befürwortet','befürworten','befürwortend','befürwortete'],correct:0,note:'Passive voice uses werden + past participle.',category:'PASSIVE'},
    {prompt:'What does „etwas in Kauf nehmen“ mean?',answers:['to accept a drawback','to buy something','to cancel a plan','to make a profit'],correct:0,note:'It means accepting an unpleasant consequence.',category:'IDIOMS'},
    {prompt:'Je länger die Debatte dauerte, ___ unklarer wurde das Ziel.',answers:['desto','obwohl','sobald','dennoch'],correct:0,note:'The paired construction is je … desto …',category:'STRUCTURES'},
    {prompt:'Sie spricht, als ___ sie alles selbst erlebt.',answers:['hätte','hat','wird','würde'],correct:0,note:'Als ob/als often takes Konjunktiv II.',category:'KONJUNKTIV II'},
    {prompt:'Die Ergebnisse lassen darauf ___, dass …',answers:['schließen','schlossen','geschlossen','schließe'],correct:0,note:'The expression is “auf etwas schließen lassen”.',category:'ACADEMIC GERMAN'},
    {prompt:'Which means “with regard to”?',answers:['im Hinblick auf','im Gegensatz zu','infolge von','mithilfe von'],correct:0,note:'Im Hinblick auf introduces the aspect being considered.',category:'FORMAL LANGUAGE'},
    {prompt:'Die Maßnahme ist sinnvoll, ___ auch kostspielig.',answers:['wenngleich','sodass','indem','zumal'],correct:0,note:'Wenngleich introduces a concession: although.',category:'CONNECTORS'},
    {prompt:'Kaum ___ die Sitzung begonnen, klingelte sein Handy.',answers:['hatte','wurde','würde','ist'],correct:0,note:'Kaum hatte … begonnen describes an immediately following event.',category:'WORD ORDER'},
  ],
};

const shuffled = (length: number) => Array.from({length}, (_, i) => i).sort(() => Math.random() - .5);

export default function WortBlitz() {
  const [level, setLevel] = useState<Level>('A1');
  const [screen, setScreen] = useState<Screen>('ready');
  const [order, setOrder] = useState<number[]>([]);
  const [cursor, setCursor] = useState(0);
  const [seconds, setSeconds] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [lives, setLives] = useState(3);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState<number | null>(null);
  const [boosts, setBoosts] = useState(1);
  const [best, setBest] = useState(0);
  const lock = useRef(false);

  const card = cards[level][order[cursor] ?? 0];
  const answers = useMemo(() => {
    if (!card) return [];
    return card.answers.map((text, original) => ({text, original})).sort(() => Math.random() - .5);
  }, [card]);
  const multiplier = Math.min(4, 1 + Math.floor(combo / 3));

  useEffect(() => {
    const saved = Number(localStorage.getItem(`wortblitz-best-${level}`) || 0);
    setBest(saved);
  }, [level]);

  useEffect(() => {
    if (screen !== 'playing') return;
    const timer = window.setInterval(() => setSeconds(value => {
      if (value <= 1) { setScreen('finished'); return 0; }
      return value - 1;
    }), 1000);
    return () => window.clearInterval(timer);
  }, [screen]);

  useEffect(() => {
    if (screen === 'finished' && score > best) {
      setBest(score);
      localStorage.setItem(`wortblitz-best-${level}`, String(score));
    }
  }, [screen, score, best, level]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (screen !== 'playing') return;
      if (['1','2','3','4'].includes(event.key)) choose(Number(event.key) - 1);
      if (event.code === 'Space') { event.preventDefault(); useBoost(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function start() {
    setOrder(shuffled(cards[level].length)); setCursor(0); setSeconds(60); setScore(0);
    setCombo(0); setLives(3); setCorrect(0); setAnswered(null); setBoosts(1); lock.current = false; setScreen('playing');
  }

  function next() {
    setAnswered(null); lock.current = false;
    if (cursor + 1 >= order.length) { setOrder(shuffled(cards[level].length)); setCursor(0); }
    else setCursor(value => value + 1);
  }

  function choose(visibleIndex: number) {
    if (lock.current || screen !== 'playing') return;
    lock.current = true;
    const selected = answers[visibleIndex];
    if (!selected) { lock.current = false; return; }
    setAnswered(selected.original);
    if (selected.original === card.correct) {
      const newCombo = combo + 1;
      setScore(value => value + 100 * multiplier + Math.max(0, seconds - 20));
      setCombo(newCombo); setCorrect(value => value + 1);
      if (newCombo % 6 === 0) setBoosts(value => value + 1);
      window.setTimeout(next, 650);
    } else {
      setCombo(0); setLives(value => {
        if (value <= 1) window.setTimeout(() => setScreen('finished'), 650);
        return Math.max(0, value - 1);
      });
      window.setTimeout(next, 1050);
    }
  }

  function useBoost() {
    if (boosts < 1 || screen !== 'playing') return;
    setBoosts(value => value - 1); setSeconds(value => Math.min(60, value + 8));
  }

  function speak() {
    if (!card || !('speechSynthesis' in window)) return;
    speechSynthesis.cancel(); const voice = new SpeechSynthesisUtterance(card.prompt.replace('___', '…'));
    voice.lang = 'de-DE'; voice.rate = .82; speechSynthesis.speak(voice);
  }

  return <main className="blitz-game">
    <nav className="blitz-nav">
      <a className="brand blitz-brand" href="/"><span className="brand-mark">♞</span><span>SCHACH<span className="brand-accent">DEUTSCH</span></span></a>
      <div className="game-tabs"><a href="/games">▦ All Games</a><a href="/">♟ Schach</a><span>⚡ WortBlitz</span></div>
      <div className="blitz-best">BEST <b>{best}</b></div>
    </nav>

    {screen === 'ready' && <section className="blitz-ready">
      <div className="bolt-orbit"><span>⚡</span></div>
      <p className="blitz-kicker">60 SECONDS · PURE GERMAN</p>
      <h1>Think fast.<br/><em>Sprich schneller.</em></h1>
      <p className="blitz-lead">Race through German vocabulary and grammar. Build combos, multiply your score, and beat your personal best.</p>
      <div className="blitz-levels" aria-label="Choose German level">
        {levels.map(item => <button key={item} className={level === item ? 'active' : ''} onClick={() => setLevel(item)}><b>{item}</b><span>{levelNames[item]}</span></button>)}
      </div>
      <button className="blitz-start" onClick={start}>START BLITZ <span>→</span></button>
      <small>Keys 1–4 answer · Space activates a time boost</small>
    </section>}

    {screen === 'playing' && <section className="blitz-play">
      <header className="blitz-scorebar">
        <div><small>SCORE</small><b>{score}</b></div>
        <div className="combo"><small>COMBO</small><b>×{multiplier}</b><span>{combo} streak</span></div>
        <div className={`timer ${seconds < 11 ? 'urgent' : ''}`}><small>TIME</small><b>{seconds}</b><i style={{'--time': `${seconds / 60 * 100}%`} as React.CSSProperties}/></div>
      </header>
      <div className="blitz-stage">
        <aside className="blitz-sidecard">
          <span className="side-icon">🔥</span><small>CURRENT STREAK</small><b>{combo}</b><p>Six correct answers earn another time boost.</p>
        </aside>
        <article className={`question-card ${answered !== null ? 'answered' : ''}`}>
          <div className="question-top"><span>{level}</span><small>{card.category}</small><button onClick={speak} aria-label="Hear the German prompt">♪</button></div>
          <h2>{card.prompt}</h2>
          <div className="blitz-answers">
            {answers.map((answer, index) => {
              const state = answered === null ? '' : answer.original === card.correct ? 'right' : answer.original === answered ? 'wrong' : '';
              return <button key={answer.text} className={state} onClick={() => choose(index)}><i>{index + 1}</i><span>{answer.text}</span>{state === 'right' && <b>✓</b>}{state === 'wrong' && <b>×</b>}</button>;
            })}
          </div>
          <div className="answer-note">{answered === null ? 'Choose the best answer before the clock runs out.' : card.note}</div>
        </article>
        <aside className="blitz-sidecard lives-card">
          <small>LIVES</small><div className="hearts">{[0,1,2].map(i => <span key={i} className={i < lives ? '' : 'lost'}>♥</span>)}</div>
          <button onClick={useBoost} disabled={!boosts}>+8 SEC <b>{boosts}</b><small>SPACE</small></button>
        </aside>
      </div>
    </section>}

    {screen === 'finished' && <section className="blitz-finish">
      <div className="finish-flash">⚡</div><p className="blitz-kicker">RUN COMPLETE · {level}</p>
      <h1>{score >= best && score > 0 ? 'New high score!' : 'Blitz beendet!'}</h1>
      <div className="final-score">{score}<small>POINTS</small></div>
      <div className="finish-stats"><span><b>{correct}</b> correct</span><span><b>{best}</b> personal best</span><span><b>{Math.max(1, multiplier)}×</b> top multiplier</span></div>
      <button className="blitz-start" onClick={start}>PLAY AGAIN <span>↻</span></button>
      <button className="change-level" onClick={() => setScreen('ready')}>Change level</button>
    </section>}
  </main>;
}
