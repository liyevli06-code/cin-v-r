import { useState } from 'react';
import { buildQuiz } from '../../data/quiz.js';
import ToolPage from '../common/ToolPage.jsx';
import './KnowledgeTest.css';

export default function KnowledgeTest() {
  const [quiz, setQuiz] = useState(() => buildQuiz());
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState(0);
  const [wrong, setWrong] = useState([]);
  const [done, setDone] = useState(false);
  const q = quiz[i];

  const pick = (k) => {
    if (picked !== null) return;
    setPicked(k);
    if (k === q.correct) setScore((s) => s + 1);
    else setWrong((w) => [...w, { q: q.q, yours: q.options[k], right: q.options[q.correct], explain: q.explain }]);
  };
  const next = () => {
    if (i + 1 >= quiz.length) return setDone(true);
    setI(i + 1);
    setPicked(null);
  };
  const restart = () => { setQuiz(buildQuiz()); setI(0); setPicked(null); setScore(0); setWrong([]); setDone(false); };
  const pct = Math.round((score / quiz.length) * 100);

  return (
    <ToolPage title="Knowledge Test" phase="Mərhələ 5 · Öyrənmə" description={`${quiz.length} sualdan ibarət test. Hər sualdan sonra düzgün cavabın izahı göstərilir. Hər başlanğıcda suallar və variantlar qarışdırılır.`}>
      {!done ? (
        <div className="card kt">
          <div className="muted">Sual {i + 1} / {quiz.length} · Xal: {score}</div>
          <div className="kt-bar" role="progressbar" aria-valuemin={0} aria-valuemax={quiz.length} aria-valuenow={i}><span style={{ width: `${(i / quiz.length) * 100}%` }} /></div>
          <h2 className="kt-q">{q.q}</h2>
          <div className="kt-opts" role="radiogroup" aria-label="Variantlar">
            {q.options.map((o, k) => (
              <button key={o} role="radio" aria-checked={picked === k} className={`kt-opt ${picked !== null ? (k === q.correct ? 'right' : k === picked ? 'wrong' : '') : ''}`} onClick={() => pick(k)} disabled={picked !== null && k !== picked && k !== q.correct}>{o}</button>
            ))}
          </div>
          {picked !== null && (
            <div className={`notice ${picked === q.correct ? 'ok' : 'error'}`} style={{ marginTop: 16 }} role="status"><div><b>{picked === q.correct ? 'Düzgündür!' : 'Səhvdir.'}</b> {q.explain}</div></div>
          )}
          <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={next} disabled={picked === null}>{i + 1 >= quiz.length ? 'Nəticəyə bax' : 'Növbəti sual'}</button>
        </div>
      ) : (
        <div className="card kt">
          <div className="card-title">Nəticə</div>
          <div className="kt-score">{score} / {quiz.length} <span className="muted">({pct}%)</span></div>
          <p>{pct >= 80 ? 'Əla! Mövzunu yaxşı bilirsiniz.' : pct >= 50 ? 'Yaxşı nəticədir. Səhv cavabları nəzərdən keçirin.' : 'Learning Mode bölməsində dərsləri təkrar edib yenidən cəhd edin.'}</p>
          {wrong.length > 0 && (
            <div style={{ display: 'grid', gap: 10, margin: '14px 0' }}>
              <div className="card-title">Səhv cavablar</div>
              {wrong.map((w) => <div key={w.q} className="notice error"><div><b>{w.q}</b><div>Sizin cavab: {w.yours}</div><div>Düzgün cavab: {w.right}</div><div className="muted" style={{ marginTop: 4 }}>{w.explain}</div></div></div>)}
            </div>
          )}
          <button className="btn btn-primary" onClick={restart}>Yenidən başla</button>
        </div>
      )}
    </ToolPage>
  );
}
