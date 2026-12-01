import httpx
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from backend.github_client import fetch_repository
import psycopg
from pydantic import BaseModel
from backend.database import connect_db


app = FastAPI(
    title="RepoLens API",
    description="AI-powered Codebase Intelligence Platform",
    version="0.1.0"
)

# Allow our React frontend to communicate with the backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "Welcome to RepoLens API",
        "status": "running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "RepoLens"
    }

@app.get("/repos/{owner}/{repo}")
def get_repository(owner: str, repo: str) -> dict:
    try:
        return fetch_repository(owner, repo)
    except httpx.TimeoutException as exc:
        raise HTTPException(504, "GitHub took too long to respond. Try again.") from exc
    except httpx.HTTPStatusError as exc:
        response = exc.response

        if response.status_code == 404:
            raise HTTPException(404, "Public GitHub repository not found.") from exc

        if response.status_code == 429 or (
            response.status_code == 403
            and (
                response.headers.get("x-ratelimit-remaining") == "0"
                or "retry-after" in response.headers
                or "rate limit" in response.text.lower()
            )
        ):
            raise HTTPException(429, "GitHub rate limit reached. Try again later.") from exc

        raise HTTPException(502, "GitHub could not complete the lookup.") from exc
    except httpx.RequestError as exc:
        raise HTTPException(502, "Could not connect to GitHub.") from exc

    
class SaveRepoRequest(BaseModel):
    owner: str
    repo: str


@app.post("/saved-repos")
def save_repository(request: SaveRepoRequest):
    repository = get_repository(request.owner, request.repo)

    try:
        with connect_db() as connection:
            saved_repo = connection.execute(
                """
                INSERT INTO saved_repos (id, full_name, description, stars, html_url)
                VALUES (%(id)s, %(full_name)s, %(description)s, %(stars)s, %(html_url)s)
                ON CONFLICT (id) DO UPDATE SET
                    full_name = EXCLUDED.full_name,
                    description = EXCLUDED.description,
                    stars = EXCLUDED.stars,
                    html_url = EXCLUDED.html_url
                RETURNING id, full_name, description, stars, html_url
                """,
                repository,
            ).fetchone()
    except psycopg.Error as error:
        raise HTTPException(
            status_code=500, detail="Could not save the repository."
        ) from error

    return saved_repo


@app.get("/saved-repos")
def list_saved_repositories():
    try:
        with connect_db() as connection:
            return connection.execute(
                """
                SELECT id, full_name, description, stars, html_url
                FROM saved_repos
                ORDER BY full_name, id
                """
            ).fetchall()
    except psycopg.Error as error:
        raise HTTPException(
            status_code=500, detail="Could not list saved repositories."
        ) from error    