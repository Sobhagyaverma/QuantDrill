import 'dotenv/config';
import mongoose from 'mongoose';
import { app } from './app.js';

const { MONGODB_URI = 'mongodb://127.0.0.1:27017/quantdrill', PORT = 4000 } = process.env;
await mongoose.connect(MONGODB_URI);
app.listen(PORT, () => console.log(`API on :${PORT}`));
