# The Klal Wire — Full-Stack React + FastAPI + SQLite Application

## Architecture
- **Frontend (`frontend/`)**: React + Tailwind CSS + Lucide icons (`src/App.jsx`).
- **Backend (`backend/app.py`)**: FastAPI + SQLite (`klal_wire.db`) + 60-second background RSS scraper & topic-merging worker across all 12 Jewish news sites, with Gemini translation/Yeshivish Lite rewriting and Imagen missing-image generation.

## Running Locally
1. Start the FastAPI backend:
   ```bash
   cd backend
   pip install -r requirements.txt
   export GEMINI_API_KEY="your-key-here"
   uvicorn app:app --reload --port 8000
   ```
2. Start the React frontend:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
