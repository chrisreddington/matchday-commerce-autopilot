import { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./passwords";
import { verifyPassword } from "./passwords";

export type UserRole = "fan" | "merchandiser" | "viewer";

export type StoredUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  tenantId: string | null;
  createdAt: string;
};

export type FanPreferences = {
  favoriteTeamCode: string | null;
  followedMatchIds: string[];
};

export async function createFanUser(
  db: DatabaseSync,
  input: { name: string; email: string; password: string },
): Promise<StoredUser> {
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    passwordHash: await hashPassword(input.password),
    role: "fan",
    tenantId: null,
    createdAt: new Date().toISOString(),
  };

  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, tenant_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    user.id,
    user.name,
    user.email,
    user.passwordHash,
    user.role,
    user.tenantId,
    user.createdAt,
  );

  setFanPreferences(db, user.id, {
    favoriteTeamCode: null,
    followedMatchIds: [],
  });

  return user;
}

export function findUserByEmail(db: DatabaseSync, email: string) {
  const row = db
    .prepare("SELECT * FROM users WHERE email = ?")
    .get(normalizeEmail(email));

  return row ? toStoredUser(row as Record<string, unknown>) : null;
}

export function findUserById(db: DatabaseSync, id: string) {
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(id);

  return row ? toStoredUser(row as Record<string, unknown>) : null;
}

export async function authenticateStoredUser(
  db: DatabaseSync,
  email: string,
  password: string,
) {
  const user = findUserByEmail(db, email);

  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return null;
  }

  return user;
}

export async function ensureDemoMerchandiser(db: DatabaseSync) {
  const existingUser = findUserByEmail(db, "marta@example.com");

  if (existingUser) {
    return existingUser;
  }

  const tenantId = "england-retail";
  const createdAt = new Date().toISOString();
  const user: StoredUser = {
    id: crypto.randomUUID(),
    name: "Marta",
    email: "marta@example.com",
    passwordHash: await hashPassword("matchday-demo"),
    role: "merchandiser",
    tenantId,
    createdAt,
  };

  db.prepare(
    "INSERT OR IGNORE INTO tenants (id, name) VALUES (?, ?)",
  ).run(tenantId, "England Retail");
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, tenant_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    user.id,
    user.name,
    user.email,
    user.passwordHash,
    user.role,
    user.tenantId,
    user.createdAt,
  );

  return user;
}

export function setFanPreferences(
  db: DatabaseSync,
  userId: string,
  preferences: FanPreferences,
) {
  db.prepare(`
    INSERT INTO fan_preferences (
      user_id,
      favorite_team_code,
      followed_match_ids_json,
      updated_at
    )
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      favorite_team_code = excluded.favorite_team_code,
      followed_match_ids_json = excluded.followed_match_ids_json,
      updated_at = excluded.updated_at
  `).run(
    userId,
    preferences.favoriteTeamCode,
    JSON.stringify(dedupe(preferences.followedMatchIds)),
    new Date().toISOString(),
  );
}

export function getFanPreferences(
  db: DatabaseSync,
  userId: string,
): FanPreferences {
  const row = db
    .prepare(
      "SELECT favorite_team_code, followed_match_ids_json FROM fan_preferences WHERE user_id = ?",
    )
    .get(userId) as
    | { favorite_team_code: string | null; followed_match_ids_json: string }
    | undefined;

  if (!row) {
    return { favoriteTeamCode: null, followedMatchIds: [] };
  }

  return {
    favoriteTeamCode: row.favorite_team_code,
    followedMatchIds: parseFollowedMatchIds(row.followed_match_ids_json),
  };
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toStoredUser(row: Record<string, unknown>): StoredUser {
  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: row.role as UserRole,
    tenantId: row.tenant_id === null ? null : String(row.tenant_id),
    createdAt: String(row.created_at),
  };
}

function parseFollowedMatchIds(value: string) {
  try {
    const parsed = JSON.parse(value);

    if (!Array.isArray(parsed)) {
      return [];
    }

    return dedupe(parsed.filter((matchId) => typeof matchId === "string"));
  } catch {
    return [];
  }
}

function dedupe(values: string[]) {
  return Array.from(new Set(values));
}
