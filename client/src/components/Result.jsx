import { answered, clock, correct } from '../lib/quiz.js';

export default function Result({ run, backLabel, onBack, onRetry }) {
  const missed = run.list.filter((q, k) => run.picked[k] !== q.answer);
  return (
    <div className="panel result">
      <div className="ring" style={{ '--score': `${(correct(run) / run.list.length) * 100}%` }}>
        <h1>{correct(run)}</h1>
        <p className="muted">of {run.list.length}</p>
      </div>
      <p className="muted">Answered {answered(run)} of {run.list.length} in {clock(run.total)}</p>
      <div className="actions setup">
        {missed.length > 0 && <button className="primary" onClick={() => onRetry(missed)}>Retry {missed.length} missed</button>}
        <button onClick={onBack}>{backLabel}</button>
      </div>
    </div>
  );
}
