import mongoose from 'mongoose';
import { limits } from '../config/limits.js';

const { Schema } = mongoose;

// Embed usernames so the public feed never needs a separate lookup per author.
const identitySchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true },
    username: { type: String, required: true },
  },
  { _id: false },
);

const commentSchema = new Schema({
  author: { type: identitySchema, required: true },
  text: { type: String, required: true, maxlength: limits.comment },
  createdAt: { type: Date, default: Date.now },
});

const postSchema = new Schema(
  {
    author: { type: identitySchema, required: true },
    text: { type: String, default: '', maxlength: limits.text },
    image: { type: String, default: '' },
    likes: { type: [identitySchema], default: [] },
    comments: { type: [commentSchema], default: [] },
  },
  { timestamps: true, collection: 'posts' },
);

/** Read one extra record to decide whether the feed should offer another page. */
postSchema.statics.feedPage = async function feedPage({ cursor, limit }) {
  const filter = cursor ? { _id: { $lt: cursor } } : {};
  const posts = await this.find(filter)
    .sort({ _id: -1 })
    .limit(limit + 1)
    .lean();
  const hasMore = posts.length > limit;
  if (hasMore) posts.pop();
  return { posts, nextCursor: hasMore ? String(posts.at(-1)._id) : null };
};

/** Apply the requested like state atomically, allowing retries even at capacity. */
postSchema.statics.setLike = function setLike(id, author, liked) {
  const filter = { _id: id };
  if (liked) {
    filter.$or = [
      { 'likes.userId': author.userId },
      { $expr: { $lt: [{ $size: '$likes' }, limits.likes] } },
    ];
  }
  const update = liked
    ? { $addToSet: { likes: author } }
    : { $pull: { likes: { userId: author.userId } } };
  return this.findOneAndUpdate(filter, update, { new: true }).lean();
};

/** Append a comment and enforce the capacity check in the same MongoDB operation. */
postSchema.statics.addComment = function addComment(id, author, text) {
  return this.findOneAndUpdate(
    { _id: id, $expr: { $lt: [{ $size: '$comments' }, limits.comments] } },
    { $push: { comments: { author, text, createdAt: new Date() } } },
    { new: true, runValidators: true },
  ).lean();
};

export const Post = mongoose.model('Post', postSchema);
