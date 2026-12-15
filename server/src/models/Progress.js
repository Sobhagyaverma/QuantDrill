import mongoose from 'mongoose';

// `last` holds the latest run (so an unfinished module can resume); `best` never goes down.
const progressSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: String, required: true },
  module: { type: Number, required: true },
  best: { type: Number, default: 0 },
  last: {
    score: Number,
    done: Number,
    picked: [Number], // null = unanswered
    times: [Number],
    total: Number,
    i: Number,
  },
}, { timestamps: true });
progressSchema.index({ user: 1, topic: 1, module: 1 }, { unique: true });

export default mongoose.model('Progress', progressSchema);
