import { useCallback, useEffect, useState } from 'react';
import { api, setToken } from './api.js';
import { matches, resume } from './lib/quiz.js';
import Auth from './components/Auth.jsx';
import Home from './components/Home.jsx';
import Mixed from './components/Mixed.jsx';
import Backup from './components/Backup.jsx';
import Quiz from './components/Quiz.jsx';
import Result from './components/Result.jsx';

const MIXED = 'Mixed test';
const BACKUP = 'Backup';

export default function App() {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [topics, setTopics] = useState([]);
  const [page, setPage] = useState(null); // topic name, MIXED or BACKUP
  const [session, setSession] = useState(null); // a running quiz
  const [result, setResult] = useState(null); // a finished run
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const loadProgress = useCallback(() => api('/progress'), []);

  useEffect(() => {
    api('/auth/me').then((d) => setUser(d.user)).catch(() => setToken(null)).finally(() => setReady(true));
  }, []);
  useEffect(() => {
    if (!user) return;
    api('/topics').then((t) => { setTopics(t); setPage((p) => p ?? t[0]?.topic ?? MIXED); }).catch((e) => setError(e.message));
  }, [user]);

  const go = (name) => { setPage(name); setSession(null); setResult(null); setError(''); };
  const logout = () => { setToken(null); setUser(null); setTopics([]); setPage(null); setSession(null); setResult(null); };
  const begin = (next) => { setResult(null); setSession({ ...next, id: crypto.randomUUID() }); };

  async function openModule(topic, n, last) {
    setError('');
    try {
      const list = await api(`/topics/${encodeURIComponent(topic)}/modules/${n}`);
      begin({ topic, n, list, persist: true, label: `Module ${n}`, from: resume(last, list.length) });
    } catch (e) {
      setError(e.message);
    }
  }

  async function startMixed(chosen, count) {
    setError('');
    try {
      const list = await api('/mixed', { method: 'POST', body: { topics: chosen, count } });
      begin({ topic: MIXED, n: 0, list, persist: false, label: MIXED });
    } catch (e) {
      setError(e.message);
    }
  }

  if (!ready) return null;
  if (!user) return <Auth onLogin={setUser} />;

  const current = topics.find((t) => t.topic === page);
  const shown = topics.filter(({ topic }) => matches(topic, query));
  const finish = (run) => { setSession(null); setResult({ run, from: session }); };

  let body;
  if (session) body = <Quiz key={session.id} session={session} onSubmit={finish} onRestart={() => begin({ ...session, from: undefined })} />;
  else if (result) {
    const { run, from } = result;
    body = (
      <Result run={run} backLabel={from.topic === MIXED ? 'New mixed test' : `Back to ${from.topic}`}
        onBack={() => go(from.topic)}
        onRetry={(missed) => begin({ topic: from.topic, n: from.n, list: missed, persist: false, label: `Module ${from.n}, retry` })} />
    );
  } else if (page === MIXED) body = <Mixed topics={topics} onStart={startMixed} error={error} />;
  else if (page === BACKUP) body = <Backup />;
  else if (current) body = <Home topic={current.topic} modules={current.modules} loadProgress={loadProgress} onOpen={(n, last) => openModule(current.topic, n, last)} />;
  else body = <div className="panel"><h1>No questions yet</h1><p className="muted">{error || 'Run `npm run seed` in the server folder to load a question bank.'}</p></div>;

  return (
    <>
      <nav aria-label="Topics">
        <strong>Quants Quiz</strong>
        {[MIXED, BACKUP].map((name) => (
          <button key={name} aria-current={!session && !result && page === name ? 'page' : undefined} onClick={() => go(name)}>{name}</button>
        ))}
        <hr />
        <input type="search" className="search" placeholder="Search topics" aria-label="Search topics" value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && query && shown.length) { go(shown[0].topic); e.target.blur(); } }} />
        <div className="topics">
          {shown.map(({ topic }) => (
            <button key={topic} aria-current={!session && !result && page === topic ? 'page' : undefined} onClick={() => go(topic)}>{topic}</button>
          ))}
          {!shown.length && topics.length > 0 && <p className="muted">No topic matches.</p>}
        </div>
        <hr />
        <span className="who">{user.name}</span>
        <button className="logout" onClick={logout}>Log out</button>
      </nav>
      <main>
        {error && !session && page !== MIXED && <p className="error" role="alert">{error}</p>}
        {body}
      </main>
    </>
  );
}
