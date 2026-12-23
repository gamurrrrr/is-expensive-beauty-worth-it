"""
STEP 2: RUN THE SQL QUESTIONS
-----------------------------
What this does: opens the database made in step 1, asks each question written
in 2_questions.sql, and saves every answer as its own spreadsheet (CSV) file.

Why SQLite: it is a full SQL database in one small file, it is free, and there
is nothing to install or sign up for.
"""
import re
import sqlite3
import pandas as pd

with open("2_questions.sql") as f:
    sql_text = f.read()

with sqlite3.connect("data/beauty.db") as db:
    for part in re.split(r"^-- name:\s*", sql_text, flags=re.MULTILINE)[1:]:
        name, query = part.split("\n", 1)
        answer = pd.read_sql(query, db)
        answer.to_csv(f"output/{name.strip()}.csv", index=False)
        print(f"\n{name.strip()} ({len(answer)} rows)")
        print(answer.head(12).to_string(index=False))
