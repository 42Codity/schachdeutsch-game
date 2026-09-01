'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move, type Square } from 'chess.js';

type Level = 'A1' | 'A2' | 'B1' | 'B2';
type Quiz = { question: string; answers: string[]; correct: number; note: string };

const levels: Level[] = ['A1', 'A2', 'B1', 'B2'];
const files = ['a','b','c','d','e','f','g','h'];
const ranks = [8,7,6,5,4,3,2,1];
const icons: Record<string,string> = {
  wp:'♙', wn:'♘', wb:'♗', wr:'♖', wq:'♕', wk:'♔',
  bp:'♟', bn:'♞', bb:'♝', br:'♜', bq:'♛', bk:'♚',
};
const pieceNames: Record<string,string> = { p:'Bauer', n:'Springer', b:'Läufer', r:'Turm', q:'Dame', k:'König' };
const values: Record<string,number> = { p:1, n:3, b:3, r:5, q:9, k:100 };
const shuffled = (length:number) => Array.from({length},(_,index)=>index).sort(()=>Math.random()-.5);
const quizzes: Record<Level,Quiz[]> = {
  A1: [
    { question:'Was bedeutet „Guten Morgen“?', answers:['Good morning','Good evening','Goodbye'], correct:0, note:'„Guten Morgen“ sagt man am Anfang des Tages.' },
    { question:'Ergänze: Ich ___ aus Wien.', answers:['komme','kommt','kommen'], correct:0, note:'Mit „ich“ heißt es: ich komme.' },
    { question:'Welcher Artikel passt? ___ Haus', answers:['der','die','das'], correct:2, note:'Es heißt „das Haus“.' },
    { question:'Wie sagt man „Thank you“?', answers:['Bitte','Danke','Hallo'], correct:1, note:'„Danke“ bedeutet thank you.' },
    { question:'Ergänze: Das ist ___ Freundin.', answers:['mein','meine','meinen'], correct:1, note:'„Freundin“ ist feminin: meine Freundin.' },
    { question:'Was ist das Gegenteil von „groß“?', answers:['klein','lang','alt'], correct:0, note:'Groß und klein sind Gegenteile.' },
    { question:'Ergänze: Wir ___ Deutsch.', answers:['lernen','lernt','lerne'], correct:0, note:'Mit „wir“ heißt es: wir lernen.' },
    { question:'Welche Zahl ist „zwölf“?', answers:['20','2','12'], correct:2, note:'Zwölf ist die Zahl 12.' },
    { question:'Was bedeutet „Wie geht es dir?“', answers:['What is your name?','How are you?','Where are you?'], correct:1, note:'Das ist eine häufige Frage zur Begrüßung.' },
    { question:'Ergänze: Ich trinke ___ Kaffee.', answers:['ein','eine','einen'], correct:2, note:'„Kaffee“ ist maskulin und steht im Akkusativ.' },
  ],
  A2: [
    { question:'Ergänze: Am Wochenende ___ ich länger schlafen.', answers:['kann','können','kannst'], correct:0, note:'Modalverb mit „ich“: ich kann.' },
    { question:'Was bedeutet „Danach gehe ich einkaufen“?', answers:['Then I go shopping','Before I cook','I stay home'], correct:0, note:'„Danach“ verbindet Handlungen in einer Reihenfolge.' },
    { question:'Wohin gehst du?', answers:['In die Stadt','In der Stadt','Mit die Stadt'], correct:0, note:'Richtung: in + Akkusativ.' },
    { question:'Ergänze: Gestern ___ ich lange gearbeitet.', answers:['habe','bin','werde'], correct:0, note:'Perfekt mit „arbeiten“: ich habe gearbeitet.' },
    { question:'Welche Form ist richtig?', answers:['größer als','mehr groß wie','größer wie'], correct:0, note:'Vergleiche bildet man mit Komparativ + als.' },
    { question:'Ergänze: Ich interessiere mich ___ Musik.', answers:['für','an','mit'], correct:0, note:'Sich interessieren für + Akkusativ.' },
    { question:'Was bedeutet „Ich habe den Bus verpasst“?', answers:['I missed the bus','I found the bus','I drove the bus'], correct:0, note:'„Verpassen“ bedeutet to miss.' },
    { question:'Ergänze: Kannst du mir bitte ___?', answers:['helfen','hilfst','geholfen'], correct:0, note:'Nach einem Modalverb steht der Infinitiv am Ende.' },
    { question:'Welche Antwort passt? „Wie oft trainierst du?“', answers:['Dreimal pro Woche','Seit drei Uhr','Um die Ecke'], correct:0, note:'„Wie oft“ fragt nach einer Häufigkeit.' },
    { question:'Ergänze: Sie fährt ___ dem Zug.', answers:['mit','bei','nach'], correct:0, note:'Verkehrsmittel verwendet man mit „mit“ + Dativ.' },
  ],
  B1: [
    { question:'Ergänze: Ich bleibe zu Hause, weil es draußen ___.', answers:['regnet','regnen','regnete ist'], correct:0, note:'Im weil-Satz steht das Verb am Ende.' },
    { question:'Obwohl er müde ist, ___ er zur Arbeit.', answers:['geht','er geht','gehen'], correct:0, note:'Nach dem Nebensatz folgt direkt das Verb.' },
    { question:'Wenn ich Zeit habe, ___ ich meine Freunde.', answers:['besuche','ich besuche','besucht'], correct:0, note:'Im Hauptsatz steht das Verb an Position eins.' },
    { question:'Ergänze: Seitdem ich hier wohne, ___ ich viele Leute kennengelernt.', answers:['habe','bin','hatte'], correct:0, note:'Das Perfekt von „kennenlernen“ wird mit „haben“ gebildet.' },
    { question:'Welcher Satz ist korrekt?', answers:['Ich weiß nicht, ob er kommt.','Ich weiß nicht, ob kommt er.','Ich nicht weiß, er kommt ob.'], correct:0, note:'Im ob-Satz steht das Verb am Ende.' },
    { question:'Ergänze: Das ist der Mann, ___ mir geholfen hat.', answers:['der','den','dem'], correct:0, note:'Das Relativpronomen ist hier das Subjekt: der.' },
    { question:'Was bedeutet „Es kommt darauf an“?', answers:['It depends','It arrives','It stops'], correct:0, note:'Diese Wendung bedeutet: it depends.' },
    { question:'Ergänze: Ich freue mich ___, dich wiederzusehen.', answers:['darauf','damit','davon'], correct:0, note:'Sich freuen auf wird als „darauf“ aufgenommen.' },
    { question:'Welche Form ist höflich?', answers:['Könnten Sie das wiederholen?','Du wiederholst das.','Wiederholen!'], correct:0, note:'Konjunktiv II klingt höflich und respektvoll.' },
    { question:'Ergänze: Je mehr ich übe, ___ leichter wird es.', answers:['desto','obwohl','sobald'], correct:0, note:'Die feste Struktur lautet: je …, desto …' },
  ],
  B2: [
    { question:'Welcher Satz gibt einen höflichen Rat?', answers:['Du musst kündigen.','Ich würde mit ihr darüber sprechen.','Mach das sofort!'], correct:1, note:'Konjunktiv II macht Ratschläge höflicher.' },
    { question:'Wähle das korrekte Passiv.', answers:['Der Antrag wird bearbeitet.','Der Antrag bearbeitet sein.','Der Antrag wird bearbeiten.'], correct:0, note:'Passiv: werden + Partizip II.' },
    { question:'Die Kollegin, ___ Vorschlag angenommen wurde, freut sich.', answers:['deren','der','die'], correct:0, note:'„Deren“ ist ein Relativpronomen im Genitiv.' },
    { question:'Ergänze: Er tut so, als ___ er alles.', answers:['wüsste','weiß','wissen'], correct:0, note:'Nach „als ob/als“ verwendet man oft den Konjunktiv II.' },
    { question:'Welche Formulierung ist idiomatisch?', answers:['Das steht außer Frage.','Das liegt ohne Frage.','Das geht hinter Frage.'], correct:0, note:'„Außer Frage stehen“ bedeutet unbestreitbar sein.' },
    { question:'Ergänze: Ungeachtet ___ Kritik setzte sie das Projekt fort.', answers:['der','die','den'], correct:0, note:'„Ungeachtet“ wird standardsprachlich mit Genitiv verwendet.' },
    { question:'Welcher Satz drückt eine Vermutung aus?', answers:['Er dürfte schon angekommen sein.','Er kommt gestern an.','Er muss angekommen hätte.'], correct:0, note:'„Dürfte“ kann eine vorsichtige Vermutung ausdrücken.' },
    { question:'Ergänze: Die Maßnahmen trugen dazu bei, die Kosten zu ___.', answers:['senken','sinken','versenken'], correct:0, note:'Man senkt etwas; etwas sinkt von selbst.' },
    { question:'Welche Wendung bedeutet „to take into account“?', answers:['in Betracht ziehen','außer Acht lassen','zur Sprache bringen'], correct:0, note:'„Etwas in Betracht ziehen“ heißt, es zu berücksichtigen.' },
    { question:'Ergänze: Kaum hatte er angerufen, ___ sie vor der Tür.', answers:['stand','stünde','steht'], correct:0, note:'„Kaum hatte …“ beschreibt zwei unmittelbar folgende Ereignisse.' },
  ],
};

export default function Home() {
  const gameRef = useRef(new Chess());
  const quizQueues = useRef<Record<Level,number[]>>({ A1:[], A2:[], B1:[], B2:[] });
  const retryQueues = useRef<Record<Level,number[]>>({ A1:[], A2:[], B1:[], B2:[] });
  const quizStarted = useRef<Record<Level,boolean>>({ A1:false, A2:false, B1:false, B2:false });
  const [position, setPosition] = useState(gameRef.current.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<{from:Square;to:Square}|null>(null);
  const [level, setLevel] = useState<Level>('A1');
  const [chooser, setChooser] = useState(false);
  const [quiz, setQuiz] = useState<Quiz|null>(null);
  const [activeQuizIndex, setActiveQuizIndex] = useState<number|null>(null);
  const [answered, setAnswered] = useState<number|null>(null);
  const [pendingMove, setPendingMove] = useState<Move|null>(null);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);
  const [wins, setWins] = useState(0);
  const [thinking, setThinking] = useState(false);
  const [sound, setSound] = useState(true);

  const game = gameRef.current;
  const board = useMemo(() => game.board(), [position, game]);
  const history = useMemo(() => game.history({ verbose:true }), [position, game]);
  const status = game.isCheckmate() ? (game.turn()==='w'?'Schachmatt — Schwarz gewinnt':'Schachmatt — Du gewinnst!') : game.isDraw() ? 'Remis' : game.inCheck() ? 'Schach!' : thinking ? 'Gegner denkt …' : game.turn()==='w' ? 'Du bist am Zug' : 'Deutsch-Champion ist am Zug';

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('schachdeutsch-game') || '{}');
      if (saved.level) setLevel(saved.level);
      if (saved.xp) setXp(saved.xp);
      if (saved.wins) setWins(saved.wins);
      const learning = JSON.parse(localStorage.getItem('schachdeutsch-lessons-v1') || '{}');
      if (learning.queues) quizQueues.current = learning.queues;
      if (learning.retries) retryQueues.current = learning.retries;
      if (learning.started) quizStarted.current = learning.started;
    } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem('schachdeutsch-game', JSON.stringify({ level, xp, wins })); } catch {}
  }, [level, xp, wins]);

  function announce(text:string) {
    if (!sound || !('speechSynthesis' in window)) return;
    const voice = new SpeechSynthesisUtterance(text);
    voice.lang = 'de-DE'; voice.rate = .86;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(voice);
  }

  function saveLearningState() {
    try { localStorage.setItem('schachdeutsch-lessons-v1', JSON.stringify({ queues:quizQueues.current, retries:retryQueues.current, started:quizStarted.current })); } catch {}
  }

  function nextQuizFor(currentLevel:Level):Quiz|null {
    const retries = retryQueues.current[currentLevel];
    let index:number;
    if (retries.length) {
      index = retries.shift()!;
    } else {
      if (!quizQueues.current[currentLevel].length) {
        if (quizStarted.current[currentLevel]) return null;
        quizStarted.current[currentLevel] = true;
        quizQueues.current[currentLevel] = shuffled(quizzes[currentLevel].length);
      }
      index = quizQueues.current[currentLevel].shift()!;
    }
    saveLearningState();
    setActiveQuizIndex(index);
    return quizzes[currentLevel][index];
  }

  function clickSquare(square:Square) {
    if (game.turn() !== 'w' || thinking || quiz || game.isGameOver()) return;
    const piece = game.get(square);
    if (!selected) {
      if (piece?.color === 'w') select(square);
      return;
    }
    if (square === selected) { setSelected(null); setLegalTargets([]); return; }
    if (piece?.color === 'w') { select(square); return; }
    try {
      const move = game.move({ from:selected, to:square, promotion:'q' });
      setLastMove({from:move.from,to:move.to});
      setPosition(game.fen());
      setSelected(null); setLegalTargets([]); setPendingMove(move);
      const nextQuiz = nextQuizFor(level);
      if (nextQuiz) {
        setQuiz(nextQuiz);
        announce(nextQuiz.question);
      } else {
        setPendingMove(null);
        announce(`${level} vollständig! Alle Übungen sind gemeistert.`);
        opponentReply();
      }
    } catch {
      setSelected(null); setLegalTargets([]);
    }
  }

  function select(square:Square) {
    setSelected(square);
    const moves = game.moves({ square, verbose:true }) as Move[];
    setLegalTargets(moves.map(move => move.to));
  }

  function answer(index:number) {
    if (!quiz || answered !== null) return;
    setAnswered(index);
    const correct = index === quiz.correct;
    if (correct) { setXp(value => value + 15 + Math.min(streak,5)*2); setStreak(value => value + 1); announce('Richtig!'); }
    else {
      if (activeQuizIndex !== null && !retryQueues.current[level].includes(activeQuizIndex)) retryQueues.current[level].push(activeQuizIndex);
      saveLearningState();
      setStreak(0); announce('Fast. Diese Übung kommt später noch einmal.');
    }
  }

  function continueGame() {
    setQuiz(null); setAnswered(null); setPendingMove(null); setActiveQuizIndex(null);
    if (game.isGameOver()) { if (game.isCheckmate() && game.turn()==='b') setWins(value=>value+1); return; }
    opponentReply();
  }

  function opponentReply() {
    if (game.isGameOver()) return;
    setThinking(true);
    window.setTimeout(() => {
      const moves = game.moves({ verbose:true }) as Move[];
      if (!moves.length) { setThinking(false); return; }
      const noise = level==='A1'?7:level==='A2'?4:level==='B1'?2:1;
      const ranked = moves.map(move => ({ move, score:(move.captured?values[move.captured]*10:0)+(move.san.includes('+')?4:0)+Math.random()*noise })).sort((a,b)=>b.score-a.score);
      const reply = game.move(ranked[0].move);
      setLastMove({from:reply.from,to:reply.to}); setPosition(game.fen()); setThinking(false);
      announce('Du bist wieder dran.');
    }, 650);
  }

  function newGame() {
    game.reset(); setPosition(game.fen()); setSelected(null); setLegalTargets([]); setLastMove(null); setQuiz(null); setAnswered(null); setPendingMove(null); setActiveQuizIndex(null); setThinking(false); setStreak(0);
  }

  function undo() {
    if (thinking || quiz) return;
    game.undo(); game.undo(); setPosition(game.fen()); setLastMove(null); setSelected(null); setLegalTargets([]);
  }

  return <main className="real-game">
    <nav className="chess-nav">
      <a className="brand" href="#"><span className="brand-mark">♞</span><span>SCHACH<span className="brand-accent">DEUTSCH</span></span></a>
      <a className="game-switch" href="/games">▦ All 5 Games</a>
      <button className="level-pill" onClick={()=>setChooser(true)}><span>NIVEAU</span><b>{level}</b><i>⌄</i></button>
      <div className="game-stats"><span>🔥 {streak}</span><span>🏆 {wins}</span><strong>{xp} XP</strong></div>
    </nav>

    <section className="match-layout">
      <aside className="match-panel left-panel">
        <p className="eyebrow">LIVE-PARTIE · {level}</p>
        <h1>Spielend<br/><em>Deutsch</em> lernen.</h1>
        <p className="intro">Jeder Zug öffnet eine kurze Übung zu Alltagssprache, Wortschatz und Grammatik. Schach ist nur der spielerische Rhythmus.</p>
        <div className="player-card opponent"><span className="avatar">♚</span><div><small>DEIN GEGNER</small><b>Deutsch-Champion</b></div><i>{thinking?'•••':'1250'}</i></div>
        <div className={`turn-status ${game.inCheck()?'check':''}`}><span className="pulse"/><div><small>PARTIESTATUS</small><b>{status}</b></div></div>
        <div className="game-actions"><button onClick={newGame}>↻ Neue Partie</button><button onClick={undo} disabled={history.length<2}>↶ Zurück</button><button onClick={()=>setSound(!sound)}>{sound?'♪ Ton an':'♪ Ton aus'}</button></div>
      </aside>

      <div className="main-board-area">
        <div className="real-board-frame">
          <div className="board real-board" role="grid" aria-label="Playable chess board">
            {ranks.flatMap((rank,row)=>files.map((file,col)=>{
              const square=`${file}${rank}` as Square;
              const piece=board[row][col];
              const isLegal=legalTargets.includes(square);
              const isLast=lastMove&&(lastMove.from===square||lastMove.to===square);
              return <button key={square} role="gridcell" onClick={()=>clickSquare(square)} className={`square ${(row+col)%2===0?'light':'dark'} ${selected===square?'selected':''} ${isLegal?'legal':''} ${isLast?'last':''}`} aria-label={`${square}${piece?`, ${pieceNames[piece.type]}`:''}`}>
                {col===0&&<span className="rank">{rank}</span>}{row===7&&<span className="file">{file}</span>}
                {piece&&<span className={`piece ${piece.color==='w'?'white':'black'}`}>{icons[`${piece.color}${piece.type}`]}</span>}
                {isLegal&&<i className={piece?'capture-dot':'move-dot'}/>} 
              </button>;
            }))}
          </div>
        </div>
        <div className="board-under"><span><i/> DU SPIELST WEISS</span><b>{game.moveNumber()}. Zug</b></div>
      </div>

      <aside className="match-panel moves-panel">
        <div className="moves-heading"><div><p className="eyebrow">PARTIEVERLAUF</p><h2>Deine Züge</h2></div><span>{history.length}</span></div>
        <div className="move-list">{history.length===0?<div className="empty-moves"><span>DE</span><p>Spiele einen Zug, um deine nächste Deutsch-Übung zu öffnen.</p></div>:Array.from({length:Math.ceil(history.length/2)},(_,i)=><div className="move-row" key={i}><small>{i+1}.</small><span>{history[i*2]?.san}</span><span>{history[i*2+1]?.san||'…'}</span></div>)}</div>
        <div className="daily-card"><small>TAGESZIEL</small><div><b>{Math.min(5,Math.ceil(history.length/2))} / 5</b><span>Deutsch-Übungen</span></div><div className="daily-track"><i style={{width:`${Math.min(100,Math.ceil(history.length/2)*20)}%`}}/></div></div>
      </aside>
    </section>

    {quiz&&<div className="quiz-drawer" role="dialog" aria-modal="true"><section><div className="quiz-top"><span>+{15+Math.min(streak,5)*2} XP</span><small>{level} · SPRACH-CHALLENGE</small><b>{pendingMove?.san}</b></div><h2>{quiz.question}</h2><div className="answers">{quiz.answers.map((item,index)=><button key={item} onClick={()=>answer(index)} disabled={answered!==null} className={answered===null?'':index===quiz.correct?'right':index===answered?'wrong':''}><i>{String.fromCharCode(65+index)}</i>{item}<span>{answered!==null&&index===quiz.correct?'✓':''}</span></button>)}</div>{answered!==null&&<div className="quiz-result"><p><b>{answered===quiz.correct?'Richtig! Serie verlängert.':'Gute Übung!'}</b> {quiz.note}</p><button onClick={continueGame}>Gegner ziehen lassen →</button></div>}</section></div>}

    {chooser&&<div className="modal-backdrop" role="dialog" aria-modal="true"><section className="level-modal"><button className="close" onClick={()=>setChooser(false)}>×</button><p className="eyebrow">SPIELSTÄRKE & SPRACHE</p><h2>Wähle dein Niveau</h2><p className="modal-copy">Die Schachregeln bleiben echt. Mit jedem Niveau werden Sprache und Gegner anspruchsvoller.</p><div className="level-grid">{levels.map((item,i)=><button key={item} className={`level-card ${item===level?'active':''}`} onClick={()=>{setLevel(item);setChooser(false);newGame()}}><span className="level-code">{item}</span><span className="level-name">{['Wörter & Figuren','Sätze & Alltag','Grammatik im Spiel','Strategisch sprechen'][i]}</span><small>Gegner: {['Einfach','Locker','Stark','Scharf'][i]}</small>{item===level&&<em>AKTIV</em>}</button>)}</div></section></div>}
  </main>;
}
