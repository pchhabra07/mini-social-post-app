import { Post } from '../models/post.model.js';
import { InputError } from '../utils/inputError.js';
import {
  postInput,
  commentInput,
  pageInput,
  postId,
  likeInput,
} from '../validators/post.validator.js';

/** Distinguish missing posts from full reaction or comment lists after a conditional update. */
async function requireUpdatedPost(post, id, activity) {
  if (post) return post;
  if (!(await Post.exists({ _id: id }))) throw new InputError('Post not found.', 404);
  throw new InputError('This demo post has reached its ' + activity + ' limit.', 409);
}

/** Serve a public page of posts, ordered by descending MongoDB ID. */
export async function listPosts(req, res) {
  const page = await Post.feedPage(pageInput(req.query));
  res.json(page);
}

/** Publish validated text or an image under the signed-in user's identity. */
export async function createPost(req, res) {
  const post = await Post.create({ ...postInput(req.body), author: req.user });
  res.status(201).json({ post });
}

/** Like or unlike a post and return its updated counts and participants to the feed. */
export async function setPostLike(req, res) {
  const id = postId(req.params.id);
  const updated = await Post.setLike(id, req.user, likeInput(req.body));
  const post = await requireUpdatedPost(updated, id, 'reaction');
  res.json({ post });
}

/** Add a signed-in user's comment and return the updated post. */
export async function addPostComment(req, res) {
  const id = postId(req.params.id);
  const updated = await Post.addComment(id, req.user, commentInput(req.body));
  const post = await requireUpdatedPost(updated, id, 'comment');
  res.status(201).json({ post });
}
