import { useState } from 'react';

const PREFS = 'mixed-prefs'; // only the form's last choices; scores of mixed tests are not saved

export default function Mixed({ topics, onStart, error }) {
  const saved = JSON.parse(localStorage.getItem(PREFS) ?? '{}');
  const [count, setCount] = useState(saved.count ?? 30);
  const [picked, setPicked] = useState(() => new Set(saved.topics ?? topics.map((t) => t.topic)));
  const valid = picked.size > 0 && Number.isInteger(count) && count >= 1 && count <= 200;
  const toggle = (t) => setPicked((s) => { const n = new Set(s); if (!n.delete(t)) n.add(t); return n; });

  function start() {
    const chosen = topics.map((t) => t.topic).filter((t) => picked.has(t));
    localStorage.setItem(PREFS, JSON.stringify({ count, topics: chosen }));
    onStart(chosen, count);
  }

  return (
    <div className="panel">
      <h1>Mixed test</h1>
      <p className="muted">Random questions from the topics you tick, taken evenly across them. Scores here are not saved.</p>
      <div className="actions setup">
        <label>Questions{' '}
          <input type="number" min={1} max={200} value={Number.isNaN(count) ? '' : count} onChange={(e) => setCount(e.target.valueAsNumber)} />
        </label>
        <button onClick={() => setPicked(new Set(topics.map((t) => t.topic)))}>Tick all</button>
        <button onClick={() => setPicked(new Set())}>Untick all</button>
        <button className="primary end" disabled={!valid} onClick={start}>Start test</button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="picks">
        {topics.map(({ topic }) => (
          <label key={topic}><input type="checkbox" checked={picked.has(topic)} onChange={() => toggle(topic)} /><span>{topic}</span></label>
        ))}
      </div>
    </div>
  );
}
