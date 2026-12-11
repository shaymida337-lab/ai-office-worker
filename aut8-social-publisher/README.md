# AUT8 Social Publisher (P0)
`python publisher.py init` → edit groups.sample.csv → `import groups.csv` → `run` (Task Scheduler: `install-task.ps1`) → `serve` (approval queue at 127.0.0.1:8765).
Env: OLLAMA_URL, OLLAMA_MODEL, AUT8_SOCIAL_DB, token env vars named per group (`token_env`). Test: `python tests/e2e_test.py` (mock Ollama + mock Graph).
Facebook Groups have no posting API → groups are manual approval queue only; auto-publish is only for Pages you admin via Graph API.
