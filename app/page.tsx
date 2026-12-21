'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, type Move, type Square } from 'chess.js';
import { quizzes, type Level, type Quiz } from './data/chessQuizzes';
import { recordAnswer, recordChessWin } from './data/progress';
import { recordMistake } from './data/mistakes';
import { chessWhy } from './data/explanations';
import ProgressPill from './components/ProgressPill';


const levels: Level[] = ['A1', 'A2', 'B1', 'B2'];
const files = ['a','b','c','d','e','f','g','h'];
const ranks = [8,7,6,5,4,3,2,1];
const icons: Record<string,string> = {
  wp:'♙', wn:'♘', wb:'♗', wr:'♖', wq:'♕', wk:'♔',
  bp:'♟', bn:'♞', bb:'♝', br:'♜', bq:'♛', bk:'♚',
};
const pieceNames: Record<string,string> = { p:'Bauer', n:'Springer', b:'Läufer', r:'Turm', q:'Dame', k:'König' };
const values: Record<string,number> = { p:1, n:3, b:3, r:5, q:9, k:100 };
const shuffled = (length:number) => {
  const order = Array.from({length},(_,index)=>index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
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
  const [answerOrder, setAnswerOrder] = useState<number[]>([]);
  const [pendingMove, setPendingMove] = useState<Move|null>(null);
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
      if (saved.wins) setWins(saved.wins);
      const learning = JSON.parse(localStorage.getItem('schachdeutsch-lessons-v1') || '{}');
      if (learning.queues) quizQueues.current = learning.queues;
      if (learning.retries) retryQueues.current = learning.retries;
      if (learning.started) quizStarted.current = learning.started;
    } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem('schachdeutsch-game', JSON.stringify({ level, wins })); } catch {}
  }, [level, wins]);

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

  function nextQuizFor(currentLevel:Level):{quiz:Quiz; newRound:boolean} {
    const retries = retryQueues.current[currentLevel];
    let index:number;
    let newRound = false;
    if (retries.length) {
      index = retries.shift()!;
    } else {
      const total = quizzes[currentLevel].length;
      quizQueues.current[currentLevel] = quizQueues.current[currentLevel].filter(item => item < total);
      if (!quizQueues.current[currentLevel].length) {
        newRound = quizStarted.current[currentLevel];
        quizStarted.current[currentLevel] = true;
        quizQueues.current[currentLevel] = shuffled(total);
      }
      index = quizQueues.current[currentLevel].shift()!;
    }
    saveLearningState();
    setActiveQuizIndex(index);
    const quiz = quizzes[currentLevel][index];
    setAnswerOrder(shuffled(quiz.answers.length));
    return { quiz, newRound };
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
      const { quiz:nextQuiz, newRound } = nextQuizFor(level);
      setQuiz(nextQuiz);
      announce(newRound ? `${level} vollständig! Neue Runde. ${nextQuiz.question}` : nextQuiz.question);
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
    recordAnswer('chess', correct, 15 + Math.min(streak,5)*2);
    if (correct) { setStreak(value => value + 1); announce('Richtig!'); }
    else {
      recordMistake({ game:'chess', level, prompt:quiz.question, answers:quiz.answers, correct:quiz.correct, note:quiz.note, why:chessWhy[quiz.question] });
      if (activeQuizIndex !== null && !retryQueues.current[level].includes(activeQuizIndex)) retryQueues.current[level].push(activeQuizIndex);
      saveLearningState();
      setStreak(0); announce('Fast. Diese Übung kommt später noch einmal.');
    }
  }

  function continueGame() {
    setQuiz(null); setAnswered(null); setPendingMove(null); setActiveQuizIndex(null);
    if (game.isGameOver()) { if (game.isCheckmate() && game.turn()==='b') { setWins(value=>value+1); recordChessWin(); } return; }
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
      <div className="game-stats"><span title="Richtige Antworten in Folge">⚡ {streak}</span><span>🏆 {wins}</span><ProgressPill /></div>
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

    {quiz&&<div className="quiz-drawer" role="dialog" aria-modal="true"><section><div className="quiz-top"><span>+{15+Math.min(streak,5)*2} XP</span><small>{level} · SPRACH-CHALLENGE</small><b>{pendingMove?.san}</b></div><h2>{quiz.question}</h2><div className="answers">{(answerOrder.length===quiz.answers.length?answerOrder:quiz.answers.map((_,index)=>index)).map((index,position)=>{const item=quiz.answers[index];return <button key={item} onClick={()=>answer(index)} disabled={answered!==null} className={answered===null?'':index===quiz.correct?'right':index===answered?'wrong':''}><i>{String.fromCharCode(65+position)}</i>{item}<span>{answered!==null&&index===quiz.correct?'✓':''}</span></button>;})}</div>{answered!==null&&<div className="quiz-result"><p>{answered!==quiz.correct&&chessWhy[quiz.question]?.[quiz.answers[answered]]&&<span className="why">Warum nicht „{quiz.answers[answered]}“? {chessWhy[quiz.question][quiz.answers[answered]]}</span>}<b>{answered===quiz.correct?'Richtig! Serie verlängert.':'Gute Übung!'}</b> {quiz.note}</p><button onClick={continueGame}>Gegner ziehen lassen →</button></div>}</section></div>}

    {chooser&&<div className="modal-backdrop" role="dialog" aria-modal="true"><section className="level-modal"><button className="close" onClick={()=>setChooser(false)}>×</button><p className="eyebrow">SPIELSTÄRKE & SPRACHE</p><h2>Wähle dein Niveau</h2><p className="modal-copy">Die Schachregeln bleiben echt. Mit jedem Niveau werden Sprache und Gegner anspruchsvoller.</p><div className="level-grid">{levels.map((item,i)=><button key={item} className={`level-card ${item===level?'active':''}`} onClick={()=>{setLevel(item);setChooser(false);newGame()}}><span className="level-code">{item}</span><span className="level-name">{['Wörter & Figuren','Sätze & Alltag','Grammatik im Spiel','Strategisch sprechen'][i]}</span><small>Gegner: {['Einfach','Locker','Stark','Scharf'][i]}</small>{item===level&&<em>AKTIV</em>}</button>)}</div></section></div>}
  </main>;
}
