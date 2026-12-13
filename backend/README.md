# Aim Tracker API

The Aim Tracker API stores roadmaps in PostgreSQL and calls Gemini from the server. Keep the Gemini key in `backend/.env`; do not put it in a `VITE_*` variable.

1. From the project root, start PostgreSQL with `docker compose up -d postgres`.
2. Copy `backend/.env.example` to `backend/.env` and set `GEMINI_API_KEY`.
3. From `backend/`, install with `python -m pip install -r requirements.txt`, then run `uvicorn main:app --reload --port 8000`.
4. In the project root, run `npm install` if dependencies are not installed, then `npm run dev`.

The app creates the Aim Tracker table and separate AI Tutor and Notes & Resources tables on startup. No user authentication is included; the existing app stores data in this single shared application database.

AI Tutor accepts text-based PDF, DOCX, PPTX, and UTF-8 TXT resources. Scanned image PDFs are not OCR processed. Resource-mode answers are constrained to extracted file text.

Notes & Resources uses Gemini Google Search grounding. A result is displayed only when Gemini returns a URL citation annotation for it. Bookmarks are stored in the separate `notes_resource_bookmarks` table.
