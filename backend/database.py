import os

import psycopg
from psycopg.rows import dict_row


def connect_db():
    return psycopg.connect(
        os.environ["DATABASE_URL"],
        connect_timeout=5,
        row_factory=dict_row,
    )