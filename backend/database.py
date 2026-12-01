import os
import psycopg
from psycopg.rows import dict_row

def connect_db():
    return psycopg.connect(
        host="localhost",
        port=5432,
        dbname="repolens",
        user="postgres",
        password=os.environ.get("REPOLENS_DB_PASSWORD", ""),
        connect_timeout=5,
        row_factory=dict_row,
    )