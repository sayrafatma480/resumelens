# ResumeLens — AI Resume Analyzer (Gemini API)

Upload a resume (PDF, image or text) + target role → match score, skill gaps, improvements, bullet rewrites, upskilling plan, interview questions, and a follow-up chat.

## Folder structure
```
resumelens/
├── frontend/            ← what the user sees (no secrets here)
│   ├── index.html
│   ├── style.css
│   ├── app.js           ← calls our backend at /api/...
│   └── demo-data.js     ← sample result for Demo mode
├── backend/             ← talks to Gemini, holds the key
│   ├── server.js        ← Node server (no npm install needed)
│   ├── prompts.js       ← system prompt + JSON schema
│   ├── .env             ← GEMINI_API_KEY (SECRET, git-ignored)
│   ├── .env.example     ← template without the key
│   └── package.json
├── .gitignore           ← keeps .env out of GitHub
└── README.md
```

## Run it
1. Install Node.js 18+ (LTS) from nodejs.org.
2. Open a terminal in the `backend` folder.
3. `node server.js`
4. Open http://localhost:3000

## Why this is secure
The browser never sees the API key. The frontend sends the resume to `/api/analyze` on our own server, which adds the key from `backend/.env` and calls Gemini. `.env` is in `.gitignore`, so it is never pushed to GitHub.

## Gemini features used
- Multimodal input: PDF/image resumes are sent to Gemini directly.
- Structured output: strict JSON schema (`responseJsonSchema`).
- System instruction with a weighted recruiter rubric.
- Multi-turn chat with the resume kept in context.
