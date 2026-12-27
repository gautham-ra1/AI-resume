# AI Resume Builder & Evaluator

A full-stack web app where students upload their PDF resumes and get instant AI ratings and feedback powered by Google Gemini, while admins can review, search, download, and summarize all student resumes from one dashboard.

---

## What This App Does

### For Students
- **Register & Log In** using Name, Email, USN, and Password.
- **Upload PDF Resumes** (up to 5 MB). Uploading a new resume cleanly replaces the previous one.
- **Automatic Gemini AI Evaluation** with:
  - Overall score out of 100 and letter grade
  - Category-wise scores (Technical Skills, Education, Projects, Work Experience, Presentation)
  - Detected skills, strengths, weaknesses, missing skills, and improvement tips
- **Download or Delete** their uploaded resume anytime.

### For Admins
- **Log In** using the admin credentials configured in environment variables (`ADMIN_EMAIL` and `ADMIN_PASSWORD`).
- **View All Student Resumes** in one table with search and status filters (*All*, *Evaluated Only*, *Not Evaluated*).
- **Download** any student's original PDF resume.
- **Generate & View AI Summaries** created by Google Gemini and saved in MongoDB.

---

## Tech Stack

- **Frontend:** React 18, Vite, Axios, CSS
- **Backend:** Node.js, Express 5, Mongoose, Multer (`memoryStorage`), `pdf-parse`, JWT, `bcryptjs`
- **Database:** MongoDB / MongoDB Atlas (PDFs are stored in MongoDB so the app works on stateless cloud hosts)
- **AI:** Google Gemini (`@google/genai`, default model `gemini-3.5-flash-lite`)

---

## Project Structure

```text
AI-Resume-Builder/
├── backend/
│   ├── controllers/        # Auth and resume request handlers
│   ├── middleware/         # JWT auth, role checks, JSON error handler
│   ├── models/             # MongoDB schemas (User, Resume)
│   ├── routes/             # API routes (/api/auth, /api/resume)
│   ├── services/           # Gemini AI evaluation & summary logic
│   ├── tests/              # Backend unit & HTTP tests
│   ├── app.js              # Express app, CORS, security headers
│   ├── server.js           # Startup, MongoDB connection, admin sync
│   ├── .env.example        # Backend environment variables template
│   └── package.json
└── frontend/
    ├── public/_redirects   # Netlify SPA routing support
    ├── src/
    │   ├── api/            # Axios client with JWT & 401 interceptors
    │   ├── components/     # Navbar, AlertBanner, StudentEvaluation
    │   ├── pages/          # Home, Login, Register, Student & Admin dashboards
    │   ├── utils/          # Safe localStorage helpers
    │   ├── App.jsx
    │   └── style.css
    ├── vercel.json         # Vercel SPA routing support
    ├── .env.example        # Frontend environment variables template
    └── package.json
```

---

## Running Locally

### 1. Prerequisites
- **Node.js** (v20+ / v22 LTS recommended)
- **MongoDB** (local MongoDB Community or a free MongoDB Atlas cluster)
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 2. Set Up the Backend
```bash
cd backend
npm install
cp .env.example .env
```

Open `backend/.env` and fill in your values:
```env
PORT=5001
MONGO_URI=mongodb://127.0.0.1:27017/ai-resume-builder
JWT_SECRET=your-long-random-secret
GEMINI_API_KEY=your-gemini-api-key
GEMINI_MODEL=gemini-3.5-flash-lite
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=YourStrongPassword123!
FRONTEND_URL=http://localhost:5173
```
*(Port `5001` is recommended on macOS because Apple AirPlay Receiver uses port `5000`.)*

Run tests and start the backend:
```bash
npm test
npm start
```

### 3. Set Up the Frontend
In a second terminal:
```bash
cd frontend
npm install
cp .env.example .env
```

Set `frontend/.env` to match your local backend port:
```env
VITE_API_URL=http://localhost:5001/api
```

Start the frontend:
```bash
npm run dev
```
Open **http://localhost:5173** in your browser.

---

## Deploying Online (Free Tier)

1. **Database (MongoDB Atlas):** Create a free M0 cluster, create a database user, allow Network Access (`0.0.0.0/0`), and copy your `MONGO_URI`.
2. **Backend (Render / Railway):**
   - Root Directory: `backend`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Add Environment Variables: `MONGO_URI`, `JWT_SECRET`, `GEMINI_API_KEY`, `GEMINI_MODEL=gemini-3.5-flash-lite`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `FRONTEND_URL`.
3. **Frontend (Vercel / Netlify):**
   - Root Directory: `frontend`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Add Environment Variable: `VITE_API_URL=https://<your-backend-url>/api`
4. **Connect CORS:** Update `FRONTEND_URL` on your backend host to your live Vercel/Netlify URL and redeploy.

---

## Main API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `GET` | `/api/health` | Public | Health check |
| `POST` | `/api/auth/register` | Public | Register a new student |
| `POST` | `/api/auth/login` | Public | Log in as student or admin |
| `POST` | `/api/resume/upload` | Student | Upload or replace a PDF resume |
| `GET` | `/api/resume/my` | Student | Get own resume & AI evaluation |
| `POST` | `/api/resume/evaluate/:id` | Student | Run Gemini AI evaluation |
| `GET` | `/api/resume/download/:id` | Owner / Admin | Download the PDF resume |
| `DELETE` | `/api/resume/:id` | Owner / Admin | Delete the resume |
| `GET` | `/api/resume/all` | Admin | List all student resumes |
| `POST` | `/api/resume/summary/:id` | Admin | Generate & save Gemini AI summary |
