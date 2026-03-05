require("dotenv").config();

const bcrypt = require("bcryptjs");
const { pool } = require("../services/db");

function usageAndExit() {
  // eslint-disable-next-line no-console
  console.log(
    [
      "Usage:",
      "  npm run create-admin -- <email> <fullName> <password>",
      "",
      "Example:",
      "  npm run create-admin -- admin@school.com \"Admin User\" \"StrongPass1\""
    ].join("\n")
  );
  process.exit(1);
}

async function main() {
  const [, , email, fullName, password] = process.argv;
  if (!email || !fullName || !password) usageAndExit();

  if (password.length < 8 || password.length > 72) {
    throw new Error("Password must be 8-72 characters.");
  }
  if (!/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    throw new Error("Password must include at least 1 uppercase letter and 1 number.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const [existing] = await pool.query("SELECT id, role FROM users WHERE email = ? LIMIT 1", [email]);
  if (existing.length) {
    await pool.query("UPDATE users SET role='admin' WHERE email = ?", [email]);
    // eslint-disable-next-line no-console
    console.log(`Updated existing user to admin: ${email}`);
    return;
  }

  await pool.query(
    "INSERT INTO users (email, full_name, password_hash, role) VALUES (?, ?, ?, 'admin')",
    [email, fullName, passwordHash]
  );
  // eslint-disable-next-line no-console
  console.log(`Created admin user: ${email}`);
}

main()
  .then(async () => {
    await pool.end();
    process.exit(0);
  })
  .catch(async (e) => {
    // eslint-disable-next-line no-console
    console.error("Error:", e.message || e);
    await pool.end();
    process.exit(1);
  });

