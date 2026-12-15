import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  topic: { type: String, required: true },
  topicOrder: { type: Number, default: 0 },
  module: { type: Number, required: true },
  index: { type: Number, required: true },
  q: String,
  img: [String],
  options: [String],
  answer: { type: Number, required: true },
  why: String,
  note: String,
  page: Number,
});
questionSchema.index({ topic: 1, module: 1, index: 1 }, { unique: true });

export default mongoose.model('Question', questionSchema);
