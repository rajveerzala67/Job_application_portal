# Job Application Portal

A full-stack MERN application for browsing job listings, uploading a PDF resume, submitting applications with an optional cover letter (text or file), and tracking submitted applications. The backend separates configuration, models, controllers, middlewares, routes, and storage utilities for clean maintainability.

---

## Features

- **Authentication & Security:** User registration and login with `bcryptjs`-hashed passwords and JWT authentication (`7d` expiration).
- **Universal Recruiter Demo Access:** Built-in demo credentials (`demo@jobportal.com` / `Demo@1234`) on the auth screen with copy, auto-fill, and one-click **Enter without signup** access.
- **Resume Upload & Inline Viewing:** Upload a PDF resume (max 2 MB) via Multer and view it inline via an authenticated streaming endpoint (`GET /api/auth/resume`).
- **Dual Storage (Local + Production):**
  - **Local development:** Saves uploaded PDFs to `backend/uploads/resumes` and cover letters to `backend/uploads/cover-letters` with zero external API keys required.
  - **Production (Render):** Automatically switches to `multer.memoryStorage()` and Cloudinary when `CLOUDINARY_*` environment variables are set, streaming documents via short-lived signed Cloudinary download URLs with temp-directory caching.
- **Job Listings & Application Workflow:**
  - Browse seeded jobs and view individual job details.
  - Popup reminder if applying without a resume on file.
  - Expandable cover letter section supporting either a short text note (`coverLetterText`) or a `.pdf`/`.txt` file (`coverLetterFile`, max 2 MB).
  - Duplicate application prevention (`409 Conflict`) enforced at both controller and MongoDB compound-index levels.
- **Application Tracking:** View only your own submitted applications with populated job details, confirmation badge, cover note preview, and cover letter viewer.
- **Postman Collection:** Pre-configured collection in `postman/Job-Application-Portal.postman_collection.json`.

---

## Technology Stack

- **Frontend:** React 18, Vite 6, Axios, CSS
- **Backend:** Node.js (ESM), Express 4, Mongoose 8, MongoDB Atlas
- **Auth & Uploads:** `jsonwebtoken`, `bcryptjs`, `multer`, `cloudinary`, `dotenv`, `cors`

---

## Project Structure

```text
Job_application_portal/
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── cloudinary.js         # Cloudinary config, buffer upload, signed download URLs
│   │   │   └── db.js                 # Mongoose connection using MONGO_URI
│   │   ├── controllers/
│   │   │   ├── applicationController.js
│   │   │   ├── authController.js
│   │   │   └── jobController.js
│   │   ├── middlewares/
│   │   │   ├── authMiddleware.js     # Bearer JWT verification
│   │   │   └── uploadMiddleware.js   # Multer PDF/TXT validation & local/memory storage
│   │   ├── models/
│   │   │   ├── Application.js
│   │   │   ├── Job.js
│   │   │   └── User.js
│   │   ├── routes/
│   │   │   ├── applicationRoutes.js
│   │   │   ├── authRoutes.js
│   │   │   └── jobRoutes.js
│   │   ├── utils/
│   │   │   └── streamStoredDocument.js # Local/Cloudinary inline streaming + temp cache
│   │   ├── app.js                    # Express app, CORS, static /uploads, error handler
│   │   ├── index.js                  # Loads dotenv, connects DB first, starts server
│   │   └── seed.js                   # Upserts 5 sample jobs + universal demo account
│   ├── uploads/
│   │   └── resumes/                  # Local dev PDF storage (gitignored)
│   ├── .env                          # Local backend secrets (gitignored)
│   ├── .env.sample                   # Safe environment template
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AuthPage.jsx          # Sign in, sign up, and Recruiter Demo Access box
│   │   │   ├── Dashboard.jsx         # Job grid, resume popup, inline cover letter form
│   │   │   ├── MyApplications.jsx    # Application list & cover letter viewer
│   │   │   └── ResumeUpload.jsx      # Upload, view, and replace PDF resume
│   │   ├── utils/
│   │   │   └── openProtectedDocument.js
│   │   ├── api.js                    # Axios client configured with VITE_API_URL
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   ├── .env                          # Frontend API base URL (gitignored)
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
├── postman/
│   └── Job-Application-Portal.postman_collection.json
├── .gitignore
└── README.md
```

---

## Setup and Installation

### 1. Prerequisites

- **Node.js** 18.11+ and **npm**
- **MongoDB Atlas** cluster (free M0 tier) or a local MongoDB instance
- **Cloudinary** account *(optional for local development; recommended for production on Render)*

### 2. Install Dependencies

Install backend packages:

```bash
cd backend
npm install
```

Install frontend packages in another terminal:

```bash
cd frontend
npm install
```

### 3. Configure Environment Variables

#### Backend (`backend/.env`)

Copy `backend/.env.sample` to `backend/.env`:

```env
PORT=8000
MONGO_URI=
JWT_SECRET=
CLIENT_URL=http://localhost:5173

# Optional during local development; required for persistent resume uploads in production
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

- **`MONGO_URI`**: Paste your MongoDB Atlas connection string (from **Database → Connect → Drivers**). Ensure your current IP or `0.0.0.0/0` is active under **Atlas → Security → Network Access**.
- **`JWT_SECRET`**: Generate a strong random secret with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
  ```
- **`CLOUDINARY_*`**: Leave blank for local disk storage (`backend/uploads/resumes`). Set all three values when deploying to Render or testing Cloudinary storage.

#### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:8000
```

[frontend/src/api.js](frontend/src/api.js) automatically appends `/api` if it is not already present at the end of `VITE_API_URL`.

### 4. Seed the Database and Run Locally

1. **Seed sample jobs and the demo recruiter account** (from `backend/`):
   ```bash
   npm run seed
   ```
   This idempotently upserts **5** job listings and the universal demo user (`demo@jobportal.com` / `Demo@1234`).

2. **Start the backend API** (from `backend/`):
   ```bash
   npm run dev
   ```
   The server connects to MongoDB before listening on `http://localhost:8000`.

3. **Start the frontend** (from `frontend/`):
   ```bash
   npm run dev
   ```
   Open **http://localhost:5173** in your browser.

---

## API Endpoint Documentation

- **Base URL:** `http://localhost:8000/api`
- **Auth Header (Protected Endpoints):** `Authorization: Bearer <JWT>`
- **Error Response Format:** `{"message": "..."}`

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Server health check | No |
| `POST` | `/api/auth/register` | Register a new applicant account | No |
| `POST` | `/api/auth/login` | Log in and receive a JWT (`7d` expiry) | No |
| `GET` | `/api/auth/me` | Fetch the authenticated user's profile | Yes |
| `POST` | `/api/auth/upload-resume` | Upload or replace PDF resume (max 2 MB) | Yes |
| `GET` | `/api/auth/resume` | Stream the authenticated user's resume | Yes |
| `GET` | `/api/jobs` | List all available job listings | No |
| `GET` | `/api/jobs/:id` | Get a single job by MongoDB ID | No |
| `POST` | `/api/applications/:jobId` | Apply for a job (optional cover letter) | Yes |
| `GET` | `/api/applications/my-applications` | List the current user's applications | Yes |
| `GET` | `/api/applications/:applicationId/cover-letter` | Stream an uploaded cover letter file | Yes |

---

### Health Check

#### `GET /api/health`

**Response (`200 OK`):**

```json
{
  "status": "ok"
}
```

---

### Authentication Endpoints

#### 1. Register User — `POST /api/auth/register`

Creates a new user account. Password must be at least 6 characters.

**Request Body (`application/json`):**

```json
{
  "name": "Jordan Applicant",
  "email": "jordan@example.com",
  "password": "password123"
}
```

**Success Response (`201 Created`):**

```json
{
  "message": "Registration successful",
  "user": {
    "id": "665f00000000000000000001",
    "name": "Jordan Applicant",
    "email": "jordan@example.com"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Missing fields or password shorter than 6 characters:
  ```json
  { "message": "Password must be at least 6 characters" }
  ```
- `409 Conflict` — Duplicate email:
  ```json
  { "message": "Email is already registered" }
  ```

---

#### 2. Login — `POST /api/auth/login`

Validates credentials and returns a JWT signed with `JWT_SECRET` (`expiresIn: "7d"`).

**Request Body (`application/json`):**

```json
{
  "email": "jordan@example.com",
  "password": "password123"
}
```

**Success Response (`200 OK`):**

```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "665f00000000000000000001",
    "name": "Jordan Applicant",
    "email": "jordan@example.com",
    "resume": ""
  }
}
```

**Error Responses:**
- `400 Bad Request` — Missing email or password:
  ```json
  { "message": "Email and password are required" }
  ```
- `401 Unauthorized` — Wrong email or password:
  ```json
  { "message": "Invalid email or password" }
  ```

---

#### 3. Get Current User — `GET /api/auth/me`

Requires `Authorization: Bearer <JWT>`.

**Success Response (`200 OK`):**

```json
{
  "user": {
    "id": "665f00000000000000000001",
    "name": "Jordan Applicant",
    "email": "jordan@example.com",
    "resume": "/uploads/resumes/1796129385960-resume.pdf"
  }
}
```

**Error Response:**
- `401 Unauthorized`:
  ```json
  { "message": "Authentication token required" }
  ```

---

#### 4. Upload Resume — `POST /api/auth/upload-resume`

Requires `Authorization: Bearer <JWT>`. Send `multipart/form-data` with field name `resume` (`.pdf` only, max 2 MB).

**Request (`multipart/form-data`):**
- `resume`: `<binary .pdf file>`

**Success Response (`200 OK`, local development):**

```json
{
  "message": "Resume uploaded successfully",
  "resume": "/uploads/resumes/1796129385960-resume.pdf"
}
```

**Success Response (`200 OK`, Cloudinary configured):**

```json
{
  "message": "Resume uploaded successfully",
  "resume": "https://res.cloudinary.com/<cloud_name>/raw/upload/v1796129392/job-application-portal/resumes/1796129385960-resume.pdf"
}
```

**Error Responses:**
- `400 Bad Request` — Missing file or non-PDF file:
  ```json
  { "message": "Only PDF files are allowed" }
  ```
- `413 Payload Too Large` — File exceeds 2 MB:
  ```json
  { "message": "File size must not exceed 2 MB" }
  ```

---

#### 5. View Uploaded Resume — `GET /api/auth/resume`

Requires `Authorization: Bearer <JWT>`. Streams the logged-in user's PDF inline (`Content-Type: application/pdf`, `Content-Disposition: inline`).

**Success Response (`200 OK`):** Binary PDF stream.

**Error Responses:**
- `404 Not Found` — No resume uploaded yet:
  ```json
  { "message": "No resume uploaded yet" }
  ```
- `502 Bad Gateway` — Cloud storage retrieval failed.

---

### Job Endpoints

#### 1. Get All Jobs — `GET /api/jobs`

Returns all job postings sorted newest first.

**Success Response (`200 OK`):**

```json
{
  "jobs": [
    {
      "_id": "665f00000000000000000010",
      "title": "Node.js Developer Intern",
      "company": "Northstar Labs",
      "location": "Remote",
      "description": "Help build REST APIs with Node.js, Express and MongoDB alongside experienced engineers.",
      "salary": "$1,000 - $1,500 / month",
      "createdAt": "2026-12-01T12:00:00.000Z",
      "updatedAt": "2026-12-01T12:00:00.000Z"
    }
  ]
}
```

---

#### 2. Get Single Job — `GET /api/jobs/:id`

**Success Response (`200 OK`):**

```json
{
  "job": {
    "_id": "665f00000000000000000010",
    "title": "Node.js Developer Intern",
    "company": "Northstar Labs",
    "location": "Remote",
    "description": "Help build REST APIs with Node.js, Express and MongoDB alongside experienced engineers.",
    "salary": "$1,000 - $1,500 / month",
    "createdAt": "2026-12-01T12:00:00.000Z",
    "updatedAt": "2026-12-01T12:00:00.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Invalid MongoDB ObjectId:
  ```json
  { "message": "Invalid job ID" }
  ```
- `404 Not Found`:
  ```json
  { "message": "Job not found" }
  ```

---

### Application Endpoints

#### 1. Apply for a Job — `POST /api/applications/:jobId`

Requires `Authorization: Bearer <JWT>` and a previously uploaded resume. Supports empty body, JSON (`{ "coverLetterText": "..." }`), or `multipart/form-data` with optional `coverLetterText` (max 2,000 chars) and/or `coverLetterFile` (`.pdf` or `.txt`, max 2 MB).

**Request Body (`multipart/form-data` or `application/json`, optional):**

```json
{
  "coverLetterText": "I have experience building REST APIs with Node.js, Express, and MongoDB."
}
```

**Success Response (`201 Created`):**

```json
{
  "message": "Application submitted successfully",
  "application": {
    "_id": "665f00000000000000000099",
    "applicant": "665f00000000000000000001",
    "job": "665f00000000000000000010",
    "coverLetterText": "I have experience building REST APIs with Node.js, Express, and MongoDB.",
    "coverLetterFile": "",
    "status": "Submitted",
    "createdAt": "2026-12-01T12:15:00.000Z",
    "updatedAt": "2026-12-01T12:15:00.000Z"
  }
}
```

**Error Responses:**
- `400 Bad Request` — Missing resume or invalid job ID / file type:
  ```json
  { "message": "Upload your PDF resume before applying" }
  ```
- `404 Bad Request` / `404 Not Found` — Job does not exist:
  ```json
  { "message": "Job not found" }
  ```
- `409 Conflict` — Already applied for this job:
  ```json
  { "message": "You have already applied for this job" }
  ```

---

#### 2. Get My Applications — `GET /api/applications/my-applications`

Requires `Authorization: Bearer <JWT>`. Returns only applications belonging to the authenticated user, with populated job details.

**Success Response (`200 OK`):**

```json
{
  "applications": [
    {
      "_id": "665f00000000000000000099",
      "applicant": "665f00000000000000000001",
      "job": {
        "_id": "665f00000000000000000010",
        "title": "Node.js Developer Intern",
        "company": "Northstar Labs",
        "location": "Remote",
        "description": "Help build REST APIs with Node.js, Express and MongoDB alongside experienced engineers.",
        "salary": "$1,000 - $1,500 / month"
      },
      "coverLetterText": "I have experience building REST APIs with Node.js, Express, and MongoDB.",
      "coverLetterFile": "",
      "status": "Submitted",
      "createdAt": "2026-12-01T12:15:00.000Z",
      "updatedAt": "2026-12-01T12:15:00.000Z"
    }
  ]
}
```

---

#### 3. View Uploaded Cover Letter — `GET /api/applications/:applicationId/cover-letter`

Requires `Authorization: Bearer <JWT>`. Streams the uploaded `.pdf` or `.txt` cover letter file inline for the application's owner.

**Success Response (`200 OK`):** Binary PDF or plain-text stream.

**Error Responses:**
- `400 Bad Request` — Invalid application ID.
- `404 Not Found` — Application not found or no cover letter file uploaded.

---

## Testing with Postman

1. Import `postman/Job-Application-Portal.postman_collection.json` in Postman.
2. Start the backend (`http://localhost:8000`). The collection `baseUrl` defaults to `http://localhost:8000`.
3. Run **Register** and **Login** (Login automatically saves the JWT to the `token` collection variable).
4. Run **Get all jobs** (saves the first job ID to `jobId`).
5. Run **Upload resume** and attach a `.pdf` file (<= 2 MB) under form-data key `resume`.
6. Run **Apply for a job**, then run it again to verify duplicate prevention (`409`).
7. Run **View my applications** and **Protected route without token** (`401`).

---

## Production Deployment

### Backend (Render Web Service)

- **Root Directory:** `backend`
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:**
  - `MONGO_URI` (MongoDB Atlas connection string with `0.0.0.0/0` or Render outbound IPs whitelisted)
  - `JWT_SECRET` (strong random 64-byte hex string)
  - `CLIENT_URL` (your deployed frontend URL, e.g. `https://your-app.vercel.app`)
  - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` *(required in production so uploads persist across Render restarts/redeploys)*

### Frontend (Vercel or Render Static Site)

- **Root Directory:** `frontend`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL` (your deployed backend base URL, e.g. `https://your-api.onrender.com`)

---

## GitHub & Security Notes

- `.gitignore` excludes `.env`, `.env.*` (keeping `!.env.sample`), `node_modules/`, `uploads/`, and `dist/`.
- Never commit `.env` files, API secrets, or uploaded user resumes.
