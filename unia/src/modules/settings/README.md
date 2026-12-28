# Settings

Workspace name, people, invitations and activity.

## Pages

- `SettingsPage`: The page.

## Components

- `ActivityPanel`: Who did what.
- `InviteForm`: Creates an invitation link.
- `MembersPanel`: People and roles.

## Hooks

- `useAuditEvents`: Activity.
- `useChangeRole`: Change a role.
- `useCreateInvitation`: Create an invitation.
- `useMembers`: List people.
- `useRemoveMember`: Remove or leave.
- `useRenameWorkspace`: Rename.

## Good to know

What shows depends on the role; the server decides.
