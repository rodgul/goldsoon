/**
 * One-time bootstrap: grants the "admin" role to a Clerk account by email.
 * Admin accounts are never self-service (see replit.md roadmap), so this
 * script is how the first Admin gets created. Subsequent Admins should be
 * promoted from the in-app Admin > Accounts page instead of re-running this.
 *
 * Usage:
 *   pnpm --filter @workspace/api-server run bootstrap-admin -- someone@example.com
 */
import { clerkClient } from "@clerk/express";

async function main() {
  const email = process.argv[2];
  if (!email) {
    console.error("Usage: pnpm --filter @workspace/api-server run bootstrap-admin -- <email>");
    process.exit(1);
  }

  const { data: users } = await clerkClient.users.getUserList({ emailAddress: [email] });
  const user = users[0];
  if (!user) {
    console.error(`No Clerk account found for ${email}. Sign up in the app first, then re-run this script.`);
    process.exit(1);
  }

  await clerkClient.users.updateUserMetadata(user.id, {
    publicMetadata: { role: "admin" },
  });

  console.log(`Granted admin role to ${email} (Clerk user ${user.id}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
