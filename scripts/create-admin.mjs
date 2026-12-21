// Creates the first admin account.
// Usage: node --env-file=.env.local scripts/create-admin.mjs "Full Name" admin@yourdomain.com "StrongPassword123"
import { createClient } from "@supabase/supabase-js";

const [name, email, password] = process.argv.slice(2);
if (!name || !email || !password) {
  console.error('Usage: node --env-file=.env.local scripts/create-admin.mjs "Full Name" email password');
  process.exit(1);
}
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) { console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }

const db = createClient(url, key, { auth: { persistSession: false } });
const { data, error } = await db.auth.admin.createUser({
  email, password, email_confirm: true, user_metadata: { full_name: name, role: "admin" },
});
if (error) { console.error("Failed:", error.message); process.exit(1); }
// Make sure the profile is admin even if it existed already
await db.from("profiles").update({ role: "admin", is_active: true }).eq("id", data.user.id);
console.log(`Admin created: ${email}`);
