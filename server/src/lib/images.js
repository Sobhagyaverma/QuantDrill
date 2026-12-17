import fs from 'node:fs';
import path from 'node:path';
import Image from '../models/Image.js';

// Copies every picture under <dir>/questions into the database, replacing what was there.
export async function seedImages(dir) {
  const files = fs.readdirSync(path.join(dir, 'questions'), { recursive: true }).filter((f) => /\.(png|jpe?g|webp|gif)$/i.test(f));
  await Image.deleteMany({});
  for (let i = 0; i < files.length; i += 100) {
    await Image.insertMany(files.slice(i, i + 100).map((f) => ({
      _id: `questions/${f.split(path.sep).join('/')}`,
      data: fs.readFileSync(path.join(dir, 'questions', f)),
    })));
  }
  return files.length;
}
