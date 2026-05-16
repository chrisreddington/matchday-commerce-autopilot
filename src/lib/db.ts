import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import BetterSqlite3 from "better-sqlite3";
import { createSessionToken, hashPassword, verifyPassword } from "./auth";
import {
  Campaign,
  CreateCampaignInput,
  UserRole,
  canCreateCampaign,
  createCampaign,
  normalizeMatchResult,
} from "./campaigns";
import type {
  MatchdayInsight,
  MatchdayInsightInput,
  MatchdayInsightStatus,
} from "./matchday-insights";
import {
  Product,
  TenantProduct,
  productCatalog,
  type Currency,
  type ProductCategory,
  type ProductCollection,
  type ProductImageKind,
} from "./products";
import type { TeamCode } from "./tournament";

export type Database = BetterSqlite3.Database;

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

export type ProductRecordInput = Omit<Product, "id">;

export type ProductRecordUpdate = Partial<ProductRecordInput>;

let appDatabase: Database | null = null;

export function openDatabase(filename = getDefaultDatabasePath()): Database {
  if (filename !== ":memory:") {
    mkdirSync(dirname(filename), { recursive: true });
  }

  return new BetterSqlite3(filename);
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

    CREATE TABLE IF NOT EXISTS matchday_insights (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      category TEXT NOT NULL,
      title TEXT NOT NULL,
      summary TEXT NOT NULL,
      body TEXT NOT NULL,
      citations_json TEXT NOT NULL,
      target_team_code TEXT,
      target_match_id TEXT,
      status TEXT NOT NULL CHECK (status IN ('draft', 'published')),
      created_by_user_id TEXT NOT NULL REFERENCES users(id),
      created_at TEXT NOT NULL,
      published_at TEXT
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL REFERENCES tenants(id),
      created_by_user_id TEXT NOT NULL REFERENCES users(id),
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      price_minor INTEGER NOT NULL,
      currency TEXT NOT NULL,
      image_src TEXT NOT NULL,
      image_alt TEXT NOT NULL,
      team_code TEXT NOT NULL,
      collection TEXT NOT NULL,
      story TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      image_kind TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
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

export function updateCampaignRecord(
  db: Database,
  user: Pick<AuthenticatedUser, "id" | "role" | "tenantId">,
  campaignId: string,
  input: CampaignRecordInput,
) {
  if (!canCreateCampaign(user)) {
    throw new Error("Forbidden");
  }

  const row = db
    .prepare(
      `SELECT *
       FROM campaigns
       WHERE id = ? AND tenant_id = ?`,
    )
    .get(campaignId, user.tenantId) as Record<string, unknown> | undefined;

  if (!row) {
    throw new Error("Campaign not found");
  }

  const existing = rowToCampaign(row);

  const campaign: Campaign = {
    ...existing,
    ...input,
    id: existing.id,
    currency: existing.currency,
    tenantId: existing.tenantId,
    createdByUserId: existing.createdByUserId,
    status: existing.status,
    createdAt: existing.createdAt,
    targetTeamCode: input.targetTeamCode ?? null,
    targetMatchId: input.targetMatchId ?? null,
  };

  db.prepare(`
    UPDATE campaigns
    SET name = ?,
        match = ?,
        featured_product = ?,
        discount_percent = ?,
        minimum_basket_value_minor = ?,
        required_result = ?,
        final_whistle_at = ?,
        target_team_code = ?,
        target_match_id = ?
    WHERE id = ? AND tenant_id = ?
  `).run(
    campaign.name,
    campaign.match,
    campaign.featuredProduct,
    campaign.discountPercent,
    campaign.minimumBasketValueMinor,
    campaign.requiredResult,
    campaign.finalWhistleAt,
    campaign.targetTeamCode,
    campaign.targetMatchId,
    campaign.id,
    campaign.tenantId,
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

export function createProductRecord(
  db: Database,
  user: Pick<AuthenticatedUser, "id" | "role" | "tenantId">,
  input: ProductRecordInput,
) {
  assertCanMutateProducts(user);
  assertMinorUnits(input.priceMinor);

  const createdAt = new Date().toISOString();
  const product = {
    ...input,
    id: crypto.randomUUID(),
    tenantId: user.tenantId,
    createdByUserId: user.id,
    createdAt,
    updatedAt: createdAt,
  } satisfies TenantProduct;

  db.prepare(`
    INSERT INTO products (
      id, tenant_id, created_by_user_id, name, category, price_minor, currency,
      image_src, image_alt, team_code, collection, story, accent_color,
      image_kind, created_at, updated_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    product.id,
    product.tenantId,
    product.createdByUserId,
    product.name,
    product.category,
    product.priceMinor,
    product.currency,
    product.imageSrc,
    product.imageAlt,
    product.teamCode,
    product.collection,
    product.story,
    product.accentColor,
    product.imageKind,
    product.createdAt,
    product.updatedAt,
  );

  return product;
}

export function updateProductRecord(
  db: Database,
  user: Pick<AuthenticatedUser, "id" | "role" | "tenantId">,
  productId: string,
  input: ProductRecordUpdate,
) {
  assertCanMutateProducts(user);

  const existing = findTenantProductById(db, user.tenantId, productId);

  if (!existing) {
    throw new Error("Product not found");
  }

  const updatedAt = new Date().toISOString();
  const product = {
    ...existing,
    ...removeUndefined(input),
    updatedAt,
  } satisfies TenantProduct;

  assertMinorUnits(product.priceMinor);

  db.prepare(`
    UPDATE products
    SET name = ?,
        category = ?,
        price_minor = ?,
        currency = ?,
        image_src = ?,
        image_alt = ?,
        team_code = ?,
        collection = ?,
        story = ?,
        accent_color = ?,
        image_kind = ?,
        updated_at = ?
    WHERE id = ? AND tenant_id = ?
  `).run(
    product.name,
    product.category,
    product.priceMinor,
    product.currency,
    product.imageSrc,
    product.imageAlt,
    product.teamCode,
    product.collection,
    product.story,
    product.accentColor,
    product.imageKind,
    product.updatedAt,
    product.id,
    user.tenantId,
  );

  return product;
}

export function deleteProductRecord(
  db: Database,
  user: Pick<AuthenticatedUser, "id" | "role" | "tenantId">,
  productId: string,
) {
  assertCanMutateProducts(user);

  const result = db
    .prepare("DELETE FROM products WHERE id = ? AND tenant_id = ?")
    .run(productId, user.tenantId);

  if (result.changes === 0) {
    throw new Error("Product not found");
  }
}

export function listProductsForTenant(db: Database, tenantId: string) {
  const staticProducts = productCatalog.map((product) => ({
    ...product,
    tenantId: null,
    createdByUserId: null,
    createdAt: null,
    updatedAt: null,
  })) satisfies readonly TenantProduct[];
  const tenantProducts = db
    .prepare(
      `SELECT *
       FROM products
       WHERE tenant_id = ?
       ORDER BY created_at DESC`,
    )
    .all(tenantId)
    .map(rowToProduct);

  return [...staticProducts, ...tenantProducts];
}

export function listStorefrontProducts(db: Database) {
  const staticProducts = productCatalog.map((product) => ({
    ...product,
    tenantId: null,
    createdByUserId: null,
    createdAt: null,
    updatedAt: null,
  })) satisfies readonly TenantProduct[];
  const tenantProducts = db
    .prepare(
      `SELECT *
       FROM products
       ORDER BY created_at DESC`,
    )
    .all()
    .map(rowToProduct);

  return [...staticProducts, ...tenantProducts];
}

export function createMatchdayInsightRecord(
  db: Database,
  user: Pick<AuthenticatedUser, "id" | "role" | "tenantId">,
  input: MatchdayInsightInput,
) {
  if (!canCreateCampaign(user)) {
    throw new Error("Forbidden");
  }

  const createdAt = new Date().toISOString();
  const insight: MatchdayInsight = {
    id: crypto.randomUUID(),
    tenantId: user.tenantId,
    category: input.category,
    title: input.title.trim(),
    summary: input.summary.trim(),
    body: input.body.trim(),
    citations: input.citations,
    targetTeamCode: input.targetTeamCode ?? null,
    targetMatchId: input.targetMatchId ?? null,
    status: input.status,
    createdByUserId: user.id,
    createdAt,
    publishedAt: input.status === "published" ? createdAt : null,
  };

  db.prepare(`
    INSERT INTO matchday_insights (
      id, tenant_id, category, title, summary, body, citations_json,
      target_team_code, target_match_id, status, created_by_user_id,
      created_at, published_at
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    insight.id,
    insight.tenantId,
    insight.category,
    insight.title,
    insight.summary,
    insight.body,
    JSON.stringify(insight.citations),
    insight.targetTeamCode,
    insight.targetMatchId,
    insight.status,
    insight.createdByUserId,
    insight.createdAt,
    insight.publishedAt,
  );

  return insight;
}

export function listInsightsForTenant(db: Database, tenantId: string) {
  return db
    .prepare(
      `SELECT *
       FROM matchday_insights
       WHERE tenant_id = ?
       ORDER BY created_at DESC`,
    )
    .all(tenantId)
    .map(rowToMatchdayInsight);
}

export function listPublishedInsights(
  db: Database,
  context: { matchId?: string | null; teamCode?: string | null } = {},
) {
  return db
    .prepare(
      `SELECT *
       FROM matchday_insights
       WHERE status = 'published'
       ORDER BY published_at DESC, created_at DESC`,
    )
    .all()
    .map(rowToMatchdayInsight)
    .filter((insight) => isInsightRelevant(insight, context));
}

export function getTenantNameById(db: Database, tenantId: string) {
  const row = db
    .prepare("SELECT name FROM tenants WHERE id = ?")
    .get(tenantId) as { name: string } | undefined;

  return row?.name ?? tenantId;
}

function rowToUser(row: unknown) {
  const r = row as Record<string, unknown> | undefined;
  if (!r) {
    return null;
  }

  return {
    id: String(r.id),
    name: String(r.name),
    email: String(r.email),
    passwordHash: String(r.password_hash),
    role: r.role as UserRole,
    tenantId: String(r.tenant_id),
    tenantName: String(r.tenant_name),
  } satisfies AuthenticatedUser;
}

function rowToCampaign(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    id: String(r.id),
    name: String(r.name),
    match: String(r.match),
    featuredProduct: String(r.featured_product),
    discountPercent: Number(r.discount_percent),
    minimumBasketValueMinor: Number(r.minimum_basket_value_minor),
    currency: "GBP",
    requiredResult: normalizeMatchResult(r.required_result) ?? "draw",
    finalWhistleAt: String(r.final_whistle_at),
    targetTeamCode: nullableString(r.target_team_code),
    targetMatchId: nullableString(r.target_match_id),
    tenantId: String(r.tenant_id),
    createdByUserId: String(r.created_by_user_id),
    status: r.status as Campaign["status"],
    createdAt: String(r.created_at),
  } satisfies Campaign;
}

function rowToMatchdayInsight(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    id: String(r.id),
    tenantId: String(r.tenant_id),
    category: r.category as MatchdayInsight["category"],
    title: String(r.title),
    summary: String(r.summary),
    body: String(r.body),
    citations: parseStringArray(String(r.citations_json)),
    targetTeamCode: nullableString(r.target_team_code),
    targetMatchId: nullableString(r.target_match_id),
    status: r.status as MatchdayInsightStatus,
    createdByUserId: String(r.created_by_user_id),
    createdAt: String(r.created_at),
    publishedAt: nullableString(r.published_at),
  } satisfies MatchdayInsight;
}

function rowToProduct(row: unknown) {
  const r = row as Record<string, unknown>;
  return {
    id: String(r.id),
    name: String(r.name),
    category: r.category as ProductCategory,
    priceMinor: Number(r.price_minor),
    currency: r.currency as Currency,
    imageSrc: String(r.image_src),
    imageAlt: String(r.image_alt),
    teamCode: r.team_code as TeamCode,
    collection: r.collection as ProductCollection,
    story: String(r.story),
    accentColor: String(r.accent_color) as `#${string}`,
    imageKind: r.image_kind as ProductImageKind,
    tenantId: String(r.tenant_id),
    createdByUserId: String(r.created_by_user_id),
    createdAt: String(r.created_at),
    updatedAt: String(r.updated_at),
  } satisfies TenantProduct;
}

function findTenantProductById(
  db: Database,
  tenantId: string,
  productId: string,
) {
  return rowToProductOrNull(
    db
      .prepare(
        `SELECT *
         FROM products
         WHERE tenant_id = ? AND id = ?`,
      )
      .get(tenantId, productId),
  );
}

function rowToProductOrNull(row: unknown) {
  return row ? rowToProduct(row as Record<string, unknown>) : null;
}

function assertCanMutateProducts(
  user: Pick<AuthenticatedUser, "role" | "tenantId">,
) {
  if (!canCreateCampaign(user) || !user.tenantId) {
    throw new Error("Forbidden");
  }
}

function assertMinorUnits(priceMinor: number) {
  if (!Number.isInteger(priceMinor) || priceMinor < 0) {
    throw new Error("Product price must be stored in minor units");
  }
}

function removeUndefined<T extends Record<string, unknown>>(value: T) {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as Partial<T>;
}

function isInsightRelevant(
  insight: MatchdayInsight,
  context: { matchId?: string | null; teamCode?: string | null },
) {
  if (insight.targetMatchId && context.matchId) {
    return insight.targetMatchId === context.matchId;
  }

  if (insight.targetTeamCode && context.teamCode) {
    return insight.targetTeamCode === context.teamCode;
  }

  if (insight.targetMatchId || insight.targetTeamCode) {
    return false;
  }

  return true;
}

function parseStringArray(value: string) {
  try {
    const parsed = JSON.parse(value);

    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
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
