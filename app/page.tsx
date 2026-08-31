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
const quizzes: Record<Level,Quiz[]> = {
  A1: [
    { question:'Was bedeutet „der Springer“?', answers:['The knight','The bishop','The pawn'], correct:0, note:'Der Springer bewegt sich in einer L-Form.' },
    { question:'Wie heißt „to move“ auf Deutsch?', answers:['schlagen','ziehen','verlieren'], correct:1, note:'Eine Figur ziehen = to move a piece.' },
    { question:'Welche Figur ist „die Dame“?', answers:['♔','♕','♖'], correct:1, note:'Die Dame ist die stärkste Figur.' },
  ],
  A2: [
    { question:'Ergänze: Du ___ den Bauern schlagen.', answers:['kannst','können','kann'], correct:0, note:'Mit „du“ heißt es: du kannst.' },
    { question:'Was bedeutet „Danach ziehe ich den Turm“?', answers:['Before that I move','Then I move','Never move'], correct:1, note:'„Danach“ verbindet Handlungen in einer Reihenfolge.' },
    { question:'Wohin stellst du die Figur?', answers:['Auf das Feld','Auf dem Feld','Mit das Feld'], correct:0, note:'Richtung: auf + Akkusativ.' },
  ],
  B1: [
    { question:'Ergänze: Ich rochiere, weil mein König sicherer ___.', answers:['ist','sein','sind'], correct:0, note:'Im weil-Satz steht das Verb am Ende.' },
    { question:'Obwohl der Bauer bedroht ist, ___ er vor.', answers:['rückt','vor rückt','rücken'], correct:0, note:'Im Hauptsatz steht das konjugierte Verb an Position zwei.' },
    { question:'Wenn die Linie frei ist, ___ ich den Turm.', answers:['ziehe','ich ziehe','gezogen'], correct:0, note:'Nach dem Nebensatz folgt direkt das Verb.' },
  ],
  B2: [
    { question:'Welcher Satz gibt einen höflichen Rat?', answers:['Du musst ziehen.','Ich würde den Läufer entwickeln.','Zieh endlich!'], correct:1, note:'Konjunktiv II macht Ratschläge höflicher.' },
    { question:'Wähle das korrekte Passiv.', answers:['Der Bauer wird geschlagen.','Der Bauer schlägt worden.','Der Bauer wird schlagen.'], correct:0, note:'Passiv: werden + Partizip II.' },
    { question:'Der Turm, ___ Linie offen ist, greift an.', answers:['dessen','dem','den'], correct:0, note:'„Dessen“ ist ein Relativpronomen im Genitiv.' },
  ],
};

export default function Home() {
  const gameRef = useRef(new Chess());
  const [position, setPosition] = useState(gameRef.current.fen());
  const [selected, setSelected] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [lastMove, setLastMove] = useState<{from:Square;to:Square}|null>(null);
  const [level, setLevel] = useState<Level>('A1');
  const [chooser, setChooser] = useState(false);
  const [quiz, setQuiz] = useState<Quiz|null>(null);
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
      const bank = quizzes[level];
      setQuiz(bank[(history.length / 2) % bank.length | 0]);
      announce(`${pieceNames[move.piece]} nach ${move.to}.`);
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
    else { setStreak(0); announce('Fast. Versuch es beim nächsten Zug.'); }
  }

  function continueGame() {
    setQuiz(null); setAnswered(null); setPendingMove(null);
    if (game.isGameOver()) { if (game.isCheckmate() && game.turn()==='b') setWins(value=>value+1); return; }
    setThinking(true);
    window.setTimeout(() => {
      const moves = game.moves({ verbose:true }) as Move[];
      if (!moves.length) { setThinking(false); return; }
      const noise = level==='A1'?7:level==='A2'?4:level==='B1'?2:1;
      const ranked = moves.map(move => ({ move, score:(move.captured?values[move.captured]*10:0)+(move.san.includes('+')?4:0)+Math.random()*noise })).sort((a,b)=>b.score-a.score);
      const reply = game.move(ranked[0].move);
      setLastMove({from:reply.from,to:reply.to}); setPosition(game.fen()); setThinking(false);
      announce(`${pieceNames[reply.piece]} nach ${reply.to}.`);
    }, 650);
  }

  function newGame() {
    game.reset(); setPosition(game.fen()); setSelected(null); setLegalTargets([]); setLastMove(null); setQuiz(null); setAnswered(null); setPendingMove(null); setThinking(false); setStreak(0);
  }

  function undo() {
    if (thinking || quiz) return;
    game.undo(); game.undo(); setPosition(game.fen()); setLastMove(null); setSelected(null); setLegalTargets([]);
  }

  return <main className="real-game">
    <nav className="chess-nav">
      <a className="brand" href="#"><span className="brand-mark">♞</span><span>SCHACH<span className="brand-accent">DEUTSCH</span></span></a>
      <button className="level-pill" onClick={()=>setChooser(true)}><span>NIVEAU</span><b>{level}</b><i>⌄</i></button>
      <div className="game-stats"><span>🔥 {streak}</span><span>🏆 {wins}</span><strong>{xp} XP</strong></div>
    </nav>

    <section className="match-layout">
      <aside className="match-panel left-panel">
        <p className="eyebrow">LIVE-PARTIE · {level}</p>
        <h1>Spielend<br/><em>Deutsch</em> lernen.</h1>
        <p className="intro">Jeder legale Zug startet eine kurze Sprach-Challenge. Baue deine Serie auf und besiege den Deutsch-Champion.</p>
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
        <div className="move-list">{history.length===0?<div className="empty-moves"><span>♟</span><p>Wähle eine weiße Figur. Leuchtende Punkte zeigen alle legalen Züge.</p></div>:Array.from({length:Math.ceil(history.length/2)},(_,i)=><div className="move-row" key={i}><small>{i+1}.</small><span>{history[i*2]?.san}</span><span>{history[i*2+1]?.san||'…'}</span></div>)}</div>
        <div className="daily-card"><small>TAGESZIEL</small><div><b>{Math.min(5,Math.ceil(history.length/2))} / 5</b><span>Züge spielen</span></div><div className="daily-track"><i style={{width:`${Math.min(100,Math.ceil(history.length/2)*20)}%`}}/></div></div>
      </aside>
    </section>

    {quiz&&<div className="quiz-drawer" role="dialog" aria-modal="true"><section><div className="quiz-top"><span>+{15+Math.min(streak,5)*2} XP</span><small>{level} · SPRACH-CHALLENGE</small><b>{pendingMove?.san}</b></div><h2>{quiz.question}</h2><div className="answers">{quiz.answers.map((item,index)=><button key={item} onClick={()=>answer(index)} disabled={answered!==null} className={answered===null?'':index===quiz.correct?'right':index===answered?'wrong':''}><i>{String.fromCharCode(65+index)}</i>{item}<span>{answered!==null&&index===quiz.correct?'✓':''}</span></button>)}</div>{answered!==null&&<div className="quiz-result"><p><b>{answered===quiz.correct?'Richtig! Serie verlängert.':'Gute Übung!'}</b> {quiz.note}</p><button onClick={continueGame}>Gegner ziehen lassen →</button></div>}</section></div>}

    {chooser&&<div className="modal-backdrop" role="dialog" aria-modal="true"><section className="level-modal"><button className="close" onClick={()=>setChooser(false)}>×</button><p className="eyebrow">SPIELSTÄRKE & SPRACHE</p><h2>Wähle dein Niveau</h2><p className="modal-copy">Die Schachregeln bleiben echt. Mit jedem Niveau werden Sprache und Gegner anspruchsvoller.</p><div className="level-grid">{levels.map((item,i)=><button key={item} className={`level-card ${item===level?'active':''}`} onClick={()=>{setLevel(item);setChooser(false);newGame()}}><span className="level-code">{item}</span><span className="level-name">{['Wörter & Figuren','Sätze & Alltag','Grammatik im Spiel','Strategisch sprechen'][i]}</span><small>Gegner: {['Einfach','Locker','Stark','Scharf'][i]}</small>{item===level&&<em>AKTIV</em>}</button>)}</div></section></div>}
  </main>;
}
