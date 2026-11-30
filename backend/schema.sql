CREATE TABLE IF NOT EXISTS saved_repos (
    id BIGINT PRIMARY KEY,
    full_name TEXT NOT NULL,
    description TEXT,
    stars INTEGER NOT NULL,
    html_url TEXT NOT NULL
);