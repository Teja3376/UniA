# Auth

Decides who is calling. Every route needs a Neon Auth JWT unless its controller is marked `@Public()`.

## Main code

- `NeonJwtVerifier.verify(token)`: checks the signature against `AUTH_JWKS_URL`, the expiry, and the issuer and audience when they are set. Returns `{ userId, email }`.
- `JwtAuthGuard`: the global guard. It puts the user on the request; controllers read it with `@CurrentUser()`.

## Depends on

Settings `AUTH_JWKS_URL`, `AUTH_ISSUER`, `AUTH_AUDIENCE`. No other feature module.

## Rules to keep

- A controller marked `@Public()` must bring its own guard.
- Never log a token.

## Example

`Authorization: Bearer <jwt>`. Without a valid one the answer is 401.

## Known limits

If `AUTH_ISSUER` or `AUTH_AUDIENCE` is empty, that check is skipped and the API logs a warning.

## Tests

`../organizations/tests/access.test.ts`: missing, expired and foreign tokens.
