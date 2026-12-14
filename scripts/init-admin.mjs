#!/usr/bin/env node

import { createInterface } from "node:readline/promises";
import { randomUUID } from "node:crypto";
import { hashPassword } from "../src/server/auth/password.ts";
import { getPlatformProxy } from "wrangler";

const EMAIL_ENV = "ADMIN_INITIAL_EMAIL";
const PASSWORD_ENV = "ADMIN_INITIAL_PASSWORD";

function getTarget(args) {
  let target = "local";

  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index];
    if (arg === "--target" && args[index + 1]) {
      target = args[index + 1];
      index += 1;
    } else if (arg.startsWith("--target=")) {
      target = arg.slice("--target=".length);
    } else if (arg === "--help" || arg === "-h") {
      console.log("Usage: npm run init:admin -- [--target local|production]");
      console.log("Credentials are requested interactively or read from secure environment variables.");
      process.exit(0);
    } else {
      throw new Error(
        `Unsupported argument "${arg}". Passwords must not be passed as command-line arguments.`,
      );
    }
  }

  if (target !== "local" && target !== "production") {
    throw new Error("Target must be either `local` or `production`.");
  }

  return target;
}

function promptEmail() {
  const prompt = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  return prompt.question("Administrator email: ").finally(() => prompt.close());
}

function promptPassword() {
  const input = process.stdin;
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    throw new Error(
      `${PASSWORD_ENV} is required when input is not an interactive terminal.`,
    );
  }

  return new Promise((resolve, reject) => {
    let password = "";
    const finish = (error) => {
      input.removeListener("data", onData);
      input.setRawMode(false);
      input.pause();
      process.stdout.write("\n");
      if (error) reject(error);
      else resolve(password);
    };
    const onData = (chunk) => {
      for (const character of chunk.toString("utf8")) {
        if (character === "\r" || character === "\n") {
          finish();
          return;
        }
        if (character === "\u0003" || character === "\u0004") {
          finish(new Error("Password prompt cancelled."));
          return;
        }
        if (character === "\u007f" || character === "\b") {
          password = Array.from(password).slice(0, -1).join("");
        } else if (character >= " ") {
          password += character;
        }
      }
    };

    process.stdout.write("Administrator password: ");
    input.setRawMode(true);
    input.resume();
    input.on("data", onData);
  });
}

function validateCredentials(rawEmail, rawPassword) {
  const email = rawEmail.trim();
  const password = rawPassword.trim();

  if (
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Enter a valid administrator email address.");
  }
  if (password.length < 6 || password.length > 120) {
    throw new Error("Password must be between 6 and 120 characters.");
  }

  return { email, password };
}

async function main() {
  const target = getTarget(process.argv.slice(2));
  const email = process.env[EMAIL_ENV] ?? (await promptEmail());
  const password = process.env[PASSWORD_ENV] ?? (await promptPassword());
  const credentials = validateCredentials(email, password);

  const platform = await getPlatformProxy({
    ...(target === "production" ? { environment: "production" } : {}),
    remoteBindings: target === "production",
  });

  try {
    const db = platform.env.DB;
    if (!db || typeof db.prepare !== "function") {
      throw new Error("D1 binding `DB` is not available for the selected target.");
    }

    const existing = await db.prepare("SELECT id FROM admins LIMIT 1").first();
    if (existing) {
      throw new Error(
        "An administrator already exists in the selected database; initialization was not performed.",
      );
    }

    const passwordHash = await hashPassword(credentials.password);
    const result = await db
      .prepare(
        `INSERT INTO admins
          (id, name, email, password_hash, role, is_active, created_at, updated_at)
         SELECT ?, ?, ?, ?, ?, ?, unixepoch(), unixepoch()
         WHERE NOT EXISTS (SELECT 1 FROM admins)
         RETURNING id`,
      )
      .bind(
        randomUUID(),
        "Store Owner",
        credentials.email,
        passwordHash,
        "owner",
        1,
      )
      .first();

    if (!result) {
      throw new Error(
        "An administrator already exists in the selected database; initialization was not performed.",
      );
    }

    console.log(`Administrator initialized in the ${target} D1 database.`);
  } finally {
    await platform.dispose();
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Administrator initialization failed.");
  process.exitCode = 1;
});