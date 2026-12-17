// Pure helpers for a quiz run: { list, picked (null = unanswered), times, total, i, paused }.
export const answered = (run) => run.picked.filter((p) => p !== null).length;
export const correct = (run) => run.list.filter((q, k) => run.picked[k] === q.answer).length;
export const state = (run, k) => (run.picked[k] === null ? '' : run.picked[k] === run.list[k].answer ? 'right' : 'wrong');
export const clock = (ms) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`;

// The answers, times and place of an unfinished module, or null to start it fresh.
export function resume(saved, length) {
  if (!saved?.picked?.length || saved.done >= length || saved.picked.length > length) return null;
  const fill = (a, d) => Array.from({ length }, (_, k) => a?.[k] ?? d);
  return { picked: fill(saved.picked, null), times: fill(saved.times, 0), total: saved.total ?? 0, i: saved.i ?? 0 };
}

// Adds elapsed time. The question clock stops on answer; the module clock once all are answered.
export function tick(run, ms) {
  if (run.paused || answered(run) === run.picked.length) return run;
  return {
    ...run,
    total: run.total + ms,
    times: run.picked[run.i] === null ? run.times.map((t, k) => (k === run.i ? t + ms : t)) : run.times,
  };
}

// Topic search ignores case and punctuation, so "hcf" finds "H.C.F. and L.C.M.".
const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
export const matches = (name, query) => plain(name).includes(plain(query));
