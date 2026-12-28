# Projects

Projects with their environments, saved sign-ins, site map and settings.

## Pages

- `NewProjectPage`: Create a project with its first environment.
- `ProjectPage`: One project, in tabs.
- `ProjectsPage`: All projects.

## Components

- `EnvironmentDialog`: Add or change an environment.
- `EnvironmentFields`: The fields both environment forms share.
- `EnvironmentsTab`: Environments and their limits.
- `LoginDialog`: Save or remove a sign-in.
- `ModuleInput`: Changes a page's module.
- `ProjectRunsTab`: Latest runs.
- `ProjectSettingsTab`: Rename, archive, restore.
- `SiteMapTab`: Pages found, their module, and leaving them out.

## Hooks

- `useArchiveProject`: Archive or restore.
- `useCreateProject`: Create.
- `useDeleteEnvironment`: Delete an environment.
- `useDeleteLogin`: Remove a sign-in.
- `usePages`: The site map.
- `useProject`: One project.
- `useProjects`: List projects.
- `useSaveEnvironment`: Add or change an environment.
- `useSaveLogin`: Save a sign-in.
- `useUpdatePage`: Change a page.
- `useUpdateProject`: Rename or describe.

## Good to know

The project page keeps its tab in the address (`?tab=`). It shows the runs and suites modules in two of its tabs.
