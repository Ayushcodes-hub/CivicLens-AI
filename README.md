# CivicLens AI

AI-powered US Congressional Legislative Intelligence.

## Stack
- Congress.gov API v3
- FastAPI
- Groq
- Supabase PostgreSQL
- React + Vite + TypeScript
- Recharts

## Data source
Official API: https://api.congress.gov/v3
Official API repository: https://github.com/LibraryOfCongress/api.congress.gov

## Setup

1. Run the SQL in database/schema.sql in Supabase SQL Editor.
2. Install backend requirements.
3. Start FastAPI.
4. Install frontend packages.
5. Start Vite.

## Security
Never expose the Supabase service role key or Congress.gov API key in frontend code.
Do not commit .env files.

## Synchronization
POST /api/sync/{congress}?max_pages=5
POST /api/sync-all?start_congress=1&end_congress=119&max_pages_per_congress=100

The initial synchronization imports bill list records. Detailed actions, summaries and subjects are retrieved on bill detail or analysis requests.
