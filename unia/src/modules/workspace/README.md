# Workspace

Which workspace is open and what the person may do in it.

## Pages

- `InvitePage`: Opens an invitation link.

## Components

- `AcceptInvitation`: Joins the workspace.
- `WorkspaceProvider`: Loads the workspaces.
- `WorkspaceSwitcher`: Changes or creates a workspace.

## Hooks

- `useAcceptInvitation`: Join.
- `useCreateWorkspace`: Create.
- `useWorkspace`: The open workspace and `can(role)`.
- `useWorkspaces`: List.

## Good to know

`WorkspaceProvider` wraps every page. `can(role)` only hides controls; the server checks every request. The open workspace is remembered in the browser.
