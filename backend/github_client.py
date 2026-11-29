from urllib.parse import quote

import httpx


def fetch_repository(owner: str, repo: str) -> dict:
    owner_part = quote(owner, safe="")
    repo_part = quote(repo, safe="")
    url = f"https://api.github.com/repos/{owner_part}/{repo_part}"

    response = httpx.get(
        url,
        headers={"Accept": "application/vnd.github+json"},
        timeout=5.0,
    )
    response.raise_for_status()
    data = response.json()

    return {
        "id": data["id"],
        "full_name": data["full_name"],
        "description": data["description"],
        "stars": data["stargazers_count"],
        "html_url": data["html_url"],
    }