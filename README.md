# VOICELY AI

**Speak Your Problem. Make Your City Better.**

VOICELY AI is a working, beginner-friendly, voice-first civic complaint prototype built for Indian citizens. Instead of filling out complex forms, citizens can speak naturally in their preferred Indian language to log civic issues such as potholes, uncollected garbage, sewage overflows, broken streetlights, or water supply disruptions.

> **Honest Prototype Disclosure:** This repository contains a hackathon prototype. Speech recognition and voice synthesis run natively in the browser via the Web Speech API, and complaints are saved locally in an SQLite database (`voicely.db`) with status **`Saved locally`**. It does **not** connect to official municipal portals or transmit complaints to government authorities.

---

## Key Features

- **Multilingual Voice Input:** Supports English (`en-IN`), Telugu (`te-IN`), Hindi (`hi-IN`), Tamil (`ta-IN`), Kannada (`kn-IN`), Malayalam (`ml-IN`), and Bengali (`bn-IN`) via the browser Web Speech API.
- **Editable Transcript & Text Fallback:** Users can edit recognized speech before saving, or type directly if their browser does not support speech recognition.
- **Voice Read-Back & Confirmation:** Uses the browser Speech Synthesis API to read complaints aloud and supports explicit checkbox or voice confirmation before saving.
- **Rule-Based Category Detection:** Transparent keyword matching automatically classifies descriptions into civic categories (or lets users select manually).
- **Zero External Dependencies or API Keys:** Runs completely offline/locally with FastAPI and SQLite—no paid APIs, cloud keys, or Docker required.
- **Mobile-First Responsive UI:** Dark-navy SaaS interface built with clean semantic HTML5, CSS3, and Vanilla JavaScript.

---

## Technology Stack

- **Backend:** Python 3.10+, FastAPI, Uvicorn, Pydantic
- **Database:** SQLite3 (auto-initialized on startup)
- **Frontend:** HTML5, CSS3, Vanilla JavaScript
- **Voice APIs:** Browser `SpeechRecognition` / `webkitSpeechRecognition` and `speechSynthesis`

---

## Folder Structure

```text
VOICELY-ai/
│
├── main.py              # FastAPI server, SQLite setup, keyword rules, and REST endpoints
├── requirements.txt     # Minimal Python dependencies
├── run.bat              # One-click Windows 10/11 setup and launch script
├── README.md            # Project documentation
├── .gitignore           # Git exclusions for venv, cache, and local DB
├── voicely.db           # Auto-created SQLite database file
│
└── static/
    ├── index.html       # Voice-first responsive UI
    ├── styles.css       # Dark-navy modern styling
    └── app.js           # Web Speech API logic and FastAPI integration
```

---

## Quick Start with Docker Compose (Recommended for Judges)

1. Ensure Docker and Docker Compose are installed.
2. From the root of the repository, run:
   ```bash
   docker-compose up --build
   ```
3. Open **http://localhost:8000** in your browser. No `.env` file or API keys are required.

---

## Windows Installation & How to Run

### Option 1: One-Click Startup (`run.bat`)
1. Ensure **Python 3.10 or newer** is installed on Windows 10/11 (`python --version`).
2. Double-click `run.bat` inside the `VOICELY-ai` folder.
3. The script will create a virtual environment (`venv`), install dependencies from `requirements.txt`, initialize `voicely.db`, start FastAPI on `http://127.0.0.1:8000`, and open your browser.

### Option 2: Manual Terminal Setup
```bash
cd VOICELY-ai
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```
Then open **http://127.0.0.1:8000** in Google Chrome or Microsoft Edge.

---

## API Documentation

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Returns backend and SQLite health status. |
| `POST` | `/api/complaints` | Validates input, applies keyword categorization, and stores a complaint locally. |
| `GET` | `/api/complaints` | Lists all locally saved complaints ordered newest first. |
| `GET` | `/api/complaints/{complaint_id}` | Retrieves a single complaint record by integer ID. |

### Example `POST /api/complaints` Payload
```json
{
  "description": "Large pothole near the main bus stop causing traffic slowdowns",
  "category": "Auto-detect (Keyword Rules)",
  "language": "en-IN",
  "location": "Main Road, Ward 4",
  "landmark": "Opposite Central Bus Stand",
  "severity": "High"
}
```

---

## Voice Support Requirements

- Browser speech recognition uses `window.SpeechRecognition || window.webkitSpeechRecognition`.
- Best supported on **Google Chrome** and **Microsoft Edge** (desktop and Android) over `localhost` (`127.0.0.1`) or `HTTPS`.
- Requires microphone permission in the browser. If unsupported or blocked, the application automatically displays a helpful notice and allows full manual text entry.

---

## Current Limitations

1. **No Municipal Portal Integration:** Complaints remain in local SQLite storage (`Status: Saved locally`) and are not forwarded to civic bodies.
2. **Keyword-Based Classification:** Automatic category detection relies on deterministic multilingual keyword rules rather than an ML/LLM classifier.
3. **Browser-Dependent Speech Recognition:** Accuracy and language availability depend on the user's browser speech engine.
4. **Client-Side Photo Preview Only:** Attached photos are previewed locally in the browser and not uploaded to external cloud storage.

---

## Future Development Plan

- Add optional server-side offline speech-to-text (e.g., Whisper/Vosk) for browsers without Web Speech API support.
- Integrate GPS reverse-geocoding and map pin selection for exact ward/latitude-longitude tagging.
- Build an administrative triage dashboard with CSV/GeoJSON export for municipal review.
- Partner with local municipal grievance APIs (such as CPGRAMS / state civic portals) once verified credentials are available.

---

## Repository

Prepared for: https://github.com/Manikanta-23-ai/VOICELY-ai
