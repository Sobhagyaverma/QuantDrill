// Dev-only: runs the API against a throwaway in-memory MongoDB seeded from QUESTIONS_DIR (data is lost on exit).
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { seedBank } from './lib/bank.js';
import { QUESTIONS_DIR } from './config.js';

const uri = (await MongoMemoryServer.create()).getUri('quantdrill');
await mongoose.connect(uri);
console.log('Seeded:', await seedBank(QUESTIONS_DIR));
await mongoose.disconnect();
process.env.MONGODB_URI = uri;
await import('./index.js');
