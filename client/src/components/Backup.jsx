import { useRef, useState } from 'react';
import { api } from '../api.js';

export default function Backup() {
  const [status, setStatus] = useState('');
  const file = useRef();

  async function exportProgress() {
    try {
      const data = await api('/progress/export');
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
      const name = `quants-quiz-progress-${new Date().toLocaleDateString('en-CA')}.json`;
      Object.assign(document.createElement('a'), { href: url, download: name }).click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      setStatus(`Exported ${data.progress.length} saved scores to ${name} in your downloads.`);
    } catch (e) {
      setStatus(e.message);
    }
  }

  async function importProgress(e) {
    try {
      const { updated } = await api('/progress/import', { method: 'POST', body: JSON.parse(await e.target.files[0].text()) });
      setStatus(`Imported. ${updated} saved scores updated.`);
    } catch (err) {
      setStatus(err instanceof SyntaxError ? 'That is not a quiz backup file.' : err.message);
    }
    e.target.value = '';
  }

  return (
    <div className="panel">
      <h1>Backup</h1>
      <p className="muted">Your scores are saved to your account. Export them to keep a copy, or import a copy. Importing never lowers a score.</p>
      <div className="actions setup">
        <button className="primary" onClick={exportProgress}>Export progress</button>
        <button onClick={() => file.current.click()}>Import progress</button>
        <input ref={file} type="file" accept=".json,application/json" hidden onChange={importProgress} />
      </div>
      <p role="status">{status}</p>
    </div>
  );
}
