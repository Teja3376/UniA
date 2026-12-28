# Organizations

Workspaces: their people, roles, invitations, API keys and activity log. It also owns `AccessService`, which every other module uses to decide who may do what.

## Routes

All start with `/api/v1`. Input types are in `dto/`; unknown fields are refused.

| Route | Input | What it does |
|---|---|---|
| `GET /organizations` |  | My workspaces; the first call creates a personal one |
| `POST /organizations` | `NameDto` | Create a workspace; you become its owner |
| `PATCH /organizations/:id` | `NameDto` | Rename a workspace (admin) |
| `GET /organizations/:id/members` |  | List members |
| `PATCH /organizations/:id/members/:userId` | `ChangeRoleDto` | Change a member's role (owner) |
| `DELETE /organizations/:id/members/:userId` |  | Remove a member (owner), or leave |
| `POST /organizations/:id/invitations` | `InviteDto` | Create a single-use invitation link token, valid for 7 days |
| `POST /invitations/accept` | `AcceptInvitationDto` | Join a workspace with an invitation token |
| `GET /organizations/:id/api-keys` |  | List API keys, without the keys themselves (admin) |
| `POST /organizations/:id/api-keys` | `NameDto` | Create an API key for CI; the full key is shown once |
| `DELETE /organizations/:id/api-keys/:keyId` |  | Revoke an API key (admin) |
| `GET /organizations/:id/audit` |  | The latest 200 activity entries (admin) |

| Input | Fields (`?` is optional) |
|---|---|
| `NameDto` | `name` |
| `InviteDto` | `role` |
| `ChangeRoleDto` | `role` |
| `AcceptInvitationDto` | `token` |

## Main code

- `AccessService.organization / project / owned(…, minimumRole)`: 404 for someone outside the workspace, 403 for a role that is too low.
- `AccessService.audit()`: writes an activity entry.
- `OrganizationsService`: everything behind the routes. `mine()` creates a personal workspace on the first visit.

## Data

`organizations`, `organization_members`, `organization_invitations`, `api_keys`, `audit_events`.

## Depends on

Reads the `Project` entity, because access to anything in a project goes through its workspace. The module is global.

## Rules to keep

- Load rows through `AccessService`, never by id alone.
- Store only hashes of invitation tokens and API keys. Each is shown once.
- A workspace always keeps one owner. Only an owner can invite an admin.

## Example

`POST /api/v1/organizations/:id/invitations` with `{ "role": "editor" }` answers `{ "token": "...", "expiresAt": "2027-01-04T10:00:00.000Z" }`.

## Known limits

- No email is sent; the person who invites shares the link.
- The activity list shows the latest 200 entries, without pages.

## Tests

`tests/access.test.ts` covers every route in the API with a stranger and a viewer, and fails when a new route is missing from it.
