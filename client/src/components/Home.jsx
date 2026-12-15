import { useEffect, useState } from 'react';

// A topic's modules with the latest and best score of each.
export default function Home({ topic, modules, loadProgress, onOpen }) {
  const [rows, setRows] = useState(null);
  useEffect(() => { loadProgress().then(setRows).catch(() => setRows([])); }, [loadProgress]);

  const byModule = new Map((rows ?? []).filter((p) => p.topic === topic).map((p) => [p.n, p]));
  const finished = modules.filter((m) => byModule.get(m.n)?.last?.done === m.count).length;

  return (
    <div className="panel">
      <div className="head">
        <div>
          <h1>{topic}</h1>
          <p className="muted">{modules.reduce((s, m) => s + m.count, 0)} questions in {modules.length} modules</p>
        </div>
        <div className="progress">
          <p className="muted">Modules finished</p>
          <p><b>{finished}</b><span className="muted"> / {modules.length}</span></p>
          <progress max={modules.length} value={finished} aria-label="Modules finished" />
        </div>
      </div>
      <div className="table">
        <div className="row th">{['', 'Module', 'Score', 'Best', ''].map((t, k) => <span key={k}>{t}</span>)}</div>
        {modules.map(({ n, count }) => {
          const p = byModule.get(n);
          const done = p?.last?.done === count;
          return (
            <button key={n} className="row" onClick={() => onOpen(n, p?.last)}>
              <span className={done ? 'check done' : 'check'} aria-label={done ? 'Finished' : 'Not finished'}>{done ? '✓' : ''}</span>
              <span>Module {n}{p?.last && !done && <span className="muted">, {p.last.done} answered</span>}</span>
              <span>{p?.last ? p.last.score : '–'}/{count}</span>
              <span>{p ? `${p.best}/${count}` : '–'}</span>
              <span className="arrow" aria-hidden="true">›</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
