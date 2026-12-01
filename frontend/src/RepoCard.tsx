type RepoCardProps = {
  name: string
  description: string
  stars: number
  url: string
}

export default function RepoCard({
  name,
  description,
  stars,
  url,
}: RepoCardProps) {
  return (
    <article>
      <h2>{name}</h2>
      <p>{description}</p>
      <p>Stars: {stars.toLocaleString()}</p>
      <a href={url}>View on GitHub</a>
    </article>
  )
}