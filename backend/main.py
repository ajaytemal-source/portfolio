import json
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, RedirectResponse

BACKEND = Path(__file__).resolve().parent
FRONTEND = BACKEND.parent / "frontend"
DATA_PATH = BACKEND / "data" / "thoughts.json"
STATIC_EXT = {".html", ".css", ".js"}

app = FastAPI(title="portfolio")


def load_thoughts():
    return json.loads(DATA_PATH.read_text(encoding="utf-8"))


def as_list_item(thought):
    return {key: thought[key] for key in ("slug", "title", "date", "author", "featured")}


@app.get("/api/thoughts")
def list_thoughts(featured: bool | None = None):
    thoughts = load_thoughts()
    if featured is True:
        thoughts = [thought for thought in thoughts if thought.get("featured")]
    return [as_list_item(thought) for thought in thoughts]


@app.get("/api/thoughts/{slug}")
def get_thought(slug: str):
    for thought in load_thoughts():
        if thought["slug"] == slug:
            return thought
    raise HTTPException(status_code=404, detail="Thought not found")


@app.get("/blog-01.html")
def old_blog_post():
    return RedirectResponse("/thought.html?slug=lorem-ipsum-dolor-sit-amet")


@app.get("/")
def home():
    return FileResponse(FRONTEND / "index.html")


@app.get("/{name}")
def static_file(name: str):
    path = FRONTEND / name
    if path.suffix.lower() not in STATIC_EXT or not path.is_file():
        raise HTTPException(status_code=404, detail="Not found")
    return FileResponse(path)
