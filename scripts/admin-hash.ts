/**
 * Generate ADMIN_PASSWORD_HASH for the Railway variable. The password is read from a hidden
 * prompt, never from argv, and is not stored. Run with `pnpm admin:hash`.
 */
import { hashAdminPassword } from "../src/modules/moderation/admin-password";

function readHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const stdin = process.stdin;
    if (!stdin.isTTY) return reject(new Error("Run this in an interactive terminal."));
    process.stdout.write(prompt);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    let value = "";
    const onData = (char: string) => {
      for (const c of char) {
        if (c === "\u0003") process.exit(130);
        if (c === "\r" || c === "\n") {
          stdin.setRawMode(false);
          stdin.pause();
          stdin.off("data", onData);
          process.stdout.write("\n");
          return resolve(value);
        }
        if (c === "\u007f") value = value.slice(0, -1);
        else value += c;
      }
    };
    stdin.on("data", onData);
  });
}

async function main() {
  const a = await readHidden("Admin password (min 12 characters): ");
  if (a.length < 12) throw new Error("Use at least 12 characters.");
  const b = await readHidden("Repeat password: ");
  if (a !== b) throw new Error("Passwords do not match.");
  console.log("\nSet this in Railway as ADMIN_PASSWORD_HASH:\n");
  console.log(hashAdminPassword(a));
}

main().catch((e) => {
  console.error(String(e instanceof Error ? e.message : e));
  process.exit(1);
});
