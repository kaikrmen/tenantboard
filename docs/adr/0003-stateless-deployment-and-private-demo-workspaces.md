# 3. Stateless instances and a private workspace for each visitor

Status: accepted

## Context

The live demo runs on Vercel Functions. Instances start and stop at any time, share nothing and have no background threads. The demo is public, and visitors must not be able to spoil it for each other.

## Decision

- All state is in PostgreSQL. The embedded PGlite database is a development dependency for the quick start and the tests, and is not part of a deployment.
- Entering the demo creates a new workspace that expires after two hours. It holds at most 100 cards per board and 5 active API keys.
- At most 300 demo workspaces can be alive. The count is taken in the database, so it holds across instances. Two requests at the same moment can exceed it by a few, which is fine for a safety limit.
- Expired workspaces stop working at once, because every sign-in checks the expiry time. Deleting their rows can wait: it happens when the next visitor enters, and once a day from a cron job.
- The request rate limit is kept in memory for each instance. It is named as such in the code and in the README.

## Consequences

- No shared cache or queue is needed.
- Moving to another host needs no code change: the same app runs from the Dockerfile.
- The request rate limit is weak protection against a distributed flood. That belongs in the firewall in front of the app.
