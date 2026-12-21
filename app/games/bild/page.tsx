'use client';
import { useEffect, useMemo, useState } from 'react';
import { recordAnswer } from '../../data/progress';
import { recordMistake, vocabularyMistake } from '../../data/mistakes';
import ProgressPill from '../../components/ProgressPill';
import { levels, shuffle, words, type Level } from '../../data/words';
type Item={word:string;english:string;emoji:string};
const bank:Record<Level,Item[]>=Object.fromEntries(levels.map(l=>[l,words[l].filter(w=>w.emoji).map(w=>({word:w.de,english:w.en,emoji:w.emoji!}))])) as Record<Level,Item[]>;
export default function BildJagd(){
 const [level,setLevel]=useState<Level>('A1'),[playing,setPlaying]=useState(false),[time,setTime]=useState(45),[score,setScore]=useState(0),[streak,setStreak]=useState(0),[index,setIndex]=useState(0),[order,setOrder]=useState<number[]>([]),[picked,setPicked]=useState<string|null>(null);
 const item=bank[level][order[index]??0]; const choices=useMemo(()=>shuffle([item.emoji,...shuffle(bank[level].filter(other=>other.emoji!==item.emoji)).slice(0,3).map(other=>other.emoji)]),[item,level]);
 useEffect(()=>{if(!playing)return;const id=setInterval(()=>setTime(t=>{if(t<=1){setPlaying(false);return 0}return t-1}),1000);return()=>clearInterval(id)},[playing]);
 function start(){setOrder(shuffle(bank[level].map((_,i)=>i)));setIndex(0);setTime(45);setScore(0);setStreak(0);setPicked(null);setPlaying(true)}
 function choose(choice:string){if(picked)return;setPicked(choice);const right=choice===item.emoji;recordAnswer('bild',right,5);if(!right){const word=words[level].find(w=>w.de===item.word);if(word)recordMistake(vocabularyMistake('bild',level,word))}if(right){setScore(s=>s+100+streak*20);setStreak(s=>s+1)}else setStreak(0);setTimeout(()=>{setPicked(null);if(index+1>=order.length){setOrder(shuffle(bank[level].map((_,i)=>i)));setIndex(0)}else setIndex(i=>i+1)},600)}
 return <main className="picture-game"><nav className="mini-nav"><a href="/games">← ALL GAMES</a><b>🦊 BILDJAGD</b><span>{level} · {score} PTS</span><ProgressPill /></nav>
 {!playing?<section className="picture-intro"><div className="picture-mosaic"><i>🦊</i><i>🍎</i><i>🚲</i><i>🌍</i></div><p>VISUAL GERMAN</p><h1>See it.<br/><em>Say it.</em></h1><span>Match German words with bold pictures. Fast eyes build fast recall.</span><div className="mini-levels">{levels.map(l=><button className={l===level?'active':''} onClick={()=>setLevel(l)} key={l}>{l}</button>)}</div><button className="pink-start" onClick={start}>START THE HUNT →</button>{time===0&&<strong>Last score: {score}</strong>}</section>:
 <section className="picture-round"><header><span>🔥 {streak} STREAK</span><div><b>{time}</b><small>SECONDS</small></div><span>{score} POINTS</span></header><article><small>FIND THE PICTURE</small><h2>{item.word}</h2><p>{item.english}</p><div className="picture-choices">{choices.map(c=><button key={c} onClick={()=>choose(c)} className={picked?c===item.emoji?'right':c===picked?'wrong':'':''}>{c}</button>)}</div></article></section>}
 </main>}
