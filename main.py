import os
import sqlite3
from datetime import datetime, timezone
from typing import Optional
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, status
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field, field_validator

DB_PATH = os.getenv("DATABASE_PATH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "voicely.db"))

ALLOWED_CATEGORIES = [
    "Road damage and potholes",
    "Garbage and waste",
    "Drainage and sewage problems",
    "Broken streetlights",
    "Water supply issues",
    "Other civic problems",
]

ALLOWED_SEVERITIES = ["Low", "Medium", "High", "Critical"]

ALLOWED_LANGUAGES = [
    "en-IN",
    "te-IN",
    "hi-IN",
    "ta-IN",
    "kn-IN",
    "ml-IN",
    "bn-IN",
]

KEYWORD_RULES = {
    "Road damage and potholes": [
        "pothole", "potholes", "road", "asphalt", "crack", "crater", "bumpy",
        "damaged road", "broken road", "tar", "footpath", "pavement",
        "గుంత", "రోడ్డు", "गड्ढा", "सड़क", "குழி", "சாலை", "ಗುಂಡಿ", "ರಸ್ತೆ", "കുഴി", "റോഡ്", "গর্ত", "রাস্তা"
    ],
    "Garbage and waste": [
        "garbage", "trash", "waste", "dump", "rubbish", "litter", "smell", "stink",
        "dustbin", "bin", "plastic", "debris", "cleaning", "sweeping",
        "చెత్త", "కచరా", "कचरा", "कूड़ा", "குப்பை", "ಕಸ", "മാലിന്യം", "আবর্জনা", "ময়লা"
    ],
    "Drainage and sewage problems": [
        "drain", "drainage", "sewage", "sewer", "overflow", "clogged", "blocked",
        "manhole", "gutter", "stagnant", "dirty water",
        "డ్రైనేజీ", "మురుగు", "नाली", "सीवर", "கழிவுநீர்", "வடிகால்", "ಚರಂಡಿ", "ഓട", "ഡ്രെയിനേജ്", "নর্দমা"
    ],
    "Broken streetlights": [
        "streetlight", "street light", "light", "lamp", "bulb", "dark", "pole",
        "flickering", "not working", "electricity pole",
        "వీధి దీపం", "లైట్", "स्ट्रीट लाइट", "बत्ती", "தெருவிளக்கு", "ಬೀದಿ ದೀಪ", "തെരുവുവിളക്ക്", "রাস্তার আলো"
    ],
    "Water supply issues": [
        "water", "pipe", "leak", "leakage", "no water", "tap", "supply",
        "contaminated", "drinking water", "pipeline", "burst",
        "నీరు", "నీళ్ళు", "పైపు", "पानी", "नल", "தண்ணீர்", "குழாய்", "ನೀರು", "വെള്ളം", "জল"
    ],
}


def init_db() -> None:
    conn = sqlite3.connect(DB_PATH)
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            CREATE TABLE IF NOT EXISTS complaints (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                description TEXT NOT NULL,
                category TEXT NOT NULL,
                language TEXT NOT NULL,
                location TEXT NOT NULL,
                landmark TEXT,
                severity TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'Saved locally',
                created_at TEXT NOT NULL
            )
            """
        )
        conn.commit()
    finally:
        conn.close()


def detect_category(description: str, selected_category: Optional[str] = None) -> str:
    if selected_category and selected_category in ALLOWED_CATEGORIES and selected_category != "Auto-detect (Keyword Rules)":
        return selected_category

    text_lower = description.lower()
    scores = {cat: 0 for cat in KEYWORD_RULES}
    for category, keywords in KEYWORD_RULES.items():
        for kw in keywords:
            if kw in text_lower:
                scores[category] += 1

    best_category = max(scores, key=scores.get)
    if scores[best_category] > 0:
        return best_category
    return "Other civic problems"


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="VOICELY AI Prototype API",
    description="Local voice-first civic complaint prototype backend. Stores records locally in SQLite.",
    version="1.0.0",
    lifespan=lifespan,
)


class ComplaintCreate(BaseModel):
    description: str = Field(..., min_length=5, max_length=1500)
    category: Optional[str] = Field(default="Auto-detect (Keyword Rules)")
    language: str = Field(default="en-IN")
    location: str = Field(..., min_length=2, max_length=250)
    landmark: Optional[str] = Field(default="", max_length=250)
    severity: str = Field(default="Medium")

    @field_validator("description")
    @classmethod
    def validate_description(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 5:
            raise ValueError("Complaint description must be at least 5 characters long.")
        return cleaned

    @field_validator("location")
    @classmethod
    def validate_location(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Location must be at least 2 characters long.")
        return cleaned

    @field_validator("language")
    @classmethod
    def validate_language(cls, v: str) -> str:
        if v not in ALLOWED_LANGUAGES:
            raise ValueError(f"Unsupported language code. Allowed: {', '.join(ALLOWED_LANGUAGES)}")
        return v

    @field_validator("severity")
    @classmethod
    def validate_severity(cls, v: str) -> str:
        if v not in ALLOWED_SEVERITIES:
            raise ValueError(f"Invalid severity. Allowed: {', '.join(ALLOWED_SEVERITIES)}")
        return v

    @field_validator("category")
    @classmethod
    def validate_category(cls, v: Optional[str]) -> Optional[str]:
        if v is None or v == "" or v == "Auto-detect (Keyword Rules)":
            return "Auto-detect (Keyword Rules)"
        if v not in ALLOWED_CATEGORIES:
            raise ValueError(f"Invalid category. Allowed: {', '.join(ALLOWED_CATEGORIES)}")
        return v


class ComplaintResponse(BaseModel):
    id: int
    description: str
    category: str
    language: str
    location: str
    landmark: str
    severity: str
    status: str
    created_at: str
    notice: str


def get_db_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


@app.get("/api/health")
def health_check():
    init_db()
    return {
        "status": "ok",
        "service": "VOICELY AI Local Prototype",
        "database": "SQLite connected",
        "submission_mode": "Saved locally (No external municipal API connected)",
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


@app.post("/api/complaints", response_model=ComplaintResponse, status_code=status.HTTP_201_CREATED)
def create_complaint(payload: ComplaintCreate):
    init_db()
    final_category = detect_category(payload.description, payload.category)
    created_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
    status_text = "Saved locally"
    landmark_clean = (payload.landmark or "").strip()

    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            INSERT INTO complaints (description, category, language, location, landmark, severity, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                payload.description,
                final_category,
                payload.language,
                payload.location,
                landmark_clean,
                payload.severity,
                status_text,
                created_at,
            ),
        )
        conn.commit()
        complaint_id = cursor.lastrowid
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error while saving complaint: {str(exc)}",
        )
    finally:
        conn.close()

    return ComplaintResponse(
        id=complaint_id,
        description=payload.description,
        category=final_category,
        language=payload.language,
        location=payload.location,
        landmark=landmark_clean,
        severity=payload.severity,
        status=status_text,
        created_at=created_at,
        notice="Record saved locally in SQLite. Not transmitted to municipal authorities.",
    )


@app.get("/api/complaints")
def list_complaints():
    init_db()
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, description, category, language, location, landmark, severity, status, created_at
            FROM complaints
            ORDER BY id DESC
            """
        )
        rows = cursor.fetchall()
        items = [dict(row) for row in rows]
        return {
            "count": len(items),
            "disclaimer": "All records are stored locally in SQLite only.",
            "complaints": items,
        }
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error while fetching complaints: {str(exc)}",
        )
    finally:
        conn.close()


@app.get("/api/complaints/{complaint_id}", response_model=ComplaintResponse)
def get_complaint(complaint_id: int):
    if complaint_id < 1:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Complaint ID must be a positive integer.")

    init_db()
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(
            """
            SELECT id, description, category, language, location, landmark, severity, status, created_at
            FROM complaints
            WHERE id = ?
            """,
            (complaint_id,),
        )
        row = cursor.fetchone()
        if not row:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Complaint with ID {complaint_id} was not found.",
            )
        data = dict(row)
        data["notice"] = "Record saved locally in SQLite. Not transmitted to municipal authorities."
        return ComplaintResponse(**data)
    except HTTPException:
        raise
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error while retrieving complaint: {str(exc)}",
        )
    finally:
        conn.close()


static_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "static")
app.mount("/static", StaticFiles(directory=static_dir), name="static")


@app.get("/")
def serve_index():
    return FileResponse(os.path.join(static_dir, "index.html"))


if __name__ == "__main__":
    import uvicorn
    init_db()
    uvicorn.run("main:app", host=os.getenv("APP_HOST", "0.0.0.0"), port=int(os.getenv("APP_PORT", "8000")), reload=False)
