import 'dotenv/config';
import mongoose from 'mongoose';
import { seedBank } from './lib/bank.js';
import { QUESTIONS_DIR } from './config.js';

await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/quantdrill');
console.log(`Seeded from ${QUESTIONS_DIR}:`, await seedBank(QUESTIONS_DIR));
await mongoose.disconnect();
