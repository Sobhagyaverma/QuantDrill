import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import Question from '../models/Question.js';

// Reads <dir>/questions/**/*.js, each calling addModule(topic, n, questions), and checks every module.
// Topic order follows the <script> order in <dir>/index.html when that file exists.
export function loadBank(dir) {
  const root = path.join(dir, 'questions');
  const html = fs.existsSync(path.join(dir, 'index.html')) ? fs.readFileSync(path.join(dir, 'index.html'), 'utf8') : '';
  const listed = [...html.matchAll(/src="(questions\/[^"]+\.js)"/g)].map((m) => m[1]);
  const files = fs.readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => f.split(path.sep).join('/'));
  const rank = (f) => { const i = listed.indexOf(`questions/${f}`); return i < 0 ? listed.length : i; };
  files.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b, undefined, { numeric: true }));

  const require = createRequire(import.meta.url);
  const modules = [];
  let file;
  globalThis.addModule = (topic, n, qs) => {
    const id = `${file}: ${topic} module ${n}`;
    if (!(qs.length >= 1 && qs.length <= 30)) throw new Error(`${id} has ${qs.length} questions`);
    qs.forEach((x, i) => {
      const at = `${id} Q${i + 1}`;
      if (!((x.q || x.img?.length) && x.options?.length >= 2)) throw new Error(`${at}: missing text or options`);
      if (new Set(x.options).size !== x.options.length) throw new Error(`${at}: duplicate options`);
      if (!Number.isInteger(x.answer) || x.answer < 0 || x.answer >= x.options.length) throw new Error(`${at}: bad answer`);
    });
    modules.push({ topic, n, qs });
  };
  try {
    for (file of files) require(path.join(root, file));
  } finally {
    delete globalThis.addModule;
  }
  return modules;
}

export async function seedBank(dir) {
  const modules = loadBank(dir);
  const order = new Map();
  const rows = modules.flatMap(({ topic, n, qs }) => {
    if (!order.has(topic)) order.set(topic, order.size);
    return qs.map((x, index) => ({
      topic, topicOrder: order.get(topic), module: n, index,
      q: x.q, img: x.img, options: x.options, answer: x.answer, why: x.why, note: x.note, page: x.page,
    }));
  });
  await Question.deleteMany({});
  await Question.insertMany(rows);
  return { modules: modules.length, questions: rows.length };
}
