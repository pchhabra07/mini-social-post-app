import mongoose from 'mongoose';
import { limits } from '../config/limits.js';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, trim: true, maxlength: limits.username },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      select: false,
    },
    passwordHash: { type: String, required: true, select: false },
  },
  { timestamps: true, collection: 'users' },
);

export const User = mongoose.model('User', userSchema);
