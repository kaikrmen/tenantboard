# 2. REST and MCP are two doors to one service layer

Status: accepted

## Context

A person uses the board in a browser. An assistant uses it over the Model Context Protocol (MCP). Two separate implementations would drift apart: a limit added to one, a permission check forgotten in the other.

## Decision

- Services receive an `Actor`: a tenant, a name and a set of permissions. They do not know if it came from a cookie or from an API key.
- A role maps to a set of permissions. The scopes of an API key are permissions too, so both kinds of caller pass the same check.
- MCP tools reuse the same Zod input schemas as the REST routes.
- The MCP endpoint is stateless. Each request carries its key and gets a fresh server object, so any instance can answer it and nothing needs to be shared between instances.
- API keys can only hold `board:read` and `card:write`. Deleting cards, reading the audit log and managing keys stay with people.

## Consequences

- A rule added to a service applies to both doors at once. The test suite runs the official MCP client against a real HTTP server to prove it.
- The server cannot push changes to an assistant. It has to ask again.
- Key authentication is simple to set up but is not the OAuth flow that the MCP specification describes for public servers. See the limitations in the README.
