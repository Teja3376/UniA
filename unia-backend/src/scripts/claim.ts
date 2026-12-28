import { createDataSource } from '@/database/data-source';

// Gives someone the sites and runs that existed before workspaces. Usage: npm run claim -- <user-id> [email]
const [userId, email] = process.argv.slice(2);
if (!userId) {
  console.error('Usage: npm run claim -- <user-id> [email]');
  process.exit(1);
}
const db = await createDataSource().initialize();
try {
  const rows = await db.query(
    `INSERT INTO organization_members (organization_id, user_id, email, role)
     SELECT id, $1, $2, 'owner' FROM organizations o WHERE imported
       AND NOT EXISTS (SELECT 1 FROM organization_members m WHERE m.organization_id = o.id)
     RETURNING organization_id`,
    [userId, email ?? null],
  );
  console.log(rows.length > 0 ? 'Done. The Imported workspace is now yours.' : 'Nothing to claim: it does not exist or already has an owner.');
} finally {
  await db.destroy();
}
