# 1. Quants Quiz

**Topic-wise practice for quantitative aptitude, with scores that follow your account.**

Aptitude prep usually means a pile of PDFs and no record of what you have done. Quants Quiz splits questions into topics and modules of up to 30, marks each answer instantly, times you, and remembers your latest and best score for every module. Close the tab halfway through a module and it reopens exactly where you left off.

It is a MERN rebuild of a static, single-user HTML quiz: the question bank now lives in MongoDB, progress is saved per user on the server, and scoring is done server-side.

## 2. Features and functionality

| Workflow | What it does |
|---|---|
| Sign up / log in | Email and password (bcrypt-hashed), JWT session, invalid input rejected with clear messages |
| Browse | Topics in a sidebar; each topic lists its modules with your latest and best score and a "modules finished" bar |
| Practise a module | Instant right/wrong marking, explanation under the answer, Previous/Next, a 30-tile question palette, a clock per question and per module, pause, retake |
| Resume | An unfinished module reopens with its answers, times and position; a finished one starts fresh |
| Retry | Retry only the questions you missed (not saved, so it never changes your scores) |
| Mixed test | Tick topics and a count; questions are drawn evenly across the ticked topics (not saved) |
| Backup | Export scores to JSON and import them again; import never lowers a score and rejects damaged files without writing anything |
| Maths | Questions and explanations are written in LaTeX (`$...$`) and rendered with KaTeX (bundled, works offline) |

Validation and error handling: zod schemas on every write, one central Express error handler (400 invalid input, 401 not logged in, 404 unknown module, 409 duplicate email), duplicate/oversized/out-of-range answers rejected, and a visible message in the UI if a save fails.

## 3. Technologies used
- **MongoDB** with Mongoose
- **Express 5** / **Node.js 20.19+ (or 22.12+)**: REST API, JWT (`jsonwebtoken`), `bcryptjs`, `zod`
- **React 19** with Vite, KaTeX
- **Tests:** `node:test`, Supertest, `mongodb-memory-server`

## 4. Application architecture

```
Browser (React SPA)  ──/api, /questions──▶  Express API  ──Mongoose──▶  MongoDB
  Vite dev server proxies both                routes → zod validation        users
                                              → handlers → error middleware  questions
                                                                             progress
```

```
client/src
  App.jsx                navigation, login state, starts quizzes
  components/            Auth, Home (module table), Quiz, Result, Mixed, Backup, Tex (KaTeX)
  lib/quiz.js            pure run logic: scoring, resume, timer tick  (unit tested)
server/src
  models/                User, Question (one document per question), Progress (per user + module)
  routes/                auth.js · quiz.js (topics, module, mixed) · progress.js (save, reset, export, import)
  lib/bank.js            loads and validates question files, seeds MongoDB
  lib/sample.js          even sampling for the mixed test
  middleware/            JWT auth · zod validation · error handler
server/data/sample       a small original question bank so the repo runs out of the box
```

**Key design decisions**
- **Server-side scoring.** `PUT /api/progress/:topic/:n` receives only the picked options; the server scores them against the stored answer key, so a client cannot post a score. `best` only ever goes up.
- **Progress document per (user, topic, module)** holds `best` and `last` (score, answers, times, position), which is what makes resume work.
- **Question pictures** are served as static files, so image-based questions work without storing binaries in MongoDB.

**API** (all except auth need `Authorization: Bearer <token>`)

| Method and path | Purpose |
|---|---|
| `POST /api/auth/register`, `/login`, `GET /api/auth/me` | Accounts |
| `GET /api/topics` | Topics with module sizes, in bank order |
| `GET /api/topics/:topic/modules/:n` | Questions of one module |
| `POST /api/mixed` | `{topics, count}` → evenly sampled questions |
| `GET /api/progress` | All your module scores |
| `PUT /api/progress/:topic/:n` | Save a run (server computes the score) |
| `POST /api/progress/:topic/:n/reset` | Retake: forget saved answers, keep the score |
| `GET /api/progress/export`, `POST /api/progress/import` | Backup |

## 5. Setup and installation
Requirements: Node.js 20.19+ or 22.12+, and npm. MongoDB is optional (see below).

```bash
git clone https://github.com/Sobhagyaverma/QuantDrill.git
cd QuantDrill/server && npm install && cp .env.example .env
cd ../client && npm install
```

`server/.env` (all optional for the quick start):

| Variable | Default | Meaning |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/quantdrill` | Your MongoDB / Atlas connection string |
| `JWT_SECRET` | dev value | **Set this to a long random string outside local use** |
| `PORT` | `4000` | API port |
| `QUESTIONS_DIR` | bundled sample bank | Folder containing `questions/` (see below) |

## 6. Running the application

**Quickest (no MongoDB needed)**, using a throwaway in-memory database seeded with the sample bank:
```bash
# terminal 1, API on :4000
cd server && npm run dev:memory
# terminal 2, app on :5173
cd client && npm run dev
```
Open http://localhost:5173, create an account, pick a topic.

**With a real MongoDB** (data persists): set `MONGODB_URI`, then `cd server && npm run seed && npm run dev`.

**Your own questions.** A bank is a folder containing `questions/<topic>/module-N.js` files, each calling `addModule("Topic", N, [ {q, options, answer, why?, note?, img?}, ... ])`. An `index.html` beside it, if present, sets the topic order.
```bash
QUESTIONS_DIR=/path/to/bank npm run dev:memory     # or: QUESTIONS_DIR=... npm run seed
```
The loader rejects a module with more than 30 questions, fewer than 2 options, duplicate options, or an answer that is not one of the options. The repo ships only original sample questions; do not commit a bank copied from a published book.

**Tests**
```bash
cd server && npm test    # 12 tests: auth, topics, scoring, best never drops, resume, retake, mixed, backup, bank validation
cd client && npm test    # 4 tests: scoring, resume, timer rules
```
The workflows were also exercised by hand in a browser (sign-up, answer, leave and resume, retry, mixed test, submit). That pass found and fixed a bug where the timers never advanced.

## 7. Screenshots

| Log in | Topic page |
|---|---|
| ![Login](docs/01-login.jpg) | ![Topic page](docs/04-topic.jpg) |

| Question screen (LaTeX, palette, explanation) | Result |
|---|---|
| ![Question](docs/02-question.jpg) | ![Result](docs/03-result.jpg) |

| Mixed test |
|---|
| ![Mixed test](docs/05-mixed.jpg) |

_Screenshots use the bundled sample questions._

## Known limitations
- Answers are sent to the browser with the questions (instant marking is the point), so this is a practice tool, not a proctored exam.
- The JWT is kept in `localStorage`; an httpOnly cookie would be safer.
- No rate limiting, password reset or email verification.
- Timers run only while the page is open and are saved on each answer, move and pause, so a closed tab can lose a few seconds.
- The sample bank is small (3 modules, 16 questions); it exists to demonstrate and test the app.

## 8. AI development experience (Code0)

I used Code0 as an AI coding assistant while developing a QuantDrill and Quiz application for my personal learning and practice. I used it to speed up development, generate code suggestions, debug errors, improve existing implementations, and understand different technical approaches. I also used it to review API structures, frontend components, database operations, and test cases. I reviewed and modified the generated code to ensure it matched my requirements.

Write 1–2 paragraphs covering: where Code0 helped most (understanding the codebase, generating components or endpoints, debugging, refactoring, tests), where its output was wrong or needed changing, and how you checked its work (running the tests, reading the diff, trying the feature in the browser).

## 9. Tasks where I used Code0

> **TODO: list 3–5 real tasks.** Use this format for each.

Backend API Development: Used Code0 to create and improve REST APIs using Node.js, Express 5, and MongoDB with Mongoose.



Input Validation: Used Code0 to implement request validation with Zod, handle invalid user inputs, and improve error handling across backend APIs.



Frontend Development: Used it to build React components for quizzes, question navigation, answer selection, and displaying mathematical expressions using KaTeX.



Debugging: Used it to identify and resolve frontend-backend integration issues, API errors, and database-related bugs.



Testing: Used it to write and improve automated tests using Node.js's built-in test runner, Supertest, and mongodb-memory-server.
