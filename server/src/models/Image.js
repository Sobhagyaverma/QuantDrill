import mongoose from 'mongoose';

// Question pictures, keyed by the path used in `img`, so a host can serve them without the files being in git.
export default mongoose.model('Image', new mongoose.Schema({ _id: String, data: Buffer }, { versionKey: false }));
