import { useState } from 'react'

export default function SearchForm() {
  const [query, setQuery] = useState('')

  return (
    <form onSubmit={(event) => event.preventDefault()}>
      <label htmlFor="repo-search">Search for a GitHub repository</label>
      <input
        id="repo-search"
        type="search"
        placeholder="fastapi/fastapi"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
    </form>
  )
}