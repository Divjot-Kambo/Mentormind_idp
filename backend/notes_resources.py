import os
import re
from html.parser import HTMLParser
from datetime import datetime, timezone
from typing import Literal
from urllib.parse import parse_qs, urlsplit
from uuid import UUID, uuid4

import httpx
from fastapi import APIRouter, HTTPException
from pydantic import AnyHttpUrl, BaseModel, Field, field_validator
from sqlalchemy import DateTime, String, Text, UniqueConstraint, create_engine, select
from sqlalchemy.dialects.postgresql import UUID as PGUUID
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql+psycopg://mentormind:mentormind@localhost:5432/mentormind")

resource_engine = create_engine(DATABASE_URL, pool_pre_ping=True)
ResourceSession = sessionmaker(resource_engine, expire_on_commit=False)
resources_router = APIRouter(prefix="/api/notes-resources", tags=["Notes & Resources"])

ResourceCategory = Literal["free_books", "pyq_bank", "study_material", "research_papers", "practice_questions", "video_lectures"]
Availability = Literal["Free", "Paid", "Restricted", "Unknown"]
Relevance = Literal["High", "Medium", "Low"]
CATEGORY_NAMES = {
    "free_books": "Free books",
    "pyq_bank": "PYQ banks",
    "study_material": "Study material",
    "research_papers": "Research papers",
    "practice_questions": "Practice questions",
    "video_lectures": "Video lectures (YouTube)",
}
AVAILABILITY_ORDER = {"Free": 0, "Unknown": 1, "Restricted": 2, "Paid": 3}
RELEVANCE_ORDER = {"High": 0, "Medium": 1, "Low": 2}


class ResourceBase(DeclarativeBase):
    pass


class ResourceBookmark(ResourceBase):
    __tablename__ = "notes_resource_bookmarks"
    __table_args__ = (UniqueConstraint("url", name="uq_notes_resource_bookmarks_url"),)
    id: Mapped[UUID] = mapped_column(PGUUID(as_uuid=True), primary_key=True, default=uuid4)
    title: Mapped[str] = mapped_column(String(400), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    publisher: Mapped[str | None] = mapped_column(String(300), nullable=True)
    source_website: Mapped[str] = mapped_column(String(255), nullable=False)
    availability: Mapped[str] = mapped_column(String(20), nullable=False)
    relevance: Mapped[str] = mapped_column(String(20), nullable=False)
    url: Mapped[str] = mapped_column(Text, nullable=False)
    subject_topic: Mapped[str] = mapped_column(String(240), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False, default=lambda: datetime.now(timezone.utc))


class ResourceSearchRequest(BaseModel):
    subject_topic: str = Field(min_length=2, max_length=240)
    categories: list[ResourceCategory] = Field(min_length=1, max_length=6)
    degree: str | None = Field(default=None, max_length=160)
    level: Literal["beginner", "intermediate", "advanced"] | None = None

    @field_validator("subject_topic")
    @classmethod
    def normalize_subject(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Enter a subject, topic, or course name.")
        return value


class BookmarkRequest(BaseModel):
    title: str = Field(min_length=1, max_length=400)
    description: str = Field(max_length=4000)
    category: ResourceCategory
    publisher: str | None = Field(default=None, max_length=300)
    source_website: str = Field(min_length=1, max_length=255)
    availability: Availability
    relevance: Relevance
    url: AnyHttpUrl
    subject_topic: str = Field(min_length=2, max_length=240)


def initialize_resource_storage() -> None:
    ResourceBase.metadata.create_all(resource_engine)


class SearchResultParser(HTMLParser):
    """Read DuckDuckGo's public HTML results without inventing source data."""

    def __init__(self) -> None:
        super().__init__()
        self.results: list[dict[str, str]] = []
        self._current: dict[str, str] | None = None
        self._capture: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr = dict(attrs)
        classes = (attr.get("class") or "").split()
        if tag == "a" and "result__a" in classes:
            href = attr.get("href") or ""
            query = parse_qs(urlsplit(href).query)
            target = query.get("uddg", [href])[0]
            parsed = urlsplit(target)
            if parsed.scheme in {"http", "https"} and parsed.netloc:
                self._current = {"url": target, "title": "", "description": ""}
                self.results.append(self._current)
                self._capture = "title"
        elif self._current and tag in {"a", "div"} and "result__snippet" in classes:
            self._capture = "description"

    def handle_data(self, data: str) -> None:
        if self._current and self._capture:
            current = self._current[self._capture]
            self._current[self._capture] = (current + " " + data).strip()

    def handle_endtag(self, tag: str) -> None:
        if tag == "a" and self._capture == "title":
            self._capture = None
        elif tag == "div" and self._capture == "description":
            self._capture = None


CATEGORY_QUERIES = {
    "free_books": 'open textbook free book',
    "pyq_bank": 'previous year question papers exam university',
    "study_material": 'university course notes lecture material',
    "research_papers": 'research papers scholarly articles',
    "practice_questions": 'practice problems exercises question bank',
    "video_lectures": 'site:youtube.com lecture playlist',
}


def search_query(request: ResourceSearchRequest, category: str) -> str:
    pieces = [request.subject_topic]
    if request.degree:
        pieces.append(request.degree)
    if request.level:
        pieces.append({"beginner": "introductory", "intermediate": "undergraduate", "advanced": "advanced"}[request.level])
    pieces.append(CATEGORY_QUERIES[category])
    # Prefer university and open-access material while allowing global resources usable in India.
    pieces.append("India university open access")
    return " ".join(pieces)


def resource_records(search_results: list[dict[str, str]], category: str, subject: str) -> list[dict]:
    found: list[dict] = []
    subject_terms = {term.casefold() for term in re.findall(r"[\w+#.-]+", subject) if len(term) > 2}
    for result in search_results:
        url = result["url"].strip()
        parsed = urlsplit(url)
        if parsed.scheme not in {"http", "https"} or not parsed.netloc:
            continue
        title = re.sub(r"\s+", " ", result.get("title", "")).strip()
        description = re.sub(r"\s+", " ", result.get("description", "")).strip()
        if len(title) < 3:
            continue
        haystack = f"{title} {description} {parsed.hostname}".casefold()
        overlap = sum(term in haystack for term in subject_terms)
        relevance = "High" if overlap >= max(1, min(2, len(subject_terms))) else "Medium" if overlap else "Low"
        host = (parsed.hostname or parsed.netloc).removeprefix("www.")
        # Search snippets do not prove access terms; report availability conservatively.
        availability = "Free" if any(token in haystack for token in ("open access", "free textbook", "free book", "open textbook", "free download")) else "Unknown"
        found.append({
            "id": str(uuid4()), "title": title[:400],
            "description": description[:1200] or f"Search result related to {subject}.",
            "category": category, "category_label": CATEGORY_NAMES[category],
            "publisher": None, "source_website": host, "availability": availability,
            "relevance": relevance, "url": url, "subject_topic": subject, "bookmarked": False,
        })
    found.sort(key=lambda item: (RELEVANCE_ORDER[item["relevance"]], AVAILABILITY_ORDER[item["availability"]], item["title"].casefold()))
    return found[:3]


@resources_router.post("/search")
async def search_resources(request: ResourceSearchRequest) -> dict:
    results: list[dict] = []
    try:
        async with httpx.AsyncClient(timeout=180) as client:
            for category in request.categories:
                response = await client.get("https://html.duckduckgo.com/html/", params={"q": search_query(request, category)}, headers={"User-Agent": "MentorMindAI/1.0 (academic resource search)"})
                response.raise_for_status()
                parser = SearchResultParser()
                parser.feed(response.text)
                results.extend(resource_records(parser.results, category, request.subject_topic))
    except httpx.HTTPStatusError as exc:
        raise HTTPException(status_code=502, detail=f"Free web search returned HTTP {exc.response.status_code}. Please try again later.") from exc
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=502, detail=f"Free web search is temporarily unavailable: {str(exc)[:250] or type(exc).__name__}") from exc
    # Remove duplicate URLs across categories, preserving the first category match.
    unique: dict[str, dict] = {}
    for item in results:
        unique.setdefault(item["url"], item)
    results = list(unique.values())
    results.sort(key=lambda item: (RELEVANCE_ORDER[item["relevance"]], AVAILABILITY_ORDER[item["availability"]], item["category_label"], item["title"].casefold()))
    return {"subject_topic": request.subject_topic, "results": results, "result_count": len(results)}


def serialize_bookmark(row: ResourceBookmark) -> dict:
    return {
        "id": str(row.id), "title": row.title, "description": row.description,
        "category": row.category, "category_label": CATEGORY_NAMES.get(row.category, row.category),
        "publisher": row.publisher, "source_website": row.source_website,
        "availability": row.availability, "relevance": row.relevance,
        "url": row.url, "subject_topic": row.subject_topic,
        "bookmarked": True, "created_at": row.created_at.isoformat(),
    }


@resources_router.get("/bookmarks")
def list_bookmarks() -> list[dict]:
    with ResourceSession() as db:
        rows = db.scalars(select(ResourceBookmark).order_by(ResourceBookmark.created_at.desc())).all()
        return [serialize_bookmark(row) for row in rows]


@resources_router.post("/bookmarks", status_code=201)
def add_bookmark(request: BookmarkRequest) -> dict:
    normalized_url = str(request.url)
    parsed = urlsplit(normalized_url)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise HTTPException(status_code=422, detail="The resource URL must be an HTTP or HTTPS address.")
    with ResourceSession() as db:
        existing = db.scalar(select(ResourceBookmark).where(ResourceBookmark.url == normalized_url))
        if existing:
            return serialize_bookmark(existing)
        row = ResourceBookmark(
            title=request.title.strip(), description=request.description.strip(), category=request.category,
            publisher=request.publisher.strip() if request.publisher else None,
            source_website=request.source_website.strip(), availability=request.availability,
            relevance=request.relevance, url=normalized_url, subject_topic=request.subject_topic.strip(),
        )
        db.add(row)
        db.commit()
        db.refresh(row)
        return serialize_bookmark(row)


