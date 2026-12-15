import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The folder that contains `questions/`. Defaults to the bundled sample bank.
export const QUESTIONS_DIR = path.resolve(
  process.env.QUESTIONS_DIR || path.join(path.dirname(fileURLToPath(import.meta.url)), '../data/sample'),
);
