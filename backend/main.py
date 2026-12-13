import json
import os
from datetime import date, datetime, timedelta, timezone
from typing import Literal
from uuid import UUID as PythonUUID, uuid4

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field, field_validator
from sqlalchemy import Date, DateTime, Integer, String, create_engine, select
from sqlalchemy.dialects.postgresql import JSONB, UUID as PGUUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://mentormind:mentormind@localhost:5432/mentormind")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.8-flash")
FRONTEND_ORIGIN = os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")
engine = create_engine(DATABASE_URL, pool_pre_ping=True)
Session = sessionmaker(engine, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


class RoadmapRecord(Base):
    __tablename__ = "aim_roadmaps"
    id: Mapped[PythonUUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    goal: Mapped[str] = mapped_column(String(180), nullable=False)
    deadline: Mapped[date] = mapped_column(Date, nullable=False)
    daily_minutes: Mapped[int] = mapped_column(Integer, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    short_timeline: Mapped[bool] = mapped_column(nullable=False, default=False)
    timeline_warning: Mapped[str] = mapped_column(String(500), nullable=False, default="")
    days: Mapped[list] = mapped_column(JSONB, nullable=False)


class MissionRequest(BaseModel):
    goal: str = Field(min_length=2, max_length=180)
    start_date: date
    deadline: date
    daily_minutes: int = Field(ge=30, le=720)
    current_level: Literal["beginner", "some", "intermediate"]

    @field_validator("goal")
    @classmethod
    def normalize_goal(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Enter an engineering goal or subject.")
        return value


class TaskUpdate(BaseModel):
    done: bool


class GeneratedTask(BaseModel):
    title: str
    kind: Literal["learn", "revise", "practice"]
    minutes: int = Field(ge=5, le=720)
    guidance: str


class GeneratedDay(BaseModel):
    date: date
    tasks: list[GeneratedTask]


class GeneratedRoadmap(BaseModel):
    is_engineering_goal: bool
    days: list[GeneratedDay]
    short_timeline: bool
    timeline_warning: str


def serialize(row: RoadmapRecord) -> dict:
    return {
        "id": str(row.id), "goal": row.goal, "deadline": row.deadline.isoformat(),
        "daily_minutes": row.daily_minutes, "created_at": row.created_at.isoformat(),
        "completed_at": row.completed_at.isoformat() if row.completed_at else None,
        "short_timeline": row.short_timeline, "timeline_warning": row.timeline_warning,
        "days": row.days,
    }


async def make_plan(request: MissionRequest) -> tuple[list[dict], bool, str]:
    if not GEMINI_API_KEY:
        raise HTTPException(status_code=503, detail="Gemini is not configured. Add GEMINI_API_KEY to backend/.env and restart the service.")
    start_date = request.start_date
    if request.deadline < start_date:
        raise HTTPException(status_code=422, detail="Choose today or a future date for your deadline.")
    day_count = (request.deadline - start_date).days + 1
    date_list = [start_date + timedelta(days=i) for i in range(day_count)]
    previous_titles: list[str] = []
    output = []
    timeline_warning = ""
    short_timeline = False
    schema = {
        "type": "OBJECT", "required": ["is_engineering_goal", "days", "short_timeline", "timeline_warning"], "properties": {
            "is_engineering_goal": {"type": "BOOLEAN"},
            "short_timeline": {"type": "BOOLEAN"}, "timeline_warning": {"type": "STRING"},
            "days": {"type": "ARRAY", "items": {
                "type": "OBJECT", "required": ["date", "tasks"], "properties": {"date": {"type": "STRING"}, "tasks": {"type": "ARRAY", "items": {
                    "type": "OBJECT", "required": ["title", "kind", "minutes", "guidance"], "properties": {
                        "title": {"type": "STRING"}, "kind": {"type": "STRING", "enum": ["learn", "revise", "practice"]},
                        "minutes": {"type": "INTEGER"}, "guidance": {"type": "STRING"}
                    }
                }}}
            }}
        }
    }
    async with httpx.AsyncClient(timeout=120) as client:
      for offset in range(0, day_count, 28):
        date_chunk = date_list[offset:offset + 28]
        expected_dates = {item.isoformat() for item in date_chunk}
        prompt = f"""You are an evidence-conscious engineering study planner. Create an achievable daily roadmap for an engineering subject, engineering exam goal, or its supporting mathematics and sciences. If the goal is unrelated to engineering or its foundations, set is_engineering_goal=false and return an empty days array. Do not invent exam-specific syllabus claims; if the goal is broad, select a standard prerequisite-first core and state the scope in task guidance. If time is short for the stated goal, prioritize foundational/high-yield concepts and set short_timeline=true with a candid, encouraging warning.

GOAL: {request.goal}
CURRENT LEVEL: {request.current_level}
DEADLINE: {request.deadline.isoformat()}
AVAILABLE STUDY TIME PER DAY: {request.daily_minutes} minutes (hard maximum; count every task)
TOTAL AVAILABLE DAYS: {day_count}
DATES FOR THIS PART (include every date exactly once): {', '.join(d.isoformat() for d in date_chunk)}
Topics already scheduled in earlier parts (continue after these without repeating new-learning topics): {', '.join(previous_titles[-40:]) or 'None'}

Return a practical sequence from prerequisites to harder concepts. Every day must include 1-4 tasks and daily task minutes must not exceed {request.daily_minutes}. Across the plan, include new learning, spaced revision of earlier topics, and self-directed practice (suggest an MCQ set, PYQs, oral recall, or a small project; never claim the site will administer a test). Revision must refer to material already introduced. Include a final review/practice near the deadline. Tasks should fit the stated time, use concrete engineering topic names, and avoid vague filler. Use all available dates even for a short plan; shorter days can be used for revision and restudy. The user has not provided other commitments, so do not assume extra time.

Return only JSON matching this shape: {{"is_engineering_goal":true,"short_timeline":false,"timeline_warning":"", "days":[{{"date":"YYYY-MM-DD","tasks":[{{"title":"...","kind":"learn|revise|practice","minutes":30,"guidance":"One concrete action and a completion target."}}]}}]}}"""
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent"
        try:
            response = await client.post(url, headers={"x-goog-api-key": GEMINI_API_KEY}, json={
                "contents": [{"parts": [{"text": prompt}]}],
                "generationConfig": {"responseMimeType": "application/json", "responseSchema": schema, "temperature": 0.2, "maxOutputTokens": 16000},
            })
            response.raise_for_status()
            content = response.json()["candidates"][0]["content"]["parts"][0]["text"]
            parsed = GeneratedRoadmap.model_validate(json.loads(content))
        except httpx.HTTPStatusError as exc:
            raise HTTPException(status_code=502, detail="Gemini could not generate the roadmap. Check the configured model and API key, then try again.") from exc
        except (httpx.HTTPError, KeyError, IndexError, ValueError) as exc:
            raise HTTPException(status_code=502, detail="Gemini returned an unusable roadmap. Please try again.") from exc
        if not parsed.is_engineering_goal:
            raise HTTPException(status_code=422, detail="Aim Tracker currently supports engineering subjects and their supporting mathematics and sciences.")
        if len(parsed.days) != len(date_chunk) or {day.date.isoformat() for day in parsed.days} != expected_dates:
            raise HTTPException(status_code=502, detail="Gemini returned an incomplete calendar. Please try generating this roadmap again.")
        if offset == 0:
            short_timeline = parsed.short_timeline
            timeline_warning = parsed.timeline_warning[:500]
        for day in sorted(parsed.days, key=lambda item: item.date):
            if not 1 <= len(day.tasks) <= 4 or sum(task.minutes for task in day.tasks) > request.daily_minutes:
                raise HTTPException(status_code=502, detail="Gemini returned a day's work above your available study time. Please try again.")
            tasks = [{**task.model_dump(), "id": str(uuid4()), "done": False} for task in day.tasks]
            output.append({"date": day.date.isoformat(), "tasks": tasks})
            previous_titles.extend(task.title for task in day.tasks if task.kind == "learn")
    return output, short_timeline, timeline_warning


app = FastAPI(title="MentorMind Aim Tracker API")
app.add_middleware(CORSMiddleware, allow_origins=[FRONTEND_ORIGIN], allow_credentials=False, allow_methods=["GET", "POST", "PATCH", "DELETE"], allow_headers=["Content-Type"])

if __package__:
    from .ai_tutor import initialize_tutor_storage, tutor_router
    from .notes_resources import initialize_resource_storage, resources_router
else:
    from ai_tutor import initialize_tutor_storage, tutor_router
    from notes_resources import initialize_resource_storage, resources_router

app.include_router(tutor_router)
app.include_router(resources_router)


@app.on_event("startup")
def create_tables() -> None:
    Base.metadata.create_all(engine)


@app.on_event("startup")
def create_tutor_tables() -> None:
    initialize_tutor_storage()


@app.on_event("startup")
def create_resource_tables() -> None:
    initialize_resource_storage()


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "gemini_configured": bool(GEMINI_API_KEY)}


@app.get("/api/roadmaps")
def list_roadmaps() -> list[dict]:
    with Session() as db:
        rows = db.scalars(select(RoadmapRecord).order_by(RoadmapRecord.created_at.desc())).all()
        return [serialize(row) for row in rows]


@app.post("/api/roadmaps", status_code=201)
async def create_roadmap(request: MissionRequest) -> dict:
    days, short_timeline, timeline_warning = await make_plan(request)
    with Session() as db:
        row = RoadmapRecord(goal=request.goal.strip(), deadline=request.deadline, daily_minutes=request.daily_minutes, days=days, short_timeline=short_timeline, timeline_warning=timeline_warning)
        db.add(row)
        db.commit()
        db.refresh(row)
        return serialize(row)


@app.patch("/api/roadmaps/{roadmap_id}/tasks/{task_id}")
def update_task(roadmap_id: str, task_id: str, update: TaskUpdate) -> dict:
    with Session() as db:
        try:
            row = db.get(RoadmapRecord, PythonUUID(roadmap_id))
        except ValueError as exc:
            raise HTTPException(status_code=404, detail="Roadmap not found.") from exc
        if row is None:
            raise HTTPException(status_code=404, detail="Roadmap not found.")
        if row.completed_at:
            raise HTTPException(status_code=409, detail="This roadmap is complete and is now in history.")
        changed = False
        days = json.loads(json.dumps(row.days))
        for day in days:
            for task in day["tasks"]:
                if task["id"] == task_id:
                    task["done"] = update.done
                    changed = True
        if not changed:
            raise HTTPException(status_code=404, detail="Task not found.")
        if all(task["done"] for day in days for task in day["tasks"]):
            row.completed_at = datetime.now(timezone.utc)
        row.days = days
        db.commit()
        db.refresh(row)
        return serialize(row)


@app.delete("/api/roadmaps/{roadmap_id}", status_code=204)
def delete_roadmap(roadmap_id: str) -> Response:
    with Session() as db:
        try:
            row = db.get(RoadmapRecord, PythonUUID(roadmap_id))
        except ValueError as exc:
            raise HTTPException(status_code=404, detail="Roadmap not found.") from exc
        if row is None:
            raise HTTPException(status_code=404, detail="Roadmap not found.")
        db.delete(row)
        db.commit()
    return Response(status_code=204)
