// Creates .env.local with a random admin password. Never overwrites an existing file.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
if (existsSync(".env.local")) { console.log(".env.local already exists. Nothing changed."); process.exit(0); }
writeFileSync(".env.local", readFileSync(".env.example", "utf8")
  .replace(/^ADMIN_PASSWORD=.*$/m, `ADMIN_PASSWORD=${randomBytes(9).toString("base64url")}`)
  .replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET=${randomBytes(32).toString("hex")}`));
console.log("Created .env.local. Your admin email and password are inside it.");
