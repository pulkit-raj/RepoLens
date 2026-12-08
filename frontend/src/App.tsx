import { useCallback, useEffect, useState } from 'react'
import SearchForm from './SearchForm'
import RepoCard from './RepoCard'
import './App.css'

const API_URL = 'http://127.0.0.1:8000'

type Repository = {
  full_name: string
  description: string | null
  stars: number
  html_url: string
}

type SavedRepository = Repository & { id: number }

export default function App() {
  const [status, setStatus] = useState('Checking…')
  const [message, setMessage] = useState('Connecting to backend…')

  const [repository, setRepository] = useState<Repository | null>(null)
  const [loading, setLoading] = useState(false)
  const [searchError, setSearchError] = useState('')

  const [savedRepos, setSavedRepos] = useState<SavedRepository[]>([])
  const [savedListLoading, setSavedListLoading] = useState(true)
  const [savedListError, setSavedListError] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  useEffect(() => {
    const controller = new AbortController()

    async function checkBackend() {
      try {
        const response = await fetch(`${API_URL}/health`, {
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(`Health check failed (HTTP ${response.status}).`)
        }

        const data = await response.json()
        setStatus(data.status ?? 'Online')
        setMessage(data.application ?? data.app ?? data.message ?? 'RepoLens')
      } catch {
        if (controller.signal.aborted) return
        setStatus('Offline')
        setMessage('Could not connect to backend')
      }
    }

    void checkBackend()
    return () => controller.abort()
  }, [])

  const loadSavedRepos = useCallback(async (signal?: AbortSignal) => {
    setSavedListLoading(true)
    setSavedListError('')

    try {
      const response = await fetch(`${API_URL}/saved-repos`, { signal })

      if (!response.ok) {
        throw new Error(
          `Could not load saved repositories (HTTP ${response.status}).`,
        )
      }

      const repos: SavedRepository[] = await response.json()
      if (!signal?.aborted) setSavedRepos(repos)
    } catch (error) {
      if (signal?.aborted) return

      const info = error instanceof Error
        ? error.message
        : 'Could not load saved repositories.'

      setSavedListError(
        error instanceof TypeError
          ? 'Could not reach RepoLens. Check that FastAPI is running.'
          : info,
      )
    } finally {
      if (!signal?.aborted) setSavedListLoading(false)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void loadSavedRepos(controller.signal)
    return () => controller.abort()
  }, [loadSavedRepos])

  async function searchRepository(query: string) {
    setRepository(null)
    setSearchError('')
    setSaveMessage('')
    setSaveError('')

    const parts = query.split('/').map((part) => part.trim())
    const [owner, repo] = parts

    if (parts.length !== 2 || !owner || !repo) {
      setSearchError('Enter a repository as owner/repo, like octocat/Hello-World.')
      return
    }

    setLoading(true)

    try {
      const encodedOwner = encodeURIComponent(owner)
      const encodedRepo = encodeURIComponent(repo)
      const response = await fetch(`${API_URL}/repos/${encodedOwner}/${encodedRepo}`)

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

  async function saveRepository(result: Repository) {
    const [owner, repo] = result.full_name.split('/')

    setSaving(true)
    setSaveMessage('')
    setSaveError('')

    try {
      const response = await fetch(`${API_URL}/saved-repos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ owner, repo }),
      })

      if (!response.ok) {
        setSaveError(`Could not save ${result.full_name} (HTTP ${response.status}).`)
        return
      }

      setSaveMessage(`Saved ${result.full_name}.`)
      await loadSavedRepos()
    } catch {
      setSaveError('Could not reach RepoLens. Check that FastAPI is running and try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <main className="container">
      <header className="app-header">
        <h1>RepoLens</h1>
        <p>Find GitHub repositories and save them to your collection.</p>
      </header>

      <SearchForm onSearch={searchRepository} loading={loading} />

      {searchError && <p role="alert">{searchError}</p>}

      {repository && (
        <div className="search-result">
          <RepoCard
            name={repository.full_name}
            description={repository.description ?? 'No description provided.'}
            stars={repository.stars}
            url={repository.html_url}
          />
          <button
            type="button"
            disabled={saving || savedListLoading}
            onClick={() => void saveRepository(repository)}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      )}

      {saveMessage && <p role="status">{saveMessage}</p>}
      {saveError && <p role="alert">{saveError}</p>}

      <section aria-labelledby="saved-repos-heading">
        <h2 id="saved-repos-heading">Saved repositories</h2>

        {savedListLoading && <p role="status">Loading saved repositories…</p>}
        {savedListError && <p role="alert">{savedListError}</p>}

        {!savedListLoading && !savedListError && savedRepos.length === 0 && (
          <p>No repositories saved yet.</p>
        )}

        {savedRepos.map((savedRepo) => (
          <RepoCard
            key={savedRepo.id}
            name={savedRepo.full_name}
            description={savedRepo.description ?? 'No description provided.'}
            stars={savedRepo.stars}
            url={savedRepo.html_url}
          />
        ))}
      </section>

      <section className="status-card">
        <h2>Backend Connection</h2>
        <p>Status: <strong>{status}</strong></p>
        <p>Application: {message}</p>
      </section>
    </main>
  )
}