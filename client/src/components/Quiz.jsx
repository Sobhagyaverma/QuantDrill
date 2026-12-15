import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { answered, clock, state, tick } from '../lib/quiz.js';
import Tex from './Tex.jsx';

const isPage = (src) => src.includes('/page-');

function Picture({ src }) {
  const [width, setWidth] = useState();
  // Book pictures are rendered a little smaller than their native size.
  return (
    <img className="shot" src={`/${src}`} width={width} alt={isPage(src) ? 'Chart page from the book' : 'Question as printed in the book'}
      onLoad={(e) => setWidth(e.target.naturalWidth * 0.76)} />
  );
}

// `session.persist` is true only for a whole saved module; retries and mixed tests are not saved.
export default function Quiz({ session, onSubmit, onRestart }) {
  const { topic, n, list, persist, label } = session;
  const [run, setRun] = useState(() => ({
    list, i: 0, picked: Array(list.length).fill(null), times: list.map(() => 0), total: 0, paused: false, ...session.from,
  }));
  const [saveError, setSaveError] = useState('');
  const latest = useRef(run);
  useEffect(() => { latest.current = run; });
  const nextRef = useRef();
  const submitRef = useRef();

  const { i, picked, paused } = run;
  const q = list[i];
  const done = answered(run) === list.length;
  const change = (patch) => setRun((r) => ({ ...r, ...patch }));

  useEffect(() => {
    let before = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      const ms = now - before; // taken now: the updater below runs later, after `before` changes
      before = now;
      setRun((r) => tick(r, ms));
    }, 200);
    return () => clearInterval(id);
  }, []);

  const save = useCallback(() => {
    const { picked, times, total, i } = latest.current;
    if (!persist || !picked.some((p) => p !== null)) return;
    api(`/progress/${encodeURIComponent(topic)}/${n}`, { method: 'PUT', body: { picked, times, total, i } })
      .then(() => setSaveError(''), (e) => setSaveError(`Progress was not saved: ${e.message}`));
  }, [persist, topic, n]);
  // Saved on every answer, move and pause, and when leaving the quiz.
  useEffect(save, [save, picked, i, paused]);
  useEffect(() => save, [save]);

  useEffect(() => { if (picked[i] !== null) (nextRef.current?.disabled ? submitRef : nextRef).current?.focus(); }, [picked, i]);

  const pick = (k) => change({ picked: picked.map((p, j) => (j === i ? k : p)) });

  function submit() {
    const left = list.length - answered(run);
    if (!left || confirm(`${left} questions are unanswered. Submit anyway?`)) onSubmit(latest.current);
  }

  async function retake() {
    if (answered(run) && !confirm('Start this set again?')) return;
    // Forget the saved answers so leaving now doesn't bring them back; the score stays until you answer again.
    if (persist) await api(`/progress/${encodeURIComponent(topic)}/${n}/reset`, { method: 'POST' }).catch(() => {});
    onRestart();
  }

  return (
    <div className="quiz">
      <section className="panel question">
        <header style={{ '--done': `${(answered(run) / list.length) * 100}%` }}>
          <h2>Question {i + 1}</h2>
          <span className="muted">{label}{q.page ? `, book PDF page ${q.page}` : ''}</span>
        </header>
        <div className="ask">
          <div>
            {paused ? <p className="muted">Paused. Resume to see the question.</p> : (
              <>
                {q.note && <Tex as="p" className="note muted" text={q.note} />}
                {(q.img ?? []).filter((s) => !isPage(s)).map((s) => <Picture key={s} src={s} />)}
                {q.q && <Tex as="p" className="text" text={q.q} />}
              </>
            )}
          </div>
          <b className="qtime" role="timer" aria-label="Time on this question">{clock(run.times[i])}</b>
        </div>
        {!paused && (
          <>
            <div className={q.img?.length ? 'letters' : undefined} style={q.img?.length ? undefined : { display: 'contents' }}>
              {q.options.map((text, k) => {
                const cls = picked[i] === null ? '' : k === q.answer ? ' right' : k === picked[i] ? ' wrong' : '';
                return (
                  <button key={k} className={`option${cls}`} disabled={picked[i] !== null} onClick={() => pick(k)}>
                    <Tex text={text} />
                    {cls === ' right' && <span className="muted">Correct answer</span>}
                    {cls === ' wrong' && <span className="muted">Your answer</span>}
                  </button>
                );
              })}
            </div>
            {picked[i] !== null && q.why && <Tex as="p" className="note" text={q.why} />}
            {(q.img ?? []).filter(isPage).map((s) => <Picture key={s} src={s} />)}
          </>
        )}
        <div className="turn">
          <div className="edge back"><button disabled={i === 0} onClick={() => change({ i: i - 1 })}>Previous</button></div>
          <div className="edge ahead"><button ref={nextRef} disabled={i === list.length - 1} onClick={() => change({ i: i + 1 })}>Next</button></div>
        </div>
        <div className="actions">
          <button ref={submitRef} className={done ? 'end primary' : 'end'} onClick={submit}>Submit</button>
        </div>
        {saveError && <p className="error" role="alert">{saveError}</p>}
      </section>

      <aside>
        <div className="panel">
          <h2>Time elapsed</h2>
          <div className="clocks"><div><b>{clock(run.total)}</b><span className="muted">Module</span></div></div>
          <div className="pair">
            <button onClick={retake}>Retake test</button>
            <button disabled={done} onClick={() => change({ paused: !paused })}>{paused ? 'Resume test' : 'Pause test'}</button>
          </div>
        </div>
        <div className="panel">
          <h2>Question palette</h2>
          <div className="palette">
            {list.map((_, k) => {
              const s = state(run, k);
              return (
                <button key={k} className={s} aria-current={k === i ? 'step' : undefined} onClick={() => change({ i: k })}
                  aria-label={`Question ${k + 1}, ${s === 'right' ? 'correct' : s ? 'incorrect' : 'unanswered'}`}>{k + 1}</button>
              );
            })}
          </div>
          <div className="legend muted">
            {[['Correct', 'var(--green)'], ['Incorrect', 'var(--red)'], ['Current', 'var(--blue)'], ['Unanswered', 'var(--line)']].map(([name, c]) => (
              <span key={name} style={{ '--c': c }}>{name}</span>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
