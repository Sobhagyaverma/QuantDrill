import 'dotenv/config';
import mongoose from 'mongoose';
import { seedBank } from './lib/bank.js';
import { seedImages } from './lib/images.js';
import Image from './models/Image.js';
import { QUESTIONS_DIR } from './config.js';

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quantdrill');
// A deploy seeds the sample bank; never let that overwrite a bank that was uploaded by hand.
if (!process.env.QUESTIONS_DIR && (await Image.exists({}))) {
  console.log('Keeping the uploaded question bank.');
} else {
  console.log(`Seeded from ${QUESTIONS_DIR}:`, await seedBank(QUESTIONS_DIR));
  console.log('Pictures:', await seedImages(QUESTIONS_DIR));
}
await mongoose.disconnect();
