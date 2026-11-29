import httpx
from fastapi import FastAPI, HTTPException;
from fastapi.middleware.cors import CORSMiddleware
from backend.github_client import fetch_repository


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