# Projects

What gets tested: projects, their environments and saved sign-ins, the site map, and test suites with their cases.

## Routes

All start with `/api/v1`. Input types are in `dto/`; unknown fields are refused.

| Route | Input | What it does |
|---|---|---|
| `GET /organizations/:id/projects` | `archived` | List projects with their environments and last runs; archived=true lists archived ones |
| `POST /organizations/:id/projects` | `CreateProjectDto` | Create a project with its first environment |
| `GET /projects/:id` |  | A project with its environments |
| `PATCH /projects/:id` | `UpdateProjectDto` | Rename or describe a project (editor), archive or restore it (admin) |
| `POST /projects/:id/environments` | `CreateEnvironmentDto` | Add an environment (editor) |
| `PATCH /environments/:id` | `UpdateEnvironmentDto` | Change an environment (editor) |
| `DELETE /environments/:id` |  | Delete an environment (admin) |
| `PUT /environments/:id/login` | `SaveLoginDto` | Save sign-in details for the tested site; encrypted and never returned |
| `DELETE /environments/:id/login` |  | Delete the saved sign-in details |
| `GET /environments/:id/pages` |  | The application map: every page found so far |
| `PATCH /pages/:id` | `UpdatePageDto` | Move a page to another module or leave it out of runs (editor) |
| `GET /projects/:id/suites` |  | List the suites of a project |
| `POST /projects/:id/suites` | `SuiteDto` | Create a suite (editor) |
| `GET /suites/:id` |  | A suite with its test cases |
| `PATCH /suites/:id` | `UpdateSuiteDto` | Change a suite (editor) |
| `DELETE /suites/:id` |  | Delete a suite and its test cases (editor) |
| `POST /suites/:id/cases` | `CaseDto` | Add a test case (editor) |
| `PATCH /cases/:id` | `UpdateCaseDto` | Change or switch a test case on or off (editor) |
| `DELETE /cases/:id` |  | Delete a test case (editor) |

| Input | Fields (`?` is optional) |
|---|---|
| `EnvironmentSettingsDto` | `safety?`, `excludedPaths?`, `maxPages?`, `maxDepth?` |
| `CreateEnvironmentDto` | `name`, `type`, `baseUrl`, `authorized`, and those of `EnvironmentSettingsDto` |
| `UpdateEnvironmentDto` | `name?`, and those of `EnvironmentSettingsDto` |
| `CreateProjectDto` | `name`, `description?`, `environment` |
| `UpdateProjectDto` | `name?`, `description?`, `archived?` |
| `SaveLoginDto` | `email`, `password` |
| `UpdatePageDto` | `excluded?`, `module?` |
| `SuiteDto` | `name`, `description?`, `kinds?`, `modules?` |
| `UpdateSuiteDto` | any field of `SuiteDto` |
| `TestStepDto` | `action`, `target?`, `value?` |
| `CaseDto` | `name`, `description?`, `priority?`, `enabled?`, `steps` |
| `UpdateCaseDto` | any field of `CaseDto` |

## Main code

- `ProjectsService`: projects, environments, saved sign-ins and the site map.
- `SuitesService`: suites and test cases.

## Data

`projects`, `environments`, `pages`, `test_suites`, `test_cases`.

## Depends on

`AccessService`, `CryptoModule` for saved sign-ins, `NetworkModule` to refuse private addresses.

## Rules to keep

- An environment's address and type can't be changed. A different deployment is a new environment.
- Production is always safe inspection; the database refuses anything else.
- A saved sign-in is encrypted for its environment (`loginContext`) and never returned. The API only says `hasLogin`.
- A module that a person typed is kept when later runs map the site again.

## Example

```json
{
  "name": "Shop",
  "environment": { "name": "Staging", "type": "staging", "baseUrl": "https://staging.example.com", "authorized": true, "safety": "inspect" }
}
```

`POST /api/v1/organizations/:id/projects` answers with the project and its `environments`.

## Known limits

- Lists of projects, pages and suites are not paged.
- `authorized` records a confirmation. It is no proof that the person owns the site.
- One key (`SECRETS_KEY`) encrypts every saved sign-in, without rotation.

## Tests

`../organizations/tests/access.test.ts`: access, safe inspection and encryption.
