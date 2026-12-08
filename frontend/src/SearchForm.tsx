import { useState } from 'react'

type SearchFormProps = {
  onSearch: (query: string) => void
  loading: boolean
}

export default function SearchForm({ onSearch, loading }: SearchFormProps) {
  const [query, setQuery] = useState('')

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!loading) onSearch(query)
      }}
    >
      <label htmlFor="repo-search">GitHub repository</label>
      <input
        id="repo-search"
        type="search"
        placeholder="octocat/Hello-World"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Searching…' : 'Search'}
      </button>
    </form>
  )
}