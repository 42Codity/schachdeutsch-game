'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { words } from '../data/words';
import { recordAnswer } from '../data/progress';
import { recordMistake } from '../data/mistakes';
import { blitzWhy, vocabularyWhy } from '../data/explanations';
import ProgressPill from '../components/ProgressPill';

type Level = 'A1' | 'A2' | 'B1' | 'B2';
type Card = { prompt: string; answers: string[]; correct: number; note: string; category: string };
type Screen = 'ready' | 'playing' | 'finished';

const levels: Level[] = ['A1', 'A2', 'B1', 'B2'];
const levelNames: Record<Level, string> = { A1: 'Starter', A2: 'Explorer', B1: 'Independent', B2: 'Advanced' };
const handCards: Record<Level, Card[]> = {
  A1: [
    {prompt:'Ich ___ Anna.',answers:['heiße','heißt','heißen','bist'],correct:0,note:'With “ich”, use “heiße”.',category:'INTRODUCTIONS'},
    {prompt:'What does „Apfel“ mean?',answers:['apple','bread','water','cheese'],correct:0,note:'Der Apfel means “the apple”.',category:'FOOD'},
    {prompt:'___ du aus Berlin?',answers:['Kommst','Kommt','Komme','Kommen'],correct:0,note:'With “du”, kommen becomes “kommst”.',category:'GRAMMAR'},
    {prompt:'Choose the plural: das Kind → die ___',answers:['Kinder','Kinds','Kinde','Kindern'],correct:0,note:'The plural of Kind is Kinder.',category:'PLURALS'},
    {prompt:'What is the opposite of „kalt“?',answers:['warm','klein','langsam','dunkel'],correct:0,note:'Kalt and warm are opposites.',category:'ADJECTIVES'},
    {prompt:'Er trinkt ___ Wasser.',answers:['das','der','die','den'],correct:0,note:'Wasser is neuter: das Wasser.',category:'ARTICLES'},
    {prompt:'How do you say “See you soon”?',answers:['Bis bald!','Guten Appetit!','Keine Ahnung!','Wie bitte?'],correct:0,note:'“Bis bald” is used when you expect to meet again soon.',category:'EVERYDAY GERMAN'},
    {prompt:'Heute ist Montag. Morgen ist ___.',answers:['Dienstag','Sonntag','Freitag','Mittwoch'],correct:0,note:'Tuesday follows Monday: Dienstag.',category:'TIME'},
    {prompt:'Wie grüßt man formell in Österreich?',answers:['Grüß Gott!','Servus!','Tschau!','Na?'],correct:0,note:'„Grüß Gott“ is the polite greeting in Austria; „Servus“ is for friends.',category:'AUSTRIAN GERMAN'},
    {prompt:'Ich ___ aus Syrien.',answers:['komme','kommst','kommt','kommen'],correct:0,note:'With „ich“: ich komme.',category:'GRAMMAR'},
    {prompt:'Welcher Artikel? ___ Semmel',answers:['die','der','das','den'],correct:0,note:'It is „die Semmel“ (bread roll).',category:'ARTICLES'},
    {prompt:'What number do you call for the police in Austria?',answers:['133','144','122','911'],correct:0,note:'133 = police, 144 = ambulance, 122 = fire brigade.',category:'LIFE IN AUSTRIA'},
    {prompt:'Wir ___ in Wien.',answers:['wohnen','wohnt','wohne','wohnst'],correct:0,note:'With „wir“: wir wohnen.',category:'GRAMMAR'},
    {prompt:'___ kostet das? – Drei Euro.',answers:['Wie viel','Wo','Wer','Wann'],correct:0,note:'Ask for prices with „Wie viel kostet …?“',category:'QUESTIONS'},
    {prompt:'Ich habe ___ Auto.',answers:['kein','keine','nicht','keinen'],correct:0,note:'Das Auto is neuter: kein Auto.',category:'NEGATION'},
    {prompt:'Which month comes first in Austria?',answers:['Jänner','Juni','März','Mai'],correct:0,note:'Austrians say „Jänner“ for January.',category:'AUSTRIAN GERMAN'},
    {prompt:'Das ist ___ Mann.',answers:['mein','meine','meinen','meiner'],correct:0,note:'Der Mann is masculine nominative: mein Mann.',category:'POSSESSIVES'},
    {prompt:'Wann beginnt der Kurs? – ___ neun Uhr.',answers:['Um','Am','Im','An'],correct:0,note:'Clock times use „um“.',category:'TIME'},
    {prompt:'Was ist richtig?',answers:['Ich bin 30 Jahre alt.','Ich habe 30 Jahre.','Ich bin 30 Jahre.','Ich habe 30 alt.'],correct:0,note:'German uses „sein“ for age.',category:'EVERYDAY GERMAN'},
    {prompt:'___ du Deutsch?',answers:['Sprichst','Sprecht','Spreche','Sprechen'],correct:0,note:'Sprechen changes its vowel: du sprichst.',category:'GRAMMAR'},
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
    {prompt:'Ich bin gestern nach Linz ___.',answers:['gefahren','gefahrt','fahren','gefuhren'],correct:0,note:'Fahren forms its perfect with „sein“: ich bin gefahren.',category:'PERFECT TENSE'},
    {prompt:'Nach dem Umzug brauche ich einen neuen ___.',answers:['Meldezettel','Fahrschein','Kasten','Termin'],correct:0,note:'In Austria you register your new address with a Meldezettel.',category:'LIFE IN AUSTRIA'},
    {prompt:'Ich gebe ___ Kind ein Buch.',answers:['dem','den','der','das'],correct:0,note:'Wem? → dative: dem Kind.',category:'DATIVE'},
    {prompt:'Was ist ein „Sessel“ in Österreich?',answers:['chair','armchair only','sofa','bed'],correct:0,note:'In Austria „Sessel“ means a normal chair.',category:'AUSTRIAN GERMAN'},
    {prompt:'Das Buch liegt auf ___ Tisch.',answers:['dem','den','der','die'],correct:0,note:'Wo? → dative: auf dem Tisch.',category:'PREPOSITIONS'},
    {prompt:'Ich warte ___ meine Freundin.',answers:['auf','für','an','mit'],correct:0,note:'Warten auf + accusative.',category:'VERBS + PREPOSITIONS'},
    {prompt:'Was zeigt man beim Arzt in Österreich?',answers:['die e-card','den Meldezettel','den Fahrschein','die Rechnung'],correct:0,note:'The e-card is the Austrian health insurance card.',category:'LIFE IN AUSTRIA'},
    {prompt:'Wir ___ uns um sechs Uhr.',answers:['treffen','trifft','triffst','getroffen'],correct:0,note:'With „wir“: wir treffen uns.',category:'REFLEXIVE VERBS'},
    {prompt:'Ich denke, ___ er recht hat.',answers:['dass','das','ob','wenn'],correct:0,note:'„Dass“ starts a subordinate clause; the verb goes to the end.',category:'CONJUNCTIONS'},
    {prompt:'Was bedeutet „heuer“?',answers:['this year','today','here','later'],correct:0,note:'Austrian for „dieses Jahr“.',category:'AUSTRIAN GERMAN'},
    {prompt:'Wie gefällt ___ Wien?',answers:['dir','dich','du','dein'],correct:0,note:'Gefallen takes the dative: dir.',category:'DATIVE'},
    {prompt:'Als Kind ___ ich viel Fußball.',answers:['spielte','spiele','gespielt','spielst'],correct:0,note:'Simple past with „ich“: spielte.',category:'PAST TENSE'},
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
    {prompt:'Ich weiß nicht, wann der Bus ___.',answers:['abfährt','fährt ab','abfahren','abgefahren'],correct:0,note:'In a subordinate clause the separable verb is joined at the end.',category:'WORD ORDER'},
    {prompt:'Ab welchem Alter darf man in Österreich wählen?',answers:['16','18','21','14'],correct:0,note:'The voting age in Austria is 16.',category:'LIFE IN AUSTRIA'},
    {prompt:'Ich lerne viel, ___ ich die Prüfung bestehe.',answers:['damit','weil','obwohl','als'],correct:0,note:'„Damit“ expresses a purpose.',category:'CONNECTORS'},
    {prompt:'___ ich nach Österreich kam, sprach ich kein Deutsch.',answers:['Als','Wenn','Wann','Ob'],correct:0,note:'Use „als“ for a single event in the past.',category:'CONNECTORS'},
    {prompt:'Was bedeutet „Ich habe mich verkühlt“?',answers:['I caught a cold','I cooled down','I got lost','I was bored'],correct:0,note:'Austrian „sich verkühlen“ = sich erkälten.',category:'AUSTRIAN GERMAN'},
    {prompt:'Er hat vergessen, die Miete zu ___.',answers:['überweisen','überwiesen','überweist','überweisend'],correct:0,note:'Zu + infinitive after „vergessen“.',category:'INFINITIVE CLAUSES'},
    {prompt:'Wer hilft in Österreich bei der Arbeitssuche?',answers:['das AMS','das Finanzamt','der Magistrat','die Trafik'],correct:0,note:'The AMS (Arbeitsmarktservice) helps job seekers.',category:'LIFE IN AUSTRIA'},
    {prompt:'Das ist die Wohnung, ___ wir wohnen.',answers:['in der','in die','in dem','in den'],correct:0,note:'Die Wohnung is feminine; wo? → dative: in der.',category:'RELATIVE CLAUSES'},
    {prompt:'Ich interessiere mich ___ Geschichte.',answers:['für','über','an','auf'],correct:0,note:'Sich interessieren für + accusative.',category:'VERBS + PREPOSITIONS'},
    {prompt:'Was heißt „Gewaltenteilung“?',answers:['separation of powers','domestic violence','power cut','division of property'],correct:0,note:'Legislature, executive and courts are separate.',category:'LIFE IN AUSTRIA'},
    {prompt:'Wegen ___ Streiks fuhr kein Zug.',answers:['des','dem','den','der'],correct:0,note:'Wegen takes the genitive: des Streiks.',category:'CASES'},
    {prompt:'Bevor du gehst, ___ du das Licht ausmachen.',answers:['musst','du musst','müssen','muss'],correct:0,note:'After a subordinate clause the main verb comes first.',category:'WORD ORDER'},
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
    {prompt:'Das Problem muss schnell gelöst ___.',answers:['werden','sein','worden','wurden'],correct:0,note:'Passive with a modal verb: muss … gelöst werden.',category:'PASSIVE'},
    {prompt:'Er sagte, er ___ keine Zeit.',answers:['habe','hat','hätte gehabt','hatte'],correct:0,note:'Reported speech uses Konjunktiv I: habe.',category:'REPORTED SPEECH'},
    {prompt:'Seit wann ist Österreich in der EU?',answers:['1995','1955','1989','2004'],correct:0,note:'Austria joined the EU on 1 January 1995.',category:'LIFE IN AUSTRIA'},
    {prompt:'Was wird am 26. Oktober gefeiert?',answers:['der Nationalfeiertag','der Staatsfeiertag am 1. Mai','Allerheiligen','der Muttertag'],correct:0,note:'26 October marks the neutrality law of 1955.',category:'LIFE IN AUSTRIA'},
    {prompt:'Hätte ich Zeit gehabt, ___ ich gekommen.',answers:['wäre','hätte','würde','bin'],correct:0,note:'Past unreal condition; kommen takes „sein“: wäre gekommen.',category:'KONJUNKTIV II'},
    {prompt:'Die Firma ist ___ Fachkräfte angewiesen.',answers:['auf','an','von','für'],correct:0,note:'Angewiesen sein auf + accusative.',category:'COLLOCATIONS'},
    {prompt:'Was ist „Obers“?',answers:['cream','quark','butter','yoghurt'],correct:0,note:'Austrian „Obers“ = German „Sahne“.',category:'AUSTRIAN GERMAN'},
    {prompt:'Man lernt am besten, ___ man viel spricht.',answers:['indem','sodass','obwohl','damit'],correct:0,note:'„Indem“ describes the way something is done.',category:'CONNECTORS'},
    {prompt:'Der Bericht, ___ Inhalt geheim war, wurde veröffentlicht.',answers:['dessen','deren','dem','den'],correct:0,note:'Genitive relative pronoun for masculine/neuter: dessen.',category:'RELATIVE CLAUSES'},
    {prompt:'Wie lange ist die Amtszeit des Bundespräsidenten?',answers:['sechs Jahre','vier Jahre','fünf Jahre','zehn Jahre'],correct:0,note:'The Federal President is elected directly for six years.',category:'LIFE IN AUSTRIA'},
    {prompt:'Sie brachte ihre Kritik deutlich zum ___.',answers:['Ausdruck','Ausdrücken','Sprechen','Wort'],correct:0,note:'Collocation: etwas zum Ausdruck bringen.',category:'COLLOCATIONS'},
    {prompt:'Was bedeutet „Pension“ in Österreich meistens?',answers:['retirement pension','guesthouse only','a school','a tax'],correct:0,note:'Austrian „Pension“ usually means German „Rente“.',category:'AUSTRIAN GERMAN'},
  ],
};

// Vocabulary cards generated from the shared word bank (app/data/words.ts).
function vocabularyCards(level: Level): Card[] {
  const list = words[level];
  return list.map((word, index) => ({
    prompt: `What does „${word.de}“ mean?`,
    answers: [word.en, ...[1, 7, 13].map(offset => list[(index + offset) % list.length].en)],
    correct: 0,
    note: word.note ? `${word.de} = ${word.en}. ${word.note}` : `${word.de} = ${word.en}.`,
    category: word.note ? 'AUSTRIAN GERMAN' : 'VOCABULARY',
  }));
}
/** Why a chosen wrong answer is wrong: hand-written for grammar cards, generated for vocabulary. */
function whyFor(card: Card, level: Level, chosen: string): string | undefined {
  if (chosen === card.answers[card.correct]) return undefined;
  return blitzWhy[card.prompt]?.[chosen] ?? vocabularyWhy(chosen, english => words[level].find(word => word.en === english)?.de, 'en');
}
const cards = Object.fromEntries(levels.map(level => [level, [...handCards[level], ...vocabularyCards(level)]])) as Record<Level, Card[]>;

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
      recordAnswer('blitz', true, 10);
      setScore(value => value + 100 * multiplier + Math.max(0, seconds - 20));
      setCombo(newCombo); setCorrect(value => value + 1);
      if (newCombo % 6 === 0) setBoosts(value => value + 1);
      window.setTimeout(next, 650);
    } else {
      recordAnswer('blitz', false, 0);
      recordMistake({ game: 'blitz', level, prompt: card.prompt, answers: card.answers, correct: card.correct, note: card.note, why: Object.fromEntries(card.answers.map(text => [text, whyFor(card, level, text) ?? ''])) });
      setCombo(0); setLives(value => {
        if (value <= 1) window.setTimeout(() => setScreen('finished'), 650);
        return Math.max(0, value - 1);
      });
      window.setTimeout(next, whyFor(card, level, selected.text) ? 2200 : 1050);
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
      <ProgressPill />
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
          <div className="answer-note">{answered === null ? 'Choose the best answer before the clock runs out.' : <>{answered !== card.correct && whyFor(card, level, card.answers[answered]) && <span className="why">Why not “{card.answers[answered]}”? {whyFor(card, level, card.answers[answered])}</span>}{card.note}</>}</div>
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
