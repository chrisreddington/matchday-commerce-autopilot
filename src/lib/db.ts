import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createSessionToken, hashPassword, verifyPassword } from "./auth";
import {
  Campaign,
  CreateCampaignInput,
  MatchResult,
  UserRole,
  canCreateCampaign,
  createCampaign,
} from "./campaigns";

export type Database = DatabaseSync;

export type AuthenticatedUser = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  tenantId: string;
  tenantName: string;
};

export type SignupInput = {
  name: string;
  email: string;
  password: string;
  tenantName: string;
  role: UserRole;
};

export type CampaignRecordInput = Omit<
  CreateCampaignInput,
  "tenantId" | "createdByUserId"
>;

let appDatabase: Database | null = null;

export function openDatabase(filename = getDefaultDatabasePath()): Database {
  if (filename !== ":memory:") {
    mkdirSync(dirname(filename), { recursive: true });
  }

  return new DatabaseSync(filename);
}

export function getAppDatabase() {
  if (!appDatabase) {
    appDatabase = openDatabase();
    migrateDatabase(appDatabase);
  }

  return appDatabase;
}

export function migrateDatabase(db: Database) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS tenants (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE
    );

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('fan', 'merchandiser', 'viewer')),
      tenant_id TEXT REFERENCES tenants(id),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS fan_preferences (
      user_id TEXT PRIMARY KEY REFERENCES users(id),
      favorite_team_code TEXT,
      followed_match_ids_json TEXT NOT NULL DEFAULT '[]',
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS campaigns (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      match TEXT NOT NULL,
      featured_product TEXT NOT NULL,
      discount_percent INTEGER NOT NULL,
      minimum_basket_value_minor INTEGER NOT NULL,
      currency TEXT NOT NULL,
      required_result TEXT NOT NULL,
      final_whistle_at TEXT NOT NULL,
      target_team_code TEXT,
      target_match_id TEXT,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      created_by_user_id TEXT NOT NULL REFERENCES users(id),
      status TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `);

  addColumnIfMissing(db, "campaigns", "target_team_code", "TEXT");
  addColumnIfMissing(db, "campaigns", "target_match_id", "TEXT");
}

export function createUser(db: Database, input: SignupInput): AuthenticatedUser {
  const tenantId = toTenantId(input.tenantName);
  const userId = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const passwordHash = hashPassword(input.password);

  db.prepare(
    "INSERT OR IGNORE INTO tenants (id, name) VALUES (?, ?)",
  ).run(tenantId, input.tenantName.trim());
  db.prepare(`
    INSERT INTO users (id, name, email, password_hash, role, tenant_id, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    input.name.trim(),
    normalizeEmail(input.email),
    passwordHash,
    input.role,
    tenantId,
    createdAt,
  );

  return {
    id: userId,
    name: input.name.trim(),
    email: normalizeEmail(input.email),
    passwordHash,
    role: input.role,
    tenantId,
    tenantName: input.tenantName.trim(),
  };
}

export function authenticateUser(
  db: Database,
  email: string,
  password: string,
) {
  const user = findUserByEmail(db, email);

  if (!user || !verifyPassword(password, user.passwordHash)) {
    return null;
  }

  return user;
}

export function findUserByEmail(db: Database, email: string) {
  return rowToUser(
    db
      .prepare(
        `SELECT users.*, tenants.name AS tenant_name
         FROM users
         INNER JOIN tenants ON tenants.id = users.tenant_id
         WHERE users.email = ?`,
      )
      .get(normalizeEmail(email)),
  );
}

export function createSession(db: Database, userId: string) {
  const session = {
    token: createSessionToken(),
    userId,
    createdAt: new Date().toISOString(),
  };

  db.prepare(
    "INSERT INTO sessions (token, user_id, created_at) VALUES (?, ?, ?)",
  ).run(session.token, session.userId, session.createdAt);

  return session;
}

export function deleteSession(db: Database, token: string) {
  db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
}

export function getUserBySessionToken(db: Database, token: string | null) {
  if (!token) {
    return null;
  }

  return rowToUser(
    db
      .prepare(
        `SELECT users.*, tenants.name AS tenant_name
         FROM sessions
         INNER JOIN users ON users.id = sessions.user_id
         INNER JOIN tenants ON tenants.id = users.tenant_id
         WHERE sessions.token = ?`,
      )
      .get(token),
  );
}

export function createCampaignRecord(
  db: Database,
  user: Pick<AuthenticatedUser, "id" | "role" | "tenantId">,
  input: CampaignRecordInput,
) {
  if (!canCreateCampaign(user)) {
    throw new Error("Forbidden");
  }

  const campaign = createCampaign({
    ...input,
    tenantId: user.tenantId,
    createdByUserId: user.id,
  });

  db.prepare(`
    INSERT INTO campaigns (
      id, name, match, featured_product, discount_percent,
      minimum_basket_value_minor, currency, required_result, final_whistle_at,
      target_team_code, target_match_id, tenant_id, created_by_user_id, status, created_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    campaign.id,
    campaign.name,
    campaign.match,
    campaign.featuredProduct,
    campaign.discountPercent,
    campaign.minimumBasketValueMinor,
    campaign.currency,
    campaign.requiredResult,
    campaign.finalWhistleAt,
    campaign.targetTeamCode,
    campaign.targetMatchId,
    campaign.tenantId,
    campaign.createdByUserId,
    campaign.status,
    campaign.createdAt,
  );

  return campaign;
}

export function listCampaignsForTenant(db: Database, tenantId: string) {
  return db
    .prepare(
      `SELECT *
       FROM campaigns
       WHERE tenant_id = ?
       ORDER BY created_at DESC`,
    )
    .all(tenantId)
    .map(rowToCampaign);
}

export function listStorefrontCampaigns(db: Database) {
  return db
    .prepare(
      `SELECT *
       FROM campaigns
       ORDER BY created_at DESC
       LIMIT 5`,
    )
    .all()
    .map(rowToCampaign);
}

export function getTenantNameById(db: Database, tenantId: string) {
  const row = db
    .prepare("SELECT name FROM tenants WHERE id = ?")
    .get(tenantId) as { name: string } | undefined;

  return row?.name ?? tenantId;
}

function rowToUser(row: Record<string, unknown> | undefined) {
  if (!row) {
    return null;
  }

  return {
    id: String(row.id),
    name: String(row.name),
    email: String(row.email),
    passwordHash: String(row.password_hash),
    role: row.role as UserRole,
    tenantId: String(row.tenant_id),
    tenantName: String(row.tenant_name),
  } satisfies AuthenticatedUser;
}

function rowToCampaign(row: Record<string, unknown>) {
  return {
    id: String(row.id),
    name: String(row.name),
    match: String(row.match),
    featuredProduct: String(row.featured_product),
    discountPercent: Number(row.discount_percent),
    minimumBasketValueMinor: Number(row.minimum_basket_value_minor),
    currency: "GBP",
    requiredResult: row.required_result as MatchResult,
    finalWhistleAt: String(row.final_whistle_at),
    targetTeamCode: nullableString(row.target_team_code),
    targetMatchId: nullableString(row.target_match_id),
    tenantId: String(row.tenant_id),
    createdByUserId: String(row.created_by_user_id),
    status: row.status as Campaign["status"],
    createdAt: String(row.created_at),
  } satisfies Campaign;
}

function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

function toTenantId(tenantName: string) {
  return tenantName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function addColumnIfMissing(
  db: Database,
  tableName: string,
  columnName: string,
  columnDefinition: string,
) {
  const columns = db
    .prepare(`PRAGMA table_info(${tableName})`)
    .all() as Array<{ name: string }>;

  if (!columns.some((column) => column.name === columnName)) {
    db.exec(`ALTER TABLE ${tableName} ADD COLUMN ${columnName} ${columnDefinition}`);
  }
}

function nullableString(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function getDefaultDatabasePath() {
  return process.env.MATCHDAY_DB_PATH ?? join(process.cwd(), "data", "matchday-demo.sqlite");
}
