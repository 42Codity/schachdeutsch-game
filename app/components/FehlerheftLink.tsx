'use client';

import { useEffect, useState } from 'react';
import { dueCards, loadMistakes, MISTAKES_EVENT } from '../data/mistakes';

/** Link to the Fehlerheft with the number of cards due today. */
export default function FehlerheftLink({ className = 'fehlerheft-link' }: { className?: string }) {
  const [due, setDue] = useState<number | null>(null);
  useEffect(() => {
    const refresh = () => setDue(dueCards(loadMistakes()).length);
    refresh();
    window.addEventListener(MISTAKES_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => { window.removeEventListener(MISTAKES_EVENT, refresh); window.removeEventListener('storage', refresh); };
  }, []);
  return <a className={className} href="/fehlerheft">📕 Fehlerheft{due ? <b>{due}</b> : null}</a>;
}
