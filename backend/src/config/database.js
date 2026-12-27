import mongoose from 'mongoose';
import { User } from '../models/user.model.js';

/** Connect to MongoDB and finish creating the unique email index before accepting requests. */
export async function connectDatabase(uri) {
  await mongoose.connect(uri);
  await User.init();
}

/** Report whether the default Mongoose connection can serve requests. */
export function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}
