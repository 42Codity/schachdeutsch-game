import ProgressPill from '../components/ProgressPill';
import FehlerheftLink from '../components/FehlerheftLink';

const games = [
  {href:'/', icon:'♞', name:'SchachDeutsch', tag:'THINK & LEARN', copy:'Play real chess; every move unlocks a German challenge.', color:'green'},
  {href:'/blitz', icon:'⚡', name:'WortBlitz', tag:'60-SECOND SPRINT', copy:'Rapid vocabulary and grammar with combos and time boosts.', color:'yellow'},
  {href:'/games/bild', icon:'🦊', name:'BildJagd', tag:'VISUAL MATCHING', copy:'Connect vivid pictures to German words before time escapes.', color:'pink'},
  {href:'/games/fall', icon:'☄️', name:'WortFall', tag:'ARCADE REFLEXES', copy:'Catch the correct falling German word and protect your lives.', color:'blue'},
  {href:'/games/satz', icon:'🧩', name:'SatzMeister', tag:'WORD PUZZLES', copy:'Snap words into natural German sentences and build fluency.', color:'orange'},
];

export default function GamesHub() {
  return <main className="arcade-hub">
    <nav className="arcade-nav"><a className="brand" href="/"><span className="brand-mark">♞</span><span>SCHACH<span className="brand-accent">DEUTSCH</span></span></a><span>5 GAMES · A1—B2</span><ProgressPill /></nav>
    <header><p>DEUTSCH ARCADE</p><h1>Choose your<br/><em>next obsession.</em></h1><span>Five different ways to turn German practice into play.</span><FehlerheftLink /></header>
    <section className="arcade-grid">{games.map((game,index)=><a href={game.href} className={`arcade-tile ${game.color}`} key={game.name}>
      <small>0{index+1} · {game.tag}</small><div className="tile-icon">{game.icon}</div><h2>{game.name}</h2><p>{game.copy}</p><b>PLAY NOW <i>→</i></b>
    </a>)}</section>
  </main>;
}
