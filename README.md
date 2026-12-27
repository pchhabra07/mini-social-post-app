# SocialLoop

SocialLoop is a mini social feed built with React, plain CSS, Express and MongoDB. Visitors can browse posts. Members can publish text, a photo or both, like and unlike posts, and leave comments.

## Local setup

Use Node.js 20 or later, npm and a running MongoDB instance. The frontend and backend have independent lockfiles. Run each set of commands from the project root in its own terminal.

### API

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

If you already have a local `.env`, keep it. Set `MONGODB_URI` to a development database and `JWT_SECRET` to a private random value of at least 32 characters. To generate one locally, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep this value in the backend environment.

Start the API with `npm run dev`. It defaults to port 5000 and accepts the frontend origin `http://localhost:5173`. A connected database returns `{"status":"ok"}` at [the health endpoint](http://localhost:5000/api/health).

### React client

```powershell
cd frontend
npm ci
npm run dev
```

Open [the feed](http://localhost:5173). The default API URL is `http://localhost:5000/api`. To override it, copy `frontend/.env.example` to `frontend/.env`, set `VITE_API_URL` and restart Vite. If Vite uses a different origin, update the backend's `CLIENT_ORIGIN` and restart the API.

## MVC architecture

React provides the view. Express routes dispatch requests to controllers, which use Mongoose models and return JSON. For example, a like travels from `Post.jsx` through `api.js`, the post router, authentication middleware and `setPostLike` to `Post.setLike`. The controller returns the updated post and React replaces that post in the feed.

| Path | Responsibility |
| --- | --- |
| `backend/src/server.js` | Validate environment settings, connect to MongoDB and start listening |
| `backend/src/app.js` | Assemble Express, CORS, JSON parsing, route mounts and error handlers |
| `backend/src/config/` | Manage the MongoDB connection and shared limits |
| `backend/src/models/` | Define user and post schemas, feed pagination and atomic updates |
| `backend/src/controllers/` | Handle authentication, feed operations and health responses |
| `backend/src/routes/` | Map HTTP methods and paths to middleware and controllers |
| `backend/src/middleware/` | Verify JWTs, forward async failures and format errors |
| `backend/src/validators/` | Validate account data, images, posts, reactions, comments and pagination |
| `backend/src/utils/` | Hash and verify passwords, sign tokens and define request errors |
| `frontend/src/App.jsx` | Manage the session, feed and pagination |
| `frontend/src/components/` | Render the account form, avatars, post composer and post threads |
| `frontend/src/api.js` | Send JSON requests and surface errors from the API |

## API

All paths below include the `/api` prefix. Protected requests use `Authorization: Bearer <token>`. Signup and login return a token and a public user object. The client stores the session in the current tab.

| Method | Path | Access | Input |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | None |
| POST | `/api/auth/signup` | Public | `username`, `email`, `password` |
| POST | `/api/auth/login` | Public | `email`, `password` |
| GET | `/api/posts` | Public | Optional `cursor` and `limit` query parameters |
| POST | `/api/posts` | Member | `text`, `image` or both |
| PUT | `/api/posts/:id/like` | Member | Boolean `liked` |
| POST | `/api/posts/:id/comments` | Member | `text` |

### Storage and behavior

- **Users** store usernames, normalized unique email addresses and salted scrypt password hashes. The API issues 24-hour JWTs and takes the author identity from verified token claims.
- **Posts** store each author's ID and username. Likes and comments embed the participants' IDs and usernames. The only collections are `users` and `posts`.
- **Feed** pages use descending MongoDB IDs. Pass the returned `nextCursor` to load older posts. A null cursor marks the last page. The default page size is 12 and the maximum is 30.
- **Activity** updates the acting user's feed after each successful response. Other open tabs need a refresh. Repeating the same like request preserves the count.
- **Demo limits** include 600 characters per post, 280 per comment, 200 comments and 2,000 likes per post. Images use JPEG, PNG, WebP or GIF data URLs up to 1 MiB decoded. Inline media keeps setup simple but increases feed response sizes.

## Verification

From `backend`, run `npm test` for the unit and HTTP tests. The database test is skipped by default. With a local MongoDB test server on port 27017, run the following PowerShell commands to include it.

```powershell
$env:TEST_MONGODB_PORT = '27017'
npm test
Remove-Item Env:TEST_MONGODB_PORT
```

The integration test creates a randomly named database on loopback and removes that database after the test. It exercises signup, login, duplicate email rejection, posting, pagination, concurrent likes, comments, activity limits and collection names.

From `frontend`, run `npm run build` to produce `dist/`.

## Deployment and review

1. Review the source and publish the repository with separate `frontend/` and `backend/` folders. Keep environment files and credentials private.
2. Create a MongoDB Atlas database and grant the API user access to the application database. Configure network access for the API host.
3. Create a Render web service rooted at `backend`. Use `npm ci` for the build and `npm start` for startup. Set `MONGODB_URI`, `JWT_SECRET` and `CLIENT_ORIGIN`. The service provides `PORT`.
4. Deploy `frontend` on Vercel or Netlify. Build with `npm run build`, publish `dist` and set `VITE_API_URL` to the Render HTTPS URL ending in `/api`. Set Render's `CLIENT_ORIGIN` to the exact deployed frontend origin without a trailing slash.
5. Check the public feed in a signed-out window. Use two test accounts to publish all three post types, like, unlike and comment. Refresh to check persistence. Load another page after 12 posts and check for duplicates. Verify a narrow phone layout, keyboard navigation and form errors.

This project was developed with AI assistance. The composer and feed layout draw inspiration from the supplied TaskPlanet Social page screenshots.
