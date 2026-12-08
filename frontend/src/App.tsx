
import { useEffect, useState } from "react";
import "./App.css";
import SearchForm from './SearchForm'
import RepoCard from './RepoCard'

type Repository = {
  full_name: string
  description: string | null
  stars: number
  html_url: string
}

function App() {
  const [status, setStatus] = useState("Checking...");
  const [message, setMessage] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/health")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend request failed");
        }
        return response.json();
      })
      .then((data) => {
        setStatus(data.status);
        setMessage(data.application);
      })
      .catch(() => {
        setStatus("Offline");
        setMessage("Could not connect to backend");
      });
  }, []);
  const [repository, setRepository] = useState<Repository | null>(null)
  const [loading, setLoading] = useState(false)
  const [searchError, setSearchError] = useState('')

  async function searchRepository(query: string) {
    setRepository(null)
    setSearchError('')

    const parts = query.split('/').map((part) => part.trim())
    const [owner, repo] = parts

    if (parts.length !== 2 || !owner || !repo) {
      setSearchError('Enter a repository as owner/repo, like octocat/Hello-World.')
      return
    }

    setLoading(true)

    try {
      const path = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`
      const response = await fetch(`http://127.0.0.1:8000${path}`)

      if (!response.ok) {
        setSearchError(
          response.status === 404
            ? `Repository "${owner}/${repo}" was not found.`
            : `The API could not complete the search (HTTP ${response.status}).`,
        )
        return
      }

      const result: Repository = await response.json()
      setRepository(result)
    } catch {
      setSearchError('Could not reach the RepoLens API. Check that FastAPI is running.')
    } finally {
      setLoading(false)
    }
  }
  return (
    <main className="container">
      <h1>RepoLens</h1>

      <SearchForm onSearch={searchRepository} loading={loading} />

      {searchError && <p role="alert">{searchError}</p>}

      {repository && (
        <RepoCard
          name={repository.full_name}
          description={repository.description ?? 'No description provided.'}
          stars={repository.stars}
          url={repository.html_url}
        />
      )}

      <p>AI-powered Codebase Intelligence Platform</p>

      <section className="status-card">
        <h2>Backend Connection</h2>
        <p>Status: <strong>{status}</strong></p>
        <p>Application: {message}</p>
      </section>
    </main>
  );
}

export default App;
