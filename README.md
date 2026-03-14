# 🤖 Resume AI Tailor

An AI-powered tool that automatically tailors your resume to any job description using **Gemini AI** and **Google Docs API**.

## Features

- 🔍 **Smart JD Analysis** — Gemini AI extracts keywords, required skills, and tone from any job description
- ✍️ **ATS Optimization** — Rewrites your profile summary and reorders bullet points to match the JD
- 📄 **Google Docs Integration** — Automatically creates a new Google Docs copy with the tailored resume
- 📊 **Match Score** — Visualizes how well your resume matches the JD (0-100%)
- 🎯 **Skill Gap Analysis** — Shows matched skills and skills to develop
- ⚡ **Real-time Processing** — Animated step-by-step processing indicator

## Tech Stack

- **Frontend**: Next.js 16, React 19, TypeScript, Vanilla CSS
- **AI**: Google Gemini 2.0 Flash (`@google/generative-ai`)
- **Google APIs**: Google Docs v1, Google Drive v3 (`googleapis`)
- **Validation**: Zod
- **Package Manager**: pnpm

## Architecture

```
src/
├── app/
│   ├── api/
│   │   ├── tailor/route.ts   # POST /api/tailor - Main AI tailoring endpoint
│   │   ├── resume/route.ts   # GET /api/resume - Fetch resume preview
│   │   └── setup/route.ts    # GET /api/setup - Check credentials status
│   ├── page.tsx              # Main UI page
│   ├── layout.tsx            # Root layout
│   └── globals.css           # Design system & animations
├── services/
│   ├── GoogleDocsService.ts  # Singleton: Google Docs/Drive operations
│   ├── GeminiService.ts      # Singleton: Gemini AI tailoring
│   └── ResumeService.ts      # Business logic orchestrator
└── lib/
    └── env.ts                # Environment variable mapper/validator
```

## Setup

### 1. Clone and install

```bash
pnpm install
```

### 2. Configure environment

Copy `.env.local.example` to `.env.local` and fill in:

```env
# Google OAuth2 Credentials (from gws auth export --unmasked)
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
GOOGLE_REFRESH_TOKEN=...

# Your Google Docs resume ID (from the URL)
GOOGLE_SOURCE_DOC_ID=1-TmiJocyGSUD9qmNvCItDFztVYg3BDsr67CmCBi5xIA

# Gemini API Key (from https://aistudio.google.com/app/apikey)
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.0-flash
```

**Getting credentials:**

```bash
# Install gws CLI: npm install -g @googleworkspace/cli
gws auth login
gws auth export --unmasked  # Copy these values to .env.local
```

### 3. Run

```bash
pnpm dev
# Open http://localhost:3000
```

## Usage

1. Open `http://localhost:3000`
2. (Optional) Enter the Job Title and Company name
3. Paste the full job description in the textarea
4. Click **"Tailor My Resume with AI"**
5. Wait ~15-30 seconds for Gemini to process
6. Review the match score, skills analysis, and key changes
7. Click **"Open in Google Docs"** to view and download your tailored resume

## API Rate Limits

The Gemini API free tier allows **15 requests per minute**. If you hit the rate limit, wait 60 seconds and try again. For production use, consider upgrading to a paid tier.

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `GOOGLE_CLIENT_ID` | ✅ | OAuth2 Client ID |
| `GOOGLE_CLIENT_SECRET` | ✅ | OAuth2 Client Secret |
| `GOOGLE_REFRESH_TOKEN` | ✅ | OAuth2 Refresh Token |
| `GOOGLE_SOURCE_DOC_ID` | ✅ | Source resume Document ID |
| `GEMINI_API_KEY` | ✅ | Gemini API Key |
| `GEMINI_MODEL` | optional | Default: `gemini-2.0-flash` |
