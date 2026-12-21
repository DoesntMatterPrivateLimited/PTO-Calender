import { db } from "./db.ts";

const users = [
  { email: "alice@prisma.io", name: "Alice", authProvider: "Credentials" as const },
  { email: "bob@prisma.io", name: "Bob", authProvider: "Credentials" as const },
  { email: "carol@prisma.io", name: "Carol", authProvider: "Credentials" as const },
];

let pendingSeed: Promise<void> | undefined;

async function runSeed(): Promise<void> {
  for (const user of users) {
    await db.orm.public.User.upsert({
      create: user,
      update: {},
      conflictOn: { email: user.email },
    });
  }
}

export function seed(): Promise<void> {
  pendingSeed ??= runSeed().catch((error: unknown) => {
    pendingSeed = undefined;
    throw error;
  });
  return pendingSeed;
}
