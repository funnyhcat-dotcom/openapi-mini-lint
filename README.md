# openapi-mini-lint

Tiny OpenAPI linter for common documentation quality issues.

Use it when you want a fast, dependency-free sanity check before publishing API docs, generating clients, or sharing an OpenAPI file with teammates.

## Quick start

```bash
npx openapi-mini-lint openapi.json
```

```bash
# fail CI on errors
npx openapi-mini-lint openapi.json --fail-on error

# markdown report
npx openapi-mini-lint openapi.json --format markdown > OPENAPI_LINT.md
```

## Checks

- `openapi` / `swagger` version exists
- `info.title` and `info.version`
- paths exist and start with `/`
- operation summary/description
- operationId
- responses and 2xx success responses
- path parameters are defined and `required: true`
- request/response media types include schemas where expected

## License

MIT
