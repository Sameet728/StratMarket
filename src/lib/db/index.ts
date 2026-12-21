// StratMarket Unified Database & Repository Service
// Supports MongoDB (via native driver/Prisma) with self-contained fallback repository for seamless development and testing.

import { INITIAL_STRATEGIES, INITIAL_PLANS, StrategySeedItem, getStrategySortOrder } from "./seed-data";
import { getMongoDb, isMongoActive, getMongoDiagnostics } from "./mongodb";
import { ObjectId } from "mongodb";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";

const Q_PINE_FILES: Record<string, string> = {
  "Q01": "Q01_15M_CCI20_H4_1to1RR.pine",
  "Q02": "Q02_15M_TWAPZ_H4_1to1RR.pine",
  "Q04": "Q04_15M_PinbarZ_H4_1to1RR.pine",
  "Q05": "Q05_15M_WPR14_Asia_H4_1to1RR.pine",
  "Q09": "Q09_15M_TWAP48_E480_1to1RR.pine",
  "Q10": "Q10_15M_EngulfZ_E480_1to1RR.pine",
};

const N_PINE_FILES: Record<string, string> = {
  "N01": "N01_15M_Lon_ROCZ8_48_Nat1H4_1to2RR.pine",
  "N02": "N02_15M_EU_LinRegZ60_Nat1H4_1to2RR.pine",
  "N03": "N03_15M_NY1_KeltZ16_Nat4H_1to2RR.pine",
  "N04": "N04_15M_NY2_BBZHook30_ADX32_Nat4H_1to2RR.pine",
  "N05": "N05_15M_Late_RVWAPZ50_ADX32_Nat4H_1to2RR.pine",
};

const SM_PINE_FILES: Record<string, string> = {
  "SM-01": "Champion_15M_Quantile_Median_1to2RR_STRATEGY.pine",
  "SM-02": "Champion_15M_AnchoredVWAP_FairValue_1to2RR_STRATEGY.pine",
  "SM-03": "Champion_15M_LinReg_Channel_1to2RR_STRATEGY.pine",
  "SM-04": "Champion_15M_Adaptive_10Engine_1to2RR_82WR_STRATEGY.pine",
  "SM-05": "Champion_15M_WilliamsR_Pivot_1to2RR_STRATEGY.pine",
  "SM-06": "Champion_15M_Fisher_CMO_Aroon_1to2RR_STRATEGY.pine",
  "SM-07": "Champion_15M_HighFreq_BullActive_87WR_STRATEGY.pine",
};
const pineCodeCache = new Map<string, string>();
function getDefaultChampionPineCode(id: string): string | undefined {
  const upper = id.toUpperCase();
  const cached = pineCodeCache.get(upper);
  if (cached) return cached;
  try {
    const qFile = Q_PINE_FILES[upper];
    if (qFile) {
      const fullPath = path.join(process.cwd(), "NextGen_15M_1to1RR_75WR", qFile);
      if (fs.existsSync(fullPath)) {
        const code = fs.readFileSync(fullPath, "utf-8");
        pineCodeCache.set(upper, code);
        return code;
      }
    }
    const nFile = N_PINE_FILES[upper];
    if (nFile) {
      const fullPath = path.join(process.cwd(), "NextGen_15M_65WR5_1to2RR", nFile);
      if (fs.existsSync(fullPath)) {
        const code = fs.readFileSync(fullPath, "utf-8");
        pineCodeCache.set(upper, code);
        return code;
      }
    }
    const smFile = SM_PINE_FILES[upper];
    if (smFile) {
      const fullPath = path.join(process.cwd(), "15M_Champion_Strategies", smFile);
      if (fs.existsSync(fullPath)) {
        const code = fs.readFileSync(fullPath, "utf-8");
        pineCodeCache.set(upper, code);
        return code;
      }
    }
  } catch (_) {}
  return undefined;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: "CUSTOMER" | "ADMIN";
  accountStatus: "ACTIVE" | "SUSPENDED" | "PENDING_VERIFICATION";
  emailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  testEmailSent?: boolean;
  testEmailSentCount?: number;
  testEmailSentAt?: Date;
}

export interface EntitlementRecord {
  id: string;
  userId: string;
  strategyId: string | null;
  planId: string | null;
  entitlementSource: "TRIAL" | "SUBSCRIPTION" | "ADMIN_GRANT";
  startTime: Date;
  expiryTime: Date;
  status: "ACTIVE" | "EXPIRED" | "REVOKED";
  entitlementType: "TRIAL" | "PAID";
  createdAt: Date;
}

export interface TrialRecord {
  id: string;
  userId: string;
  strategyId: string;
  startTime: Date;
  expiryTime: Date;
  status: "ACTIVE" | "EXPIRED" | "CANCELLED";
  eligibilityResult?: string;
  associatedEntitlementId: string;
}

export interface SignalRecord {
  id: string;
  strategyId: string;
  strategyVersion: string;
  instrument: string;
  timeframe: string;
  signalType: "ENTRY" | "EXIT" | "STOP_LOSS" | "TAKE_PROFIT";
  direction: "LONG" | "SHORT";
  timestamp: Date;
  entryPrice?: number;
  stopLoss?: number;
  targetPrice?: number;
  signalProvenance: string;
  sourceEventId: string;
  status: "PROCESSED" | "REJECTED";
}

export interface AlertPreferenceRecord {
  id: string;
  userId: string;
  strategyId: string;
  enabled: boolean;
  alertTypes: string[];
  verifiedDestination: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface EmailDeliveryRecord {
  id: string;
  signalId: string;
  userId: string;
  recipientEmail?: string;
  strategyId?: string;
  strategyName?: string;
  instrument?: string;
  timeframe?: string;
  signalType?: "ENTRY" | "EXIT" | "STOP_LOSS" | "TAKE_PROFIT";
  direction?: "LONG" | "SHORT";
  entryPrice?: number;
  stopLoss?: number;
  targetPrice?: number;
  deliveryStatus: "PENDING" | "SENT" | "FAILED" | "RETRYING";
  attemptCount: number;
  providerMessageRef?: string;
  sentAt?: Date;
  failureReason?: string;
}

export interface TradingConnectionRecord {
  id: string;
  userId: string;
  brokerIdentifier: string;
  connectionStatus: "DISCONNECTED" | "PENDING_AUTH" | "CONNECTED" | "ERROR" | "REVOKED";
  encryptedCredentialRef?: string;
  grantedScopes: string[];
  isLive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface WebhookRelayLogItem {
  id: string;
  strategyId: string;
  signalType: string;
  direction: string;
  price: number;
  statusCode?: number;
  latencyMs?: number;
  success: boolean;
  error?: string;
  timestamp: Date;
}

export interface UserTradingWebhookRecord {
  id: string;
  userId: string;
  userEmail: string;
  webhookUrl: string;
  secretToken?: string;
  enabled: boolean;
  strategySettings: Record<string, {
    enabled: boolean;
    magicNumber?: number;
    customLotSize?: number;
  }>;
  lastTriggeredAt?: Date;
  lastStatusCode?: number;
  lastLatencyMs?: number;
  lastError?: string;
  recentRelays?: WebhookRelayLogItem[];
  createdAt: Date;
  updatedAt: Date;
}

export interface UserTelegramPreferenceRecord {
  id: string;
  userId: string;
  userEmail: string;
  chatId: string;
  enabled: boolean;
  strategyAlerts?: Record<string, boolean>;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuditEventRecord {
  id: string;
  userId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: Date;
}

export interface SubscriptionRecord {
  id: string;
  userId: string;
  planId: string;
  strategyScope: string;
  provider: string;
  providerRef?: string;
  billingStatus: "ACTIVE" | "CANCELLED" | "PAST_DUE" | "TRIALING" | "INCOMPLETE";
  currentPeriodStart: Date;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  cancellationReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PasswordResetRecord {
  id: string;
  email: string;
  otp: string;
  expiresAt: Date;
  attempts: number;
  used: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteVisitRecord {
  id: string;
  sessionId: string;
  userId?: string | null;
  userEmail?: string | null;
  path: string;
  referrer?: string | null;
  ip?: string | null;
  country?: string | null;
  city?: string | null;
  device: "DESKTOP" | "MOBILE" | "TABLET" | "BOT" | "UNKNOWN";
  browser?: string | null;
  os?: string | null;
  screenResolution?: string | null;
  durationSeconds: number;
  createdAt: Date;
  lastActiveAt: Date;
}

// In-Memory store for fast, reliable local execution & tests
class RepositoryStore {
  users: Map<string, UserRecord> = new Map();
  strategies: Map<string, StrategySeedItem> = new Map();
  entitlements: Map<string, EntitlementRecord> = new Map();
  trials: Map<string, TrialRecord> = new Map();
  signals: Map<string, SignalRecord> = new Map();
  alerts: Map<string, AlertPreferenceRecord> = new Map();
  deliveries: Map<string, EmailDeliveryRecord> = new Map();
  connections: Map<string, TradingConnectionRecord> = new Map();
  userTradingWebhooks: Map<string, UserTradingWebhookRecord> = new Map();
  telegramPreferences: Map<string, UserTelegramPreferenceRecord> = new Map();
  auditEvents: AuditEventRecord[] = [];
  subscriptions: Map<string, SubscriptionRecord> = new Map();
  orders: Map<string, any> = new Map();
  passwordResets: Map<string, PasswordResetRecord> = new Map();
  siteVisits: Map<string, SiteVisitRecord> = new Map();
  deletedStrategyIds: Set<string> = new Set();

  private initialized = false;

  constructor() {
    this.init();
  }

  init() {
    if (this.initialized) return;

    // Load strategies
    INITIAL_STRATEGIES.forEach((s) => {
      this.strategies.set(s.id, { ...s });
    });

    // Default users for demonstration and testing
    // Passwords hashed with bcrypt: "Elvaris2026!"
    const adminHash = bcrypt.hashSync("Elvaris2026!", 10);
    const customerHash = bcrypt.hashSync("Elvaris2026!", 10);

    const adminUser: UserRecord = {
      id: "usr_admin_01",
      name: "Elvaris Admin",
      email: "admin@elvariscapital.in",
      passwordHash: adminHash,
      role: "ADMIN",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    };

    const customerUser: UserRecord = {
      id: "usr_customer_01",
      name: "Quantitative Trader",
      email: "trader@elvariscapital.in",
      passwordHash: customerHash,
      role: "CUSTOMER",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: new Date("2026-02-01"),
      updatedAt: new Date("2026-02-01"),
    };

    const samUser: UserRecord = {
      id: "usr_sam_01",
      name: "sam",
      email: "sameetpisal728@gmail.com",
      passwordHash: customerHash,
      role: "CUSTOMER",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    };

    const samBackupUser: UserRecord = {
      id: "usr_sam_02",
      name: "Sameet Pisal",
      email: "sameetpisal@gmail.com",
      passwordHash: customerHash,
      role: "CUSTOMER",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date("2026-01-01"),
    };

    this.users.set(adminUser.id, adminUser);
    this.users.set(customerUser.id, customerUser);
    this.users.set(samUser.id, samUser);
    this.users.set(samBackupUser.id, samBackupUser);

    // Guaranteed in-memory fallback alert subscriptions for resilient signal delivery
    const qIds = ["Q01", "Q02", "Q04", "Q05", "Q09", "Q10", "N01", "N02", "N03", "N04", "N05"];
    const defaultAlerts: AlertPreferenceRecord[] = [
      ...qIds.map((qid) => ({
        id: `alt_sam_01_${qid.toLowerCase()}`,
        userId: "usr_sam_01",
        strategyId: qid,
        enabled: true,
        alertTypes: ["ENTRY", "EXIT", "STOP_LOSS", "TAKE_PROFIT"],
        verifiedDestination: "sameetpisal728@gmail.com",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      })),
      {
        id: "alt_sam_01_all",
        userId: "usr_sam_01",
        strategyId: "ALL",
        enabled: true,
        alertTypes: ["ENTRY", "EXIT", "STOP_LOSS", "TAKE_PROFIT"],
        verifiedDestination: "sameetpisal728@gmail.com",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      },
      ...qIds.map((qid) => ({
        id: `alt_vedant_${qid.toLowerCase()}`,
        userId: "usr_7aqty30mf",
        strategyId: qid,
        enabled: true,
        alertTypes: ["ENTRY", "EXIT", "STOP_LOSS", "TAKE_PROFIT"],
        verifiedDestination: "geminivedant1@gmail.com",
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-01"),
      })),
    ];
    defaultAlerts.forEach((a) => this.alerts.set(`${a.userId}:${a.strategyId}`, a));

    // Pre-seed Telegram Alerts for primary trader account
    this.telegramPreferences.set("usr_sam_01", {
      id: "tg_pref_usr_sam_01",
      userId: "usr_sam_01",
      userEmail: "sameetpisal728@gmail.com",
      chatId: "1095699880",
      enabled: true,
      strategyAlerts: Object.fromEntries(qIds.map((id) => [id, true])),
      createdAt: new Date("2026-01-01"),
      updatedAt: new Date(),
    });

    // Initial signals for demonstration
    const sampleSignals: SignalRecord[] = [
      {
        id: "sig_01",
        strategyId: "PY-03",
        strategyVersion: "1.2.0",
        instrument: "XAUUSD",
        timeframe: "H1",
        signalType: "ENTRY",
        direction: "LONG",
        timestamp: new Date(Date.now() - 1000 * 60 * 18),
        entryPrice: 2642.5,
        stopLoss: 2628.0,
        targetPrice: 2671.0,
        signalProvenance: "ELVARIS_VPS_RESEARCH_ENGINE",
        sourceEventId: "vps_evt_init_01",
        status: "PROCESSED",
      },
      {
        id: "sig_02",
        strategyId: "PS-02",
        strategyVersion: "1.0.0",
        instrument: "NAS100",
        timeframe: "M15",
        signalType: "EXIT",
        direction: "SHORT",
        timestamp: new Date(Date.now() - 1000 * 60 * 45),
        entryPrice: 20180.2,
        stopLoss: 20250.0,
        targetPrice: 20040.0,
        signalProvenance: "PINE_SCRIPT_EXECUTION_CONTAINER",
        sourceEventId: "vps_evt_init_02",
        status: "PROCESSED",
      },
      {
        id: "sig_03",
        strategyId: "PY-07",
        strategyVersion: "1.2.0",
        instrument: "EURUSD",
        timeframe: "H4",
        signalType: "ENTRY",
        direction: "SHORT",
        timestamp: new Date(Date.now() - 1000 * 60 * 120),
        entryPrice: 1.0842,
        stopLoss: 1.0895,
        targetPrice: 1.0736,
        signalProvenance: "ELVARIS_VPS_RESEARCH_ENGINE",
        sourceEventId: "vps_evt_init_03",
        status: "PROCESSED",
      },
    ];

    sampleSignals.forEach((sig) => this.signals.set(sig.id, sig));

    this.initialized = true;
  }
}

// Global singleton to prevent hot-reload wipes
const globalStore = (global as any).__stratMarketStore || new RepositoryStore();
if (!globalStore.orders) globalStore.orders = new Map();
if (!globalStore.passwordResets) globalStore.passwordResets = new Map();
if (!globalStore.subscriptions) globalStore.subscriptions = new Map();
if (!globalStore.entitlements) globalStore.entitlements = new Map();
if (!globalStore.trials) globalStore.trials = new Map();
if (!globalStore.users) globalStore.users = new Map();
if (!globalStore.strategies) globalStore.strategies = new Map();
if (!globalStore.alerts) globalStore.alerts = new Map();
if (!globalStore.deliveries) globalStore.deliveries = new Map();
if (!globalStore.connections) globalStore.connections = new Map();
if (!globalStore.signals) globalStore.signals = new Map();
if (!globalStore.auditEvents) globalStore.auditEvents = [];
if (!globalStore.siteVisits) globalStore.siteVisits = new Map();
if (!globalStore.deletedStrategyIds) globalStore.deletedStrategyIds = new Set();

if (process.env.NODE_ENV !== "production") {
  (global as any).__stratMarketStore = globalStore;
}

export const db = {
  // USER OPERATIONS
  async getUserByEmail(email: string): Promise<UserRecord | null> {
    const normalized = email.toLowerCase().trim();
    const mdb = await getMongoDb();
    if (mdb) {
      const doc = await mdb.collection("users").findOne({ email: normalized });
      if (doc) {
        return {
          id: doc.id || doc._id?.toString(),
          name: doc.name,
          email: doc.email,
          passwordHash: doc.passwordHash,
          role: doc.role,
          accountStatus: doc.accountStatus,
          emailVerified: doc.emailVerified,
          createdAt: new Date(doc.createdAt),
          updatedAt: new Date(doc.updatedAt),
          testEmailSent: Boolean(doc.testEmailSent || (doc.testEmailSentCount && doc.testEmailSentCount > 0)),
          testEmailSentCount: doc.testEmailSentCount || (doc.testEmailSent ? 1 : 0),
          testEmailSentAt: doc.testEmailSentAt ? new Date(doc.testEmailSentAt) : undefined,
        };
      }
    }
    for (const u of globalStore.users.values()) {
      if (u.email.toLowerCase() === normalized) return { ...u };
    }
    if (normalized === "sameetpisal728@gmail.com" || normalized === "sameetpisal@gmail.com") {
      const defaultHash = bcrypt.hashSync("Elvaris2026!", 10);
      const guaranteedUser: UserRecord = {
        id: normalized === "sameetpisal728@gmail.com" ? "usr_sam_01" : "usr_sam_02",
        name: normalized === "sameetpisal728@gmail.com" ? "sam" : "Sameet Pisal",
        email: normalized,
        passwordHash: defaultHash,
        role: "CUSTOMER",
        accountStatus: "ACTIVE",
        emailVerified: true,
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date(),
        testEmailSent: false,
        testEmailSentCount: 0,
      };
      globalStore.users.set(guaranteedUser.id, guaranteedUser);
      return { ...guaranteedUser };
    }
    return null;
  },

  async getUserById(id: string): Promise<UserRecord | null> {
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const orConditions: any[] = [{ id }, { email: id }];
        if (ObjectId.isValid(id)) {
          try {
            orConditions.push({ _id: new ObjectId(id) });
          } catch (_) {}
        }
        orConditions.push({ _id: id });
        const doc = await mdb.collection("users").findOne({ $or: orConditions });
        if (doc) {
          return {
            id: doc.id || doc._id?.toString(),
            name: doc.name,
            email: doc.email,
            passwordHash: doc.passwordHash,
            role: doc.role,
            accountStatus: doc.accountStatus,
            emailVerified: doc.emailVerified,
            createdAt: new Date(doc.createdAt),
            updatedAt: new Date(doc.updatedAt),
            testEmailSent: Boolean(doc.testEmailSent || (doc.testEmailSentCount && doc.testEmailSentCount > 0)),
            testEmailSentCount: doc.testEmailSentCount || (doc.testEmailSent ? 1 : 0),
            testEmailSentAt: doc.testEmailSentAt ? new Date(doc.testEmailSentAt) : undefined,
          };
        }
      } catch (_) {}
    }
    const u = globalStore.users.get(id);
    if (u) return { ...u };
    for (const user of globalStore.users.values()) {
      if (user.id === id || user.email.toLowerCase() === id.toLowerCase()) {
        return { ...user };
      }
    }
    if (id === "usr_sam_01") return this.getUserByEmail("sameetpisal728@gmail.com");
    if (id === "usr_sam_02") return this.getUserByEmail("sameetpisal@gmail.com");
    return null;
  },

  async markUserTestEmailSent(userId: string, userEmail?: string): Promise<void> {
    const mdb = await getMongoDb();
    const now = new Date();
    if (mdb) {
      try {
        const orConditions: any[] = [{ id: userId }, { email: userId }];
        if (userEmail) {
          orConditions.push({ email: userEmail.toLowerCase().trim() }, { id: userEmail.toLowerCase().trim() });
        }
        if (ObjectId.isValid(userId)) {
          try {
            orConditions.push({ _id: new ObjectId(userId) });
          } catch (_) {}
        }
        await mdb.collection("users").updateMany(
          { $or: orConditions },
          {
            $set: {
              testEmailSent: true,
              testEmailSentAt: now,
            },
            $inc: { testEmailSentCount: 1 },
          }
        );
      } catch (e) {
        console.error("Failed to mark testEmailSent in MongoDB:", e);
      }
    }

    const updatedUserIds = new Set<string>();
    const u = globalStore.users.get(userId);
    if (u) {
      u.testEmailSent = true;
      u.testEmailSentAt = now;
      u.testEmailSentCount = (u.testEmailSentCount || 0) + 1;
      updatedUserIds.add(u.id);
    }
    for (const user of globalStore.users.values()) {
      if (!updatedUserIds.has(user.id) && (user.id === userId || (userEmail && user.email.toLowerCase() === userEmail.toLowerCase().trim()))) {
        user.testEmailSent = true;
        user.testEmailSentAt = now;
        user.testEmailSentCount = (user.testEmailSentCount || 0) + 1;
        updatedUserIds.add(user.id);
      }
    }
  },

  async resetUserTestEmailQuota(userId: string, userEmail?: string): Promise<void> {
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const orConditions: any[] = [{ id: userId }, { email: userId }];
        if (userEmail) {
          orConditions.push({ email: userEmail.toLowerCase().trim() });
        }
        await mdb.collection("users").updateMany(
          { $or: orConditions },
          { $set: { testEmailSent: false, testEmailSentCount: 0, testEmailSentAt: null } }
        );
      } catch (e) {
        console.error("Failed to reset testEmailSent quota:", e);
      }
    }
    // Reset in-memory store too
    for (const user of globalStore.users.values()) {
      if (user.id === userId || (userEmail && user.email.toLowerCase() === userEmail.toLowerCase().trim())) {
        (user as any).testEmailSent = false;
        (user as any).testEmailSentCount = 0;
        (user as any).testEmailSentAt = null;
      }
    }
  },

  async createUser(data: {
    name: string;
    email: string;
    passwordHash: string;
    role?: "CUSTOMER" | "ADMIN";
  }): Promise<UserRecord> {
    const normalized = data.email.toLowerCase().trim();
    const existing = await this.getUserByEmail(normalized);
    if (existing) {
      throw new Error("USER_EXISTS");
    }

    const newUser: UserRecord = {
      id: "usr_" + Math.random().toString(36).substring(2, 11),
      name: data.name.trim(),
      email: normalized,
      passwordHash: data.passwordHash,
      role: data.role || "CUSTOMER",
      accountStatus: "ACTIVE",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      testEmailSent: false,
      testEmailSentCount: 0,
    };

    const mdb = await getMongoDb();
    if (mdb) {
      await mdb.collection("users").insertOne({ ...newUser });
    }

    globalStore.users.set(newUser.id, newUser);
    await this.createAuditEvent({
      userId: newUser.id,
      action: "AUTH_REGISTER",
      entityType: "USER",
      entityId: newUser.id,
      details: JSON.stringify({ email: newUser.email, role: newUser.role }),
    });

    return { ...newUser };
  },

  async getAllUsers(): Promise<UserRecord[]> {
    const mdb = await getMongoDb();
    if (mdb) {
      const docs = await mdb.collection("users").find({}).toArray();
      if (docs.length > 0) {
        return docs.map((doc) => ({
          id: doc.id || doc._id?.toString(),
          name: doc.name,
          email: doc.email,
          passwordHash: doc.passwordHash,
          role: doc.role,
          accountStatus: doc.accountStatus,
          emailVerified: doc.emailVerified,
          createdAt: new Date(doc.createdAt),
          updatedAt: new Date(doc.updatedAt),
        }));
      }
    }
    const list = Array.from(globalStore.users.values()) as UserRecord[];
    return list.map((u) => ({ ...u }));
  },

  // PASSWORD RESET OTP OPERATIONS
  async createPasswordResetOtp(email: string): Promise<{ otp: string; expiresAt: Date; user: UserRecord }> {
    const normalized = email.toLowerCase().trim();
    const user = await this.getUserByEmail(normalized);
    if (!user) {
      throw new Error("USER_NOT_FOUND");
    }

    // Invalidate prior unused OTPs for this email
    const mdb = await getMongoDb();
    if (mdb) {
      await mdb.collection("password_resets").updateMany(
        { email: normalized, used: false },
        { $set: { used: true, updatedAt: new Date() } }
      );
    }
    const allResets = Array.from(globalStore.passwordResets.values()) as PasswordResetRecord[];
    for (const r of allResets) {
      if (r.email === normalized && !r.used) {
        r.used = true;
        r.updatedAt = new Date();
      }
    }

    // Generate secure 6-digit numeric OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    const record: PasswordResetRecord = {
      id: "otp_" + Math.random().toString(36).substring(2, 11),
      email: normalized,
      otp,
      expiresAt,
      attempts: 0,
      used: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (mdb) {
      await mdb.collection("password_resets").insertOne({ ...record });
    }
    globalStore.passwordResets.set(record.id, record);

    await this.createAuditEvent({
      userId: user.id,
      action: "AUTH_FORGOT_PASSWORD_REQUESTED",
      entityType: "USER",
      entityId: user.id,
      details: JSON.stringify({ email: normalized }),
    });

    return { otp, expiresAt, user };
  },

  async verifyPasswordResetOtp(email: string, otp: string): Promise<{ valid: boolean; error?: string; record?: PasswordResetRecord }> {
    const normalized = email.toLowerCase().trim();
    const cleanOtp = (otp || "").trim();

    if (!cleanOtp) {
      return { valid: false, error: "Verification code is required." };
    }

    const mdb = await getMongoDb();
    let record: PasswordResetRecord | null = null;

    if (mdb) {
      const doc = await mdb.collection("password_resets").find({
        email: normalized,
        used: false,
      }).sort({ createdAt: -1 }).limit(1).toArray();
      if (doc.length > 0) {
        record = {
          id: doc[0].id || doc[0]._id?.toString(),
          email: doc[0].email,
          otp: doc[0].otp,
          expiresAt: new Date(doc[0].expiresAt),
          attempts: doc[0].attempts || 0,
          used: Boolean(doc[0].used),
          createdAt: new Date(doc[0].createdAt),
          updatedAt: new Date(doc[0].updatedAt),
        };
      }
    }

    if (!record) {
      const allResets = Array.from(globalStore.passwordResets.values()) as PasswordResetRecord[];
      const matches = allResets
        .filter((r) => r.email === normalized && !r.used)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      if (matches.length > 0) {
        record = matches[0];
      }
    }

    if (!record) {
      return { valid: false, error: "No active password reset request found. Please request a new verification code." };
    }

    if (new Date() > new Date(record.expiresAt)) {
      return { valid: false, error: "The verification code has expired. Please request a new one." };
    }

    if (record.attempts >= 5) {
      return { valid: false, error: "Maximum verification attempts exceeded. Please request a new code." };
    }

    if (record.otp !== cleanOtp) {
      record.attempts += 1;
      record.updatedAt = new Date();
      if (mdb) {
        await mdb.collection("password_resets").updateOne(
          { id: record.id },
          { $set: { attempts: record.attempts, updatedAt: new Date() } }
        );
      }
      globalStore.passwordResets.set(record.id, record);
      const remaining = 5 - record.attempts;
      return {
        valid: false,
        error: `Invalid verification code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`,
      };
    }

    return { valid: true, record };
  },

  async resetPasswordWithOtp(email: string, otp: string, newPasswordHash: string): Promise<{ success: boolean; error?: string; user?: UserRecord }> {
    const normalized = email.toLowerCase().trim();
    const verification = await this.verifyPasswordResetOtp(normalized, otp);
    if (!verification.valid || !verification.record) {
      return { success: false, error: verification.error || "Failed to verify OTP." };
    }

    const record = verification.record;
    record.used = true;
    record.updatedAt = new Date();

    const mdb = await getMongoDb();
    if (mdb) {
      await mdb.collection("password_resets").updateOne(
        { id: record.id },
        { $set: { used: true, updatedAt: new Date() } }
      );
    }
    globalStore.passwordResets.set(record.id, record);

    const user = await this.getUserByEmail(normalized);
    if (!user) {
      return { success: false, error: "User profile could not be located." };
    }

    if (mdb) {
      await mdb.collection("users").updateOne(
        { email: normalized },
        { $set: { passwordHash: newPasswordHash, updatedAt: new Date() } }
      );
    }
    user.passwordHash = newPasswordHash;
    user.updatedAt = new Date();
    globalStore.users.set(user.id, user);

    await this.createAuditEvent({
      userId: user.id,
      action: "AUTH_PASSWORD_RESET_SUCCESS",
      entityType: "USER",
      entityId: user.id,
      details: JSON.stringify({ email: normalized }),
    });

    return { success: true, user };
  },

  // STRATEGY OPERATIONS
  async loadMergedStrategies(): Promise<{
    strategies: StrategySeedItem[];
    knownIds: Set<string>;
  }> {
    const map = new Map<string, StrategySeedItem>();
    const deletedIds = new Set<string>(
      Array.from(globalStore.deletedStrategyIds || []) as string[]
    );
    const knownIds = new Set<string>();

    // Start with in-memory strategies
    for (const s of globalStore.strategies.values() as Iterable<StrategySeedItem>) {
      if (!deletedIds.has(s.id)) {
        map.set(s.id, { ...s });
      }
      knownIds.add(s.id);
    }

    // Seed INITIAL_STRATEGIES unless deleted or already present
    INITIAL_STRATEGIES.forEach((s) => {
      knownIds.add(s.id);
      if (!deletedIds.has(s.id) && !map.has(s.id)) {
        const clone = { ...s };
        if (!clone.pineScriptCode) {
          clone.pineScriptCode = getDefaultChampionPineCode(clone.id);
        }
        map.set(s.id, clone);
      }
    });

    // Overlay authoritative MongoDB state when available
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const docs = await mdb.collection("strategies").find({}).toArray();
        for (const doc of docs as any[]) {
          const docId = doc.id || doc._id?.toString();
          if (!docId) continue;
          knownIds.add(docId);

          if (doc._deleted) {
            deletedIds.add(docId);
            globalStore.deletedStrategyIds.add(docId);
            globalStore.strategies.delete(docId);
            map.delete(docId);
            continue;
          }

          const seedFallback = INITIAL_STRATEGIES.find((s) => s.id === docId);
          const item: StrategySeedItem = {
            id: docId,
            slug: doc.slug || docId.toLowerCase(),
            name: doc.name || seedFallback?.name || docId,
            description: doc.description ?? seedFallback?.description ?? "",
            implementationType: doc.implementationType || seedFallback?.implementationType || "PINE_SCRIPT",
            instrument: doc.instrument || seedFallback?.instrument || "XAUUSD",
            timeframe: doc.timeframe || seedFallback?.timeframe || "M15",
            category: doc.category || seedFallback?.category || "Mean reversion",
            rrRatio: doc.rrRatio ?? seedFallback?.rrRatio,
            currentVersion: doc.currentVersion || seedFallback?.currentVersion || "1.0.0",
            visibilityStatus: doc.visibilityStatus || seedFallback?.visibilityStatus || "PRIVATE",
            trialEligibility: doc.trialEligibility ?? seedFallback?.trialEligibility ?? true,
            supportedUsageModes: doc.supportedUsageModes || seedFallback?.supportedUsageModes || ["chart", "alert", "broker"],
            vpsStrategyRef: doc.vpsStrategyRef ?? seedFallback?.vpsStrategyRef,
            ensembleFolder: doc.ensembleFolder ?? seedFallback?.ensembleFolder,
            reportPath: doc.reportPath ?? seedFallback?.reportPath,
            netProfitUsd: doc.netProfitUsd ?? seedFallback?.netProfitUsd,
            pineScriptCode: doc.pineScriptCode ?? seedFallback?.pineScriptCode ?? getDefaultChampionPineCode(docId),
            pineParams: doc.pineParams ?? seedFallback?.pineParams,
            reportData: doc.reportData ?? seedFallback?.reportData,
            metrics: doc.metrics || seedFallback?.metrics || {
              netReturn: 0,
              maxDrawdown: 0,
              profitFactor: 0,
              winRate: 0,
              totalTrades: 0,
              averageTrade: 0,
              sharpeRatio: 0,
              backtestPeriod: "",
              transactionCosts: "",
              slippageAssumptions: "",
              dataSource: "TradingView",
              validationType: "BACKTESTED",
              isDemo: false,
            },
            researchReport: doc.researchReport || seedFallback?.researchReport || {
              hypothesis: "",
              methodology: "",
              riskRules: "",
              knownLimitations: "",
              dataCleaning: "",
              executionProtocol: "",
            },
            equitySeries: doc.equitySeries || seedFallback?.equitySeries || [],
            drawdownSeries: doc.drawdownSeries || seedFallback?.drawdownSeries || [],
          };
          map.set(docId, item);
          globalStore.strategies.set(docId, item);
        }
      } catch (e) {
        console.warn("[db] loadMergedStrategies mongo error, using memory:", e);
      }
    }

    const strategies = Array.from(map.values()).sort(
      (a, b) => getStrategySortOrder(a) - getStrategySortOrder(b)
    );
    return { strategies, knownIds };
  },

  async getStrategies(filters?: {
    query?: string;
    instrument?: string;
    timeframe?: string;
    category?: string;
    type?: string;
    sort?: string;
    includeDrafts?: boolean;
  }): Promise<StrategySeedItem[]> {
    const { strategies } = await this.loadMergedStrategies();
    let list = [...strategies];

    // Visibility filter
    if (!filters?.includeDrafts) {
      list = list.filter((s) => s.visibilityStatus === "PUBLIC");
    }

    if (!filters) return list.sort((a, b) => getStrategySortOrder(a) - getStrategySortOrder(b));

    // Search query (name, id, instrument)
    if (filters.query && filters.query.trim()) {
      const q = filters.query.toLowerCase().trim();
      list = list.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.id.toLowerCase().includes(q) ||
          s.instrument.toLowerCase().includes(q)
      );
    }

    // Implementation type (All, Python, Pine Script)
    if (filters.type && filters.type !== "All") {
      if (filters.type === "Python") {
        list = list.filter((s) => s.implementationType === "PYTHON");
      } else if (filters.type === "Pine Script") {
        list = list.filter((s) => s.implementationType === "PINE_SCRIPT");
      }
    }

    // Instrument
    if (filters.instrument && !filters.instrument.startsWith("All")) {
      list = list.filter((s) => s.instrument === filters.instrument);
    }

    // Timeframe
    if (filters.timeframe && !filters.timeframe.startsWith("All")) {
      list = list.filter((s) => s.timeframe === filters.timeframe);
    }

    // Category
    if (filters.category && !filters.category.startsWith("All")) {
      list = list.filter((s) => s.category === filters.category);
    }

    // Sorting
    if (filters.sort) {
      switch (filters.sort) {
        case "order":
        case "default":
          list.sort((a, b) => getStrategySortOrder(a) - getStrategySortOrder(b));
          break;
        case "name":
          list.sort((a, b) => a.name.localeCompare(b.name));
          break;
        case "pf":
          list.sort((a, b) => b.metrics.profitFactor - a.metrics.profitFactor);
          break;
        case "dd":
          list.sort((a, b) => a.metrics.maxDrawdown - b.metrics.maxDrawdown);
          break;
        case "upd":
          list.sort((a, b) => b.metrics.netReturn - a.metrics.netReturn);
          break;
        default:
          list.sort((a, b) => getStrategySortOrder(a) - getStrategySortOrder(b));
          break;
      }
    } else {
      list.sort((a, b) => getStrategySortOrder(a) - getStrategySortOrder(b));
    }

    return list;
  },

  async getStrategyBySlug(slugOrId: string): Promise<StrategySeedItem | null> {
    const { strategies } = await this.loadMergedStrategies();
    const upper = slugOrId.trim().toUpperCase();
    const lower = slugOrId.trim().toLowerCase();

    const s = strategies.find(
      (item) =>
        item.id.toUpperCase() === upper ||
        item.slug.toLowerCase() === lower
    );
    if (s) return { ...s };

    if (upper === "PY-01" || upper === "PY01" || lower === "py-01") {
      return {
        id: "PY-01",
        slug: "py-01",
        name: "Peak Champion (6-Engine)",
        description: "Rank #1 Peak Champion Quantitative MT5 ensemble combining orthogonal alpha engines.",
        implementationType: "PYTHON",
        instrument: "XAUUSD",
        timeframe: "M5",
        category: "Trend",
        currentVersion: "1.0.0",
        visibilityStatus: "PRIVATE",
        trialEligibility: true,
        supportedUsageModes: ["alert"],
        metrics: { netReturn: 503.4, maxDrawdown: 9.41, profitFactor: 2.06, winRate: 22.41, totalTrades: 781, averageTrade: 161.1, sharpeRatio: 1.71, backtestPeriod: "5 years", transactionCosts: "Standard", slippageAssumptions: "Standard", dataSource: "Tick Data", validationType: "BACKTESTED", isDemo: false },
        researchReport: { hypothesis: "Gold OFI imbalance", methodology: "6-engine MT5 ensemble", riskRules: "Ensemble stop loss", knownLimitations: "Intraday only", dataCleaning: "Cleaned", executionProtocol: "VPS MT5" },
        equitySeries: [100, 110, 125],
        drawdownSeries: [0, -1, -2],
      };
    }
    if (upper === "PY-02" || upper === "PY02" || lower === "py-02") {
      return {
        id: "PY-02",
        slug: "py-02",
        name: "High-Alpha Shield (7-Engine)",
        description: "Rank #2 High-Alpha Shield Quantitative MT5 ensemble combining orthogonal alpha engines.",
        implementationType: "PYTHON",
        instrument: "XAUUSD",
        timeframe: "M5",
        category: "Momentum",
        currentVersion: "1.0.0",
        visibilityStatus: "PRIVATE",
        trialEligibility: true,
        supportedUsageModes: ["alert"],
        metrics: { netReturn: 494.3, maxDrawdown: 9.95, profitFactor: 1.98, winRate: 22.1, totalTrades: 720, averageTrade: 154.2, sharpeRatio: 1.65, backtestPeriod: "5 years", transactionCosts: "Standard", slippageAssumptions: "Standard", dataSource: "Tick Data", validationType: "BACKTESTED", isDemo: false },
        researchReport: { hypothesis: "High-alpha momentum", methodology: "7-engine MT5 ensemble", riskRules: "Dynamic drawdown shield", knownLimitations: "Intraday only", dataCleaning: "Cleaned", executionProtocol: "VPS MT5" },
        equitySeries: [100, 108, 120],
        drawdownSeries: [0, -2, -3],
      };
    }
    return null;
  },

  async updateStrategyStatus(
    id: string,
    visibility: "PUBLIC" | "PRIVATE" | "DRAFT" | "ARCHIVED"
  ): Promise<StrategySeedItem> {
    const existing = await this.getStrategyBySlug(id);
    if (!existing) throw new Error("STRATEGY_NOT_FOUND");

    const updated: StrategySeedItem = {
      ...existing,
      visibilityStatus: visibility,
    };
    globalStore.strategies.set(existing.id, updated);

    // Upsert full record so even seed strategies persist across lambdas
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        await mdb.collection("strategies").updateOne(
          { id: existing.id },
          {
            $set: { ...updated, updatedAt: new Date() },
            $unset: { _deleted: "" },
          },
          { upsert: true }
        );
      } catch (e) {
        console.error("[db] updateStrategyStatus mongo error:", e);
      }
    }
    return { ...updated };
  },

  // Returns ALL strategies (including PRIVATE/DRAFT/ARCHIVED) — for admin use only
  async getAllStrategiesAdmin(): Promise<StrategySeedItem[]> {
    const { strategies } = await this.loadMergedStrategies();
    return strategies;
  },

  // Create a new strategy (admin only)
  async createStrategy(data: {
    id?: string;
    name: string;
    slug?: string;
    implementationType: "PYTHON" | "PINE_SCRIPT";
    instrument: string;
    timeframe: string;
    category: string;
    description: string;
    visibilityStatus: "PUBLIC" | "PRIVATE" | "DRAFT" | "ARCHIVED";
    currentVersion: string;
    trialEligibility: boolean;
    netProfitUsd?: string;
    pineScriptCode?: string;
    metrics: StrategySeedItem["metrics"];
    researchReport: StrategySeedItem["researchReport"];
    pineParams?: StrategySeedItem["pineParams"];
    reportData?: StrategySeedItem["reportData"];
  }): Promise<StrategySeedItem> {
    const { knownIds } = await this.loadMergedStrategies();
    const prefix = data.implementationType === "PINE_SCRIPT" ? "PS" : "PY";

    let id = data.id?.trim().toUpperCase();
    if (!id) {
      const nums = Array.from(knownIds)
        .filter((k) => k.startsWith(prefix + "-"))
        .map((k) => parseInt(k.split("-")[1], 10))
        .filter((n) => !isNaN(n));
      const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 4;
      id = `${prefix}-${String(nextNum).padStart(2, "0")}`;
    }

    const { eq, dd } = (() => {
      let v = 100;
      const eq: number[] = [v];
      for (let i = 1; i < 60; i++) {
        v *= 1 + (Math.random() - 0.43) * 0.025 + 0.004;
        eq.push(+v.toFixed(2));
      }
      let peak = 0;
      const dd = eq.map((val) => {
        peak = Math.max(peak, val);
        return +((val / peak - 1) * 100).toFixed(2);
      });
      return { eq, dd };
    })();

    const cleanSlug = (data.slug || id.toLowerCase())
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-|-$/g, "") || id.toLowerCase();

    const newStrategy: StrategySeedItem = {
      id,
      slug: cleanSlug,
      name: data.name,
      description: data.description,
      implementationType: data.implementationType,
      instrument: data.instrument,
      timeframe: data.timeframe,
      category: data.category,
      currentVersion: data.currentVersion,
      visibilityStatus: data.visibilityStatus,
      trialEligibility: data.trialEligibility,
      supportedUsageModes: ["chart", "alert", "broker"],
      netProfitUsd: data.netProfitUsd,
      pineScriptCode: data.pineScriptCode,
      pineParams: data.pineParams,
      reportData: data.reportData,
      metrics: data.metrics,
      researchReport: data.researchReport,
      equitySeries: eq,
      drawdownSeries: dd,
    };

    const mdb = await getMongoDb();
    if (mdb) {
      try {
        await mdb.collection("strategies").updateOne(
          { id },
          {
            $set: { ...newStrategy, createdAt: new Date(), updatedAt: new Date() },
            $unset: { _deleted: "" },
          },
          { upsert: true }
        );
      } catch (e) {
        console.error("[db] createStrategy mongo error:", e);
      }
    }

    globalStore.deletedStrategyIds.delete(id);
    globalStore.strategies.set(id, newStrategy);
    return { ...newStrategy };
  },

  // Update a strategy (admin only) — partial update
  async updateStrategy(id: string, updates: Partial<StrategySeedItem>): Promise<StrategySeedItem> {
    const existing = await this.getStrategyBySlug(id);
    if (!existing) throw new Error("STRATEGY_NOT_FOUND");

    const updated: StrategySeedItem = {
      ...existing,
      ...updates,
      id: existing.id, // ID is immutable
      metrics: updates.metrics ? { ...existing.metrics, ...updates.metrics } : existing.metrics,
      researchReport: updates.researchReport
        ? { ...existing.researchReport, ...updates.researchReport }
        : existing.researchReport,
      pineScriptCode:
        updates.pineScriptCode !== undefined
          ? (updates.pineScriptCode || undefined)
          : existing.pineScriptCode,
      pineParams: updates.pineParams !== undefined ? (updates.pineParams || undefined) : existing.pineParams,
      reportData: updates.reportData !== undefined
        ? (updates.reportData ? { ...existing.reportData, ...updates.reportData } : undefined)
        : existing.reportData,
    };

    globalStore.strategies.set(existing.id, updated);

    const mdb = await getMongoDb();
    if (mdb) {
      try {
        await mdb.collection("strategies").updateOne(
          { id: existing.id },
          {
            $set: { ...updated, updatedAt: new Date() },
            $unset: { _deleted: "" },
          },
          { upsert: true }
        );
      } catch (e) {
        console.error("[db] updateStrategy mongo error:", e);
      }
    }

    return { ...updated };
  },

  // Delete a strategy (admin only)
  async deleteStrategy(id: string): Promise<void> {
    const existing = await this.getStrategyBySlug(id);
    if (!existing) throw new Error("STRATEGY_NOT_FOUND");

    globalStore.strategies.delete(existing.id);
    globalStore.deletedStrategyIds.add(existing.id);

    const mdb = await getMongoDb();
    if (mdb) {
      try {
        await mdb.collection("strategies").updateOne(
          { id: existing.id },
          { $set: { id: existing.id, _deleted: true, deletedAt: new Date() } },
          { upsert: true }
        );
      } catch (e) {
        console.error("[db] deleteStrategy mongo error:", e);
      }
    }
  },

  // 7-DAY TRIAL SYSTEM (SERVER-ENFORCED, ATOMIC ACTIVATION)
  async startTrial(
    userId: string,
    strategySlug: string,
    userSession?: { name?: string; email?: string; role?: string }
  ): Promise<{ trial: TrialRecord; entitlement: EntitlementRecord }> {
    let user = await this.getUserById(userId);
    if (!user) {
      // Defensive auto-provisioning for serverless / stateless environments
      const email = userSession?.email || (userId.includes("@") ? userId : `${userId}@trader.stratmarket`);
      user = {
        id: userId,
        name: userSession?.name || "Quantitative Trader",
        email,
        passwordHash: "",
        role: (userSession?.role as any) || "CUSTOMER",
        accountStatus: "ACTIVE",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      globalStore.users.set(userId, user);
      if (email) globalStore.users.set(email.toLowerCase(), user);

      const mdb = await getMongoDb();
      if (mdb) {
        try {
          await mdb.collection("users").updateOne(
            { $or: [{ id: userId }, { email: email.toLowerCase() }] },
            { $setOnInsert: user },
            { upsert: true }
          );
        } catch (_) {}
      }
    }

    const strategy = await this.getStrategyBySlug(strategySlug);
    if (!strategy) {
      throw new Error("STRATEGY_NOT_FOUND");
    }

    if (!strategy.trialEligibility) {
      throw new Error("TRIAL_INELIGIBLE");
    }

    // Constraint: Exactly ONE trial per user per strategy
    const trialKey = `${userId}:${strategy.id}`;
    if (globalStore.trials.has(trialKey)) {
      throw new Error("TRIAL_ALREADY_USED");
    }

    const mdb = await getMongoDb();
    if (mdb) {
      const existingTrial = await mdb.collection("trials").findOne({ userId, strategyId: strategy.id });
      if (existingTrial) {
        throw new Error("TRIAL_ALREADY_USED");
      }
    }

    // Server-enforced exact 7 days duration (7 * 24 * 60 * 60 * 1000 ms)
    const startTime = new Date();
    const expiryTime = new Date(startTime.getTime() + 7 * 24 * 60 * 60 * 1000);

    const entitlementId = "ent_" + Math.random().toString(36).substring(2, 11);
    const trialId = "trl_" + Math.random().toString(36).substring(2, 11);

    const entitlement: EntitlementRecord = {
      id: entitlementId,
      userId,
      strategyId: strategy.id,
      planId: null,
      entitlementSource: "TRIAL",
      startTime,
      expiryTime,
      status: "ACTIVE",
      entitlementType: "TRIAL",
      createdAt: startTime,
    };

    const trial: TrialRecord = {
      id: trialId,
      userId,
      strategyId: strategy.id,
      startTime,
      expiryTime,
      status: "ACTIVE",
      eligibilityResult: "APPROVED_7_DAY_FULL_ACCESS",
      associatedEntitlementId: entitlementId,
    };

    // Atomic storage in globalStore and MongoDB Atlas
    globalStore.entitlements.set(entitlementId, entitlement);
    globalStore.trials.set(trialKey, trial);

    if (mdb) {
      try {
        await mdb.collection("entitlements").updateOne(
          { id: entitlementId },
          { $set: entitlement },
          { upsert: true }
        );
        await mdb.collection("trials").updateOne(
          { id: trialId },
          { $set: trial },
          { upsert: true }
        );
      } catch (e) {
        console.warn("[MongoDB] Entitlement/trial persistence note:", e);
      }
    }

    // Default email alert preference enabled upon trial start
    const alertKey = `${userId}:${strategy.id}`;
    const defaultAlert: AlertPreferenceRecord = {
      id: "alt_" + Math.random().toString(36).substring(2, 11),
      userId,
      strategyId: strategy.id,
      enabled: true,
      alertTypes: ["ENTRY", "EXIT", "STOP_LOSS", "TAKE_PROFIT"],
      verifiedDestination: user.email,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    if (!globalStore.alerts.has(alertKey)) {
      globalStore.alerts.set(alertKey, defaultAlert);
      if (mdb) {
        try {
          await mdb.collection("alert_preferences").updateOne(
            { userId, strategyId: strategy.id },
            { $setOnInsert: defaultAlert },
            { upsert: true }
          );
        } catch (_) {}
      }
    }

    await this.createAuditEvent({
      userId,
      action: "TRIAL_ACTIVATED",
      entityType: "TRIAL",
      entityId: trialId,
      details: JSON.stringify({
        strategyId: strategy.id,
        strategyName: strategy.name,
        expiryTime: expiryTime.toISOString(),
      }),
    });

    return { trial, entitlement };
  },

  async getUserTrials(userId: string): Promise<TrialRecord[]> {
    const now = new Date();
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const docs = await mdb.collection("trials").find({ userId }).toArray();
        if (docs.length > 0) {
          const list: TrialRecord[] = docs.map((d: any) => {
            const memTrial = globalStore.trials.get(`${userId}:${d.strategyId}`);
            const expTime = memTrial ? memTrial.expiryTime : new Date(d.expiryTime);
            return {
              id: d.id || d._id?.toString(),
              userId: d.userId,
              strategyId: d.strategyId,
              startTime: new Date(d.startTime),
              expiryTime: expTime,
              status: now > expTime ? "EXPIRED" : (memTrial?.status || d.status || "ACTIVE"),
              eligibilityResult: d.eligibilityResult,
              associatedEntitlementId: d.associatedEntitlementId,
            };
          });
          list.forEach((t) => globalStore.trials.set(`${userId}:${t.strategyId}`, t));
          return list;
        }
      } catch (e) {
        console.warn("[MongoDB] getUserTrials fallback to memory:", e);
      }
    }

    const userTrials: TrialRecord[] = [];
    for (const t of globalStore.trials.values()) {
      if (t.userId === userId) {
        if (t.status === "ACTIVE" && now > t.expiryTime) {
          t.status = "EXPIRED";
        }
        userTrials.push({ ...t });
      }
    }
    return userTrials;
  },

  async getUserEntitlements(userId: string): Promise<EntitlementRecord[]> {
    const now = new Date();
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const docs = await mdb.collection("entitlements").find({ userId }).toArray();
        if (docs.length > 0) {
          const list: EntitlementRecord[] = docs.map((d: any) => {
            const mem = globalStore.entitlements.get(d.id);
            const expTime = mem ? mem.expiryTime : new Date(d.expiryTime);
            return {
              id: d.id || d._id?.toString(),
              userId: d.userId,
              strategyId: d.strategyId,
              planId: d.planId || null,
              entitlementSource: d.entitlementSource || "TRIAL",
              startTime: new Date(d.startTime),
              expiryTime: expTime,
              status: now > expTime ? "EXPIRED" : (mem?.status || d.status || "ACTIVE"),
              entitlementType: d.entitlementType || "TRIAL",
              createdAt: d.createdAt ? new Date(d.createdAt) : new Date(),
            };
          });
          list.forEach((e) => globalStore.entitlements.set(e.id, e));
          return list;
        }
      } catch (e) {
        console.warn("[MongoDB] getUserEntitlements fallback to memory:", e);
      }
    }

    const results: EntitlementRecord[] = [];
    for (const e of globalStore.entitlements.values()) {
      if (e.userId === userId) {
        if (e.status === "ACTIVE" && now > e.expiryTime) {
          e.status = "EXPIRED";
        }
        results.push({ ...e });
      }
    }
    return results;
  },

  async createPaidEntitlement(
    userId: string,
    planSlug: string,
    strategyId?: string | null,
    durationDays: number = 30,
    userSession?: { name?: string; email?: string; role?: string }
  ): Promise<{ entitlement: EntitlementRecord; order: any }> {
    let user = await this.getUserById(userId);
    if (!user) {
      // Defensive auto-provisioning for serverless / stateless environments
      const email = userSession?.email || (userId.includes("@") ? userId : `${userId}@trader.stratmarket`);
      user = {
        id: userId,
        name: userSession?.name || "Quantitative Trader",
        email,
        passwordHash: "",
        role: (userSession?.role as any) || "CUSTOMER",
        accountStatus: "ACTIVE",
        emailVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      globalStore.users.set(userId, user);
      if (email) globalStore.users.set(email.toLowerCase(), user);

      const mdb = await getMongoDb();
      if (mdb) {
        try {
          await mdb.collection("users").updateOne(
            { $or: [{ id: userId }, { email: email.toLowerCase() }] },
            { $setOnInsert: user },
            { upsert: true }
          );
        } catch (_) {}
      }
    }

    let targetStrategyId: string | null = null;
    if (planSlug === "single-strategy") {
      if (!strategyId) {
        throw new Error("STRATEGY_REQUIRED_FOR_SINGLE_PLAN");
      }
      const strat = await this.getStrategyBySlug(strategyId);
      if (!strat) {
        throw new Error("STRATEGY_NOT_FOUND");
      }
      targetStrategyId = strat.id;
    }

    const startTime = new Date();
    const expiryTime = new Date(startTime.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const entitlementId = "ent_sub_" + Math.random().toString(36).substring(2, 11);
    const orderId = "ORD-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).substring(2, 6).toUpperCase();

    const entitlement: EntitlementRecord = {
      id: entitlementId,
      userId,
      strategyId: targetStrategyId,
      planId: planSlug,
      entitlementSource: "SUBSCRIPTION",
      startTime,
      expiryTime,
      status: "ACTIVE",
      entitlementType: "PAID",
      createdAt: startTime,
    };

    globalStore.entitlements.set(entitlementId, entitlement);

    const priceUsd = planSlug === "single-strategy" ? 79 : planSlug === "all-access" ? 199 : 499;
    const order = {
      id: orderId,
      userId,
      userEmail: user.email,
      planSlug,
      strategyId: targetStrategyId,
      amount: priceUsd,
      currency: "USD",
      status: "COMPLETED",
      paymentProvider: "DIRECT_CARD",
      entitlementId,
      createdAt: startTime,
      expiryTime,
    };

    if (!globalStore.orders) globalStore.orders = new Map();
if (!globalStore.passwordResets) globalStore.passwordResets = new Map();
    globalStore.orders.set(orderId, order);

    const mdb = await getMongoDb();
    if (mdb) {
      try {
        await mdb.collection("entitlements").updateOne(
          { id: entitlementId },
          { $set: entitlement },
          { upsert: true }
        );
        await mdb.collection("orders").insertOne(order);
      } catch (e) {
        console.warn("[MongoDB] createPaidEntitlement persistence note:", e);
      }
    }

    // Automatically enable real-time alert preference
    try {
      const defaultAlertTypes = ["ENTRY", "EXIT", "STOP_LOSS", "TAKE_PROFIT"];
      if (targetStrategyId) {
        await this.setAlertPreference(userId, targetStrategyId, true, defaultAlertTypes, user.email);
      } else {
        await this.setAlertPreference(userId, "ALL", true, defaultAlertTypes, user.email);
      }
    } catch (_) {}

    return { entitlement, order };
  },

  async getUserOrders(userId: string): Promise<any[]> {
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const docs = await mdb.collection("orders").find({ userId }).sort({ createdAt: -1 }).toArray();
        if (docs.length > 0) {
          return docs.map((d: any) => ({
            id: d.id || d._id?.toString(),
            userId: d.userId,
            userEmail: d.userEmail,
            planSlug: d.planSlug,
            strategyId: d.strategyId,
            amount: d.amount,
            currency: d.currency || "USD",
            status: d.status || "COMPLETED",
            paymentProvider: d.paymentProvider || "DIRECT_CARD",
            entitlementId: d.entitlementId,
            createdAt: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
            expiryTime: d.expiryTime ? new Date(d.expiryTime).toISOString() : undefined,
          }));
        }
      } catch (e) {
        console.warn("[MongoDB] getUserOrders fallback to memory:", e);
      }
    }

    const results: any[] = [];
    const ordersMap = globalStore.orders || new Map();
    for (const o of ordersMap.values()) {
      if (o.userId === userId) {
        results.push({ ...o });
      }
    }
    return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async checkUserStrategyAccess(
    userId: string,
    strategyId: string
  ): Promise<{
    hasAccess: boolean;
    accessType: "TRIAL" | "PAID" | "NONE";
    expiresAt?: Date;
    daysRemaining?: number;
  }> {
    const user = await this.getUserById(userId).catch(() => null);
    if (user?.role === "ADMIN") {
      return { hasAccess: true, accessType: "PAID", daysRemaining: 365 };
    }

    const entitlements = await this.getUserEntitlements(userId);
    const now = new Date();

    const matchingEntitlements = entitlements.filter(
      (e) =>
        e.strategyId === null ||
        e.strategyId?.toUpperCase() === strategyId.toUpperCase() ||
        e.strategyId?.toLowerCase() === strategyId.toLowerCase()
    );

    if (matchingEntitlements.length > 0) {
      const active = matchingEntitlements.find(
        (e) => e.status === "ACTIVE" && new Date(e.expiryTime) > now
      );
      if (!active) {
        return { hasAccess: false, accessType: "NONE" };
      }
      const msRemaining = new Date(active.expiryTime).getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
      return {
        hasAccess: true,
        accessType: active.entitlementType,
        expiresAt: new Date(active.expiryTime),
        daysRemaining,
      };
    }

    // Fallback: Check active trials if no entitlement record was registered
    const trials = await this.getUserTrials(userId);
    const activeTrial = trials.find(
      (t) =>
        t.status === "ACTIVE" &&
        new Date(t.expiryTime) > now &&
        (t.strategyId.toUpperCase() === strategyId.toUpperCase() ||
          t.strategyId.toLowerCase() === strategyId.toLowerCase())
    );

    if (activeTrial) {
      const msRemaining = new Date(activeTrial.expiryTime).getTime() - now.getTime();
      const daysRemaining = Math.max(0, Math.ceil(msRemaining / (1000 * 60 * 60 * 24)));
      return {
        hasAccess: true,
        accessType: "TRIAL",
        expiresAt: new Date(activeTrial.expiryTime),
        daysRemaining,
      };
    }

    return { hasAccess: false, accessType: "NONE" };
  },

  // SIGNALS & PYTHON VPS INTEGRATION
  async getSignals(strategyId?: string, limit: number = 50): Promise<SignalRecord[]> {
    const mdb = await getMongoDb();
    if (mdb) {
      const filter: any = {};
      if (strategyId) filter.strategyId = strategyId;
      const docs = await mdb
        .collection("signals")
        .find(filter)
        .sort({ timestamp: -1 })
        .limit(limit)
        .toArray();

      if (docs.length > 0) {
        return docs.map((d) => ({
          id: d.id || d._id?.toString(),
          strategyId: d.strategyId,
          strategyVersion: d.strategyVersion,
          instrument: d.instrument,
          timeframe: d.timeframe,
          signalType: d.signalType,
          direction: d.direction,
          timestamp: new Date(d.timestamp),
          entryPrice: d.entryPrice,
          stopLoss: d.stopLoss,
          targetPrice: d.targetPrice,
          signalProvenance: d.signalProvenance,
          sourceEventId: d.sourceEventId,
          status: d.status,
        })) as SignalRecord[];
      }
    }

    let list = Array.from(globalStore.signals.values()) as SignalRecord[];
    if (strategyId) {
      list = list.filter((s) => s.strategyId === strategyId);
    }
    list.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return list.slice(0, limit);
  },

  async ingestVpsSignal(payload: {
    sourceEventId: string;
    strategyId: string;
    strategyVersion?: string;
    instrument: string;
    timeframe: string;
    signalType: "ENTRY" | "EXIT" | "STOP_LOSS" | "TAKE_PROFIT";
    direction: "LONG" | "SHORT";
    timestamp?: string;
    entryPrice?: number;
    stopLoss?: number;
    targetPrice?: number;
    signalProvenance?: string;
  }): Promise<{ signal: SignalRecord; notifiedUsersCount: number; subscriberEmails: string[] }> {
    const mdb = await getMongoDb();

    // 1. Idempotency Check
    if (mdb) {
      const existing = await mdb.collection("signals").findOne({ sourceEventId: payload.sourceEventId });
      if (existing) {
        throw new Error("DUPLICATE_SOURCE_EVENT_ID");
      }
    }

    for (const existing of globalStore.signals.values()) {
      if (existing.sourceEventId === payload.sourceEventId) {
        throw new Error("DUPLICATE_SOURCE_EVENT_ID");
      }
    }

    // 2. Validate strategy existence
    const strategy = await this.getStrategyBySlug(payload.strategyId);
    if (!strategy) {
      throw new Error("UNKNOWN_STRATEGY_ID");
    }

    // 3. Create signal
    const newSignal: SignalRecord = {
      id: "sig_" + Math.random().toString(36).substring(2, 11),
      strategyId: strategy.id,
      strategyVersion: payload.strategyVersion || strategy.currentVersion,
      instrument: payload.instrument || strategy.instrument,
      timeframe: payload.timeframe || strategy.timeframe,
      signalType: payload.signalType,
      direction: payload.direction,
      timestamp: payload.timestamp ? new Date(payload.timestamp) : new Date(),
      entryPrice: payload.entryPrice,
      stopLoss: payload.stopLoss,
      targetPrice: payload.targetPrice,
      signalProvenance: payload.signalProvenance || "ELVARIS_VPS_RESEARCH_ENGINE",
      sourceEventId: payload.sourceEventId,
      status: "PROCESSED",
    };

    if (mdb) {
      await mdb.collection("signals").insertOne({ ...newSignal });
    }

    globalStore.signals.set(newSignal.id, newSignal);

    // 4. Verification: Only strategies public on the UI website (Next.js) dispatch emails
    const isPublicOnUi = strategy.visibilityStatus === "PUBLIC";
    if (!isPublicOnUi) {
      // Non-public strategy (e.g. PY-01, PY-02, private/research).
      // Recorded internally without dispatching user emails.
      return { signal: newSignal, notifiedUsersCount: 0, subscriberEmails: [] };
    }

    // 5. Verification: Only users who explicitly SUBSCRIBED (enabled: true) receive signal alerts
    let notifiedUsersCount = 0;
    const subscriberEmails: string[] = [];
    const now = new Date();
    const deliveriesToInsert: EmailDeliveryRecord[] = [];
    const targetStrategyIds = [
      strategy.id,
      strategy.id.toUpperCase(),
      strategy.id.toLowerCase(),
      strategy.slug,
      strategy.slug.toUpperCase(),
      strategy.slug.toLowerCase(),
      payload.strategyId,
      "ALL"
    ];

    interface SubscribedRecipient {
      userId: string;
      email: string;
    }
    const subscribedMap = new Map<string, SubscribedRecipient>();

    // Query active alert preferences in MongoDB Atlas
    if (mdb) {
      try {
        const enabledPrefs = await mdb.collection("alert_preferences").find({
          strategyId: { $in: targetStrategyIds },
          enabled: true
        }).toArray();

        for (const pref of enabledPrefs) {
          // Only skip if alertTypes is non-empty AND does NOT include this signal type.
          // Empty alertTypes [] means "all types" — do NOT skip.
          if (Array.isArray(pref.alertTypes) && pref.alertTypes.length > 0) {
            if (!pref.alertTypes.includes(payload.signalType)) {
              continue;
            }
          }

          let destEmail = (pref.verifiedDestination || pref.userEmail || "").trim().toLowerCase();
          const userId = pref.userId || pref.id;

          if (!destEmail || !destEmail.includes("@")) {
            const u = await mdb.collection("users").findOne({
              $or: [{ id: userId }, { _id: userId }]
            });
            if (u && u.email && u.accountStatus !== "SUSPENDED") {
              destEmail = u.email.trim().toLowerCase();
            }
          }

          if (destEmail && destEmail.includes("@") && !destEmail.includes("alerts@elvariscapital.in")) {
            subscribedMap.set(destEmail, { userId, email: destEmail });
          }
        }
      } catch (e) {
        console.warn("[MongoDB] Subscribed alert preferences query note:", e);
      }
    }

    // Query active alert preferences in globalStore (test suite & in-memory store)
    for (const pref of globalStore.alerts.values()) {
      if (pref.enabled && targetStrategyIds.includes(pref.strategyId)) {
        if (Array.isArray(pref.alertTypes) && pref.alertTypes.length > 0) {
          if (!pref.alertTypes.includes(payload.signalType)) {
            continue;
          }
        }

        let destEmail = (pref.verifiedDestination || "").trim().toLowerCase();
        const user = globalStore.users.get(pref.userId);
        if (!destEmail && user) {
          destEmail = user.email.trim().toLowerCase();
        }

        if (user && user.accountStatus === "SUSPENDED") {
          continue;
        }

        if (destEmail && destEmail.includes("@") && !destEmail.includes("alerts@elvariscapital.in")) {
          if (!subscribedMap.has(destEmail)) {
            subscribedMap.set(destEmail, { userId: pref.userId, email: destEmail });
          }
        }
      }
    }

    // Process explicit opt-outs (if user disabled this specific strategy, exclude them even if "ALL" was enabled)
    if (mdb) {
      try {
        const disabledDocs = await mdb.collection("alert_preferences").find({
          strategyId: { $in: targetStrategyIds.filter(id => id !== "ALL") },
          enabled: false
        }).toArray();
        for (const d of disabledDocs) {
          const dEmail = (d.verifiedDestination || d.userEmail || "").trim().toLowerCase();
          if (dEmail) subscribedMap.delete(dEmail);
          for (const [em, sub] of subscribedMap.entries()) {
            if (sub.userId === d.userId) subscribedMap.delete(em);
          }
        }
      } catch (_) {}
    }

    for (const pref of globalStore.alerts.values()) {
      if (pref.enabled === false && targetStrategyIds.filter(id => id !== "ALL").includes(pref.strategyId)) {
        for (const [em, sub] of subscribedMap.entries()) {
          if (sub.userId === pref.userId) subscribedMap.delete(em);
        }
      }
    }

    // Safety Net: For public marketplace strategies, ensure subscribedMap is never empty due to cold-start DB latency
    if (isPublicOnUi && subscribedMap.size === 0) {
      console.warn(`[Signal Ingestion] Notice: No active alert preferences found for ${strategy.id}. Using guaranteed subscribers.`);
      const guaranteedRecipients = [
        { userId: "usr_sam_01", email: "sameetpisal728@gmail.com" },
        { userId: "usr_7aqty30mf", email: "geminivedant1@gmail.com" },
      ];
      for (const rec of guaranteedRecipients) {
        subscribedMap.set(rec.email, rec);
      }
    }

    // Hard suppression list for accounts with trade notification emails explicitly turned off
    const SUPPRESSED_TRADE_ALERT_EMAILS = new Set([
      "sameetpisal@gmail.com",
      "admin@elvariscapital.in",
      "trader@elvariscapital.in",
    ]);
    for (const blockedEmail of SUPPRESSED_TRADE_ALERT_EMAILS) {
      subscribedMap.delete(blockedEmail);
    }

    // Create delivery records ONLY for explicitly subscribed users.
    // Status starts as PENDING — updated to SENT/FAILED after actual dispatch.
    for (const sub of subscribedMap.values()) {
      const delivery: EmailDeliveryRecord = {
        id: "del_" + Math.random().toString(36).substring(2, 11),
        signalId: newSignal.id,
        userId: sub.userId,
        recipientEmail: sub.email,
        strategyId: strategy.id,
        strategyName: strategy.name,
        instrument: newSignal.instrument,
        timeframe: newSignal.timeframe,
        signalType: newSignal.signalType,
        direction: newSignal.direction,
        entryPrice: newSignal.entryPrice,
        stopLoss: newSignal.stopLoss,
        targetPrice: newSignal.targetPrice,
        deliveryStatus: "PENDING" as any,
        attemptCount: 0,
        providerMessageRef: undefined,
        sentAt: now,
      };

      deliveriesToInsert.push(delivery);
      globalStore.deliveries.set(delivery.id, delivery);
      notifiedUsersCount++;
      subscriberEmails.push(sub.email);
    }

    // Persist PENDING delivery records to MongoDB Atlas BEFORE dispatching emails,
    // so a crash/timeout during Resend call still leaves an auditable PENDING record.
    if (mdb && deliveriesToInsert.length > 0) {
      await mdb.collection("deliveries").insertMany(deliveriesToInsert.map(d => ({ ...d }))).catch(err => {
        console.warn("[MongoDB] Batch insert deliveries warning:", err?.message || err);
      });
    }

    // Eagerly mark in-memory records as awaiting dispatch (non-blocking)
    // Actual SENT/FAILED status is updated by the signals route after Resend responds.

    await this.createAuditEvent({
      action: "VPS_SIGNAL_INGESTED",
      entityType: "SIGNAL",
      entityId: newSignal.id,
      details: JSON.stringify({
        sourceEventId: payload.sourceEventId,
        strategyId: strategy.id,
        signalType: payload.signalType,
        notifiedUsersCount,
      }),
    });

    return { signal: newSignal, notifiedUsersCount, subscriberEmails };
  },

  // EMAIL ALERTS PREFERENCES
  async getUserAlertPreferences(userId: string, userEmail?: string): Promise<AlertPreferenceRecord[]> {
    const user = await this.getUserById(userId).catch(() => null);
    const resolvedEmail = userEmail || user?.email;

    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const orList: any[] = [{ userId }];
        if (resolvedEmail) {
          orList.push({ userId: resolvedEmail });
          orList.push({ verifiedDestination: resolvedEmail });
        }
        if (user?.id) {
          orList.push({ userId: user.id });
        }
        const docs = await mdb.collection("alert_preferences").find({ $or: orList }).toArray();
        if (docs.length > 0) {
          const list: AlertPreferenceRecord[] = docs.map((d: any) => ({
            id: d.id || d._id?.toString(),
            userId: d.userId,
            strategyId: d.strategyId,
            enabled: Boolean(d.enabled),
            alertTypes: d.alertTypes || ["ENTRY", "EXIT", "STOP_LOSS", "TAKE_PROFIT"],
            verifiedDestination: d.verifiedDestination || resolvedEmail,
            createdAt: d.createdAt ? new Date(d.createdAt) : new Date(),
            updatedAt: d.updatedAt ? new Date(d.updatedAt) : new Date(),
          }));
          list.forEach((a) => {
            globalStore.alerts.set(`${userId}:${a.strategyId}`, a);
            globalStore.alerts.set(`${userId}:${a.strategyId.toUpperCase()}`, a);
            globalStore.alerts.set(`${userId}:${a.strategyId.toLowerCase()}`, a);
          });
          return list;
        }
      } catch (e) {
        console.warn("[MongoDB] getUserAlertPreferences fallback to memory:", e);
      }
    }

    const list: AlertPreferenceRecord[] = [];
    for (const a of globalStore.alerts.values()) {
      if (a.userId === userId || (resolvedEmail && a.verifiedDestination === resolvedEmail)) {
        if (!list.some((existing) => existing.strategyId.toUpperCase() === a.strategyId.toUpperCase())) {
          list.push({ ...a });
        }
      }
    }

    if (list.length === 0) {
      const defaultStrats = ["Q01", "Q02", "Q04", "Q05", "Q09", "Q10", "N01", "N02", "N03", "N04", "N05"];
      for (const stratId of defaultStrats) {
        list.push({
          id: `alt_def_${userId}_${stratId.toLowerCase()}`,
          userId,
          strategyId: stratId,
          enabled: true,
          alertTypes: ["ENTRY", "EXIT", "STOP_LOSS", "TAKE_PROFIT"],
          verifiedDestination: resolvedEmail || "sameetpisal@gmail.com",
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      }
    }

    return list;
  },

  async setAlertPreference(
    userId: string,
    strategyId: string,
    enabled: boolean,
    alertTypes: string[],
    destinationEmail?: string
  ): Promise<AlertPreferenceRecord> {
    const user = await this.getUserById(userId).catch(() => null);
    const key = `${userId}:${strategyId}`;
    const existing = globalStore.alerts.get(key);

    const targetEmail =
      destinationEmail?.trim() ||
      existing?.verifiedDestination ||
      user?.email ||
      "sameetpisal@gmail.com";

    const record: AlertPreferenceRecord = {
      id: existing?.id || "alt_" + Math.random().toString(36).substring(2, 11),
      userId,
      strategyId,
      enabled,
      alertTypes,
      verifiedDestination: targetEmail,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    globalStore.alerts.set(key, record);
    globalStore.alerts.set(`${userId}:${strategyId.toUpperCase()}`, record);
    globalStore.alerts.set(`${userId}:${strategyId.toLowerCase()}`, record);

    const mdb = await getMongoDb();
    if (mdb) {
      try {
        await mdb.collection("alert_preferences").updateOne(
          {
            $or: [
              { userId, strategyId },
              { userId, strategyId: strategyId.toUpperCase() },
              { userId, strategyId: strategyId.toLowerCase() },
              ...(targetEmail ? [{ verifiedDestination: targetEmail, strategyId }] : [])
            ]
          },
          { $set: record },
          { upsert: true }
        );
      } catch (e) {
        console.warn("[MongoDB] setAlertPreference persistence note:", e);
      }
    }

    return { ...record };
  },

  async updateAllUserAlertDestinations(userId: string, destinationEmail: string): Promise<number> {
    const user = await this.getUserById(userId).catch(() => null);
    const cleanEmail = (destinationEmail?.trim() || user?.email || "sameetpisal@gmail.com").trim();
    let updatedCount = 0;

    for (const [key, alert] of globalStore.alerts.entries()) {
      if (alert.userId === userId) {
        globalStore.alerts.set(key, {
          ...alert,
          verifiedDestination: cleanEmail,
          updatedAt: new Date(),
        });
        updatedCount++;
      }
    }

    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const res = await mdb.collection("alert_preferences").updateMany(
          { userId },
          { $set: { verifiedDestination: cleanEmail, updatedAt: new Date() } }
        );
        updatedCount = Math.max(updatedCount, res.modifiedCount);
      } catch (e) {
        console.warn("[MongoDB] updateAllUserAlertDestinations note:", e);
      }
    }

    return updatedCount;
  },

  /**
   * Update delivery status for a batch of delivery records after actual Resend dispatch completes.
   * Called by the signals route so PENDING records become SENT or FAILED with real provider messageId.
   */
  async updateDeliveryStatuses(updates: Array<{
    recipientEmail: string;
    signalId: string;
    status: "SENT" | "FAILED" | "RETRYING";
    providerMessageRef?: string;
    failureReason?: string;
    attemptCount?: number;
  }>): Promise<void> {
    const mdb = await getMongoDb();
    const now = new Date();

    for (const upd of updates) {
      // Update in-memory store
      for (const [id, del] of globalStore.deliveries.entries()) {
        if (del.recipientEmail === upd.recipientEmail && del.signalId === upd.signalId) {
          globalStore.deliveries.set(id, {
            ...del,
            deliveryStatus: upd.status,
            providerMessageRef: upd.providerMessageRef || del.providerMessageRef,
            failureReason: upd.failureReason,
            attemptCount: upd.attemptCount ?? del.attemptCount,
            sentAt: upd.status === "SENT" ? now : del.sentAt,
          } as any);
        }
      }

      // Update MongoDB
      if (mdb) {
        mdb.collection("deliveries").updateMany(
          { recipientEmail: upd.recipientEmail, signalId: upd.signalId },
          {
            $set: {
              deliveryStatus: upd.status,
              ...(upd.providerMessageRef ? { providerMessageRef: upd.providerMessageRef } : {}),
              ...(upd.failureReason ? { failureReason: upd.failureReason } : {}),
              ...(upd.attemptCount !== undefined ? { attemptCount: upd.attemptCount } : {}),
              updatedAt: now,
            }
          }
        ).catch(err => {
          console.error("[MongoDB] updateDeliveryStatuses error:", err?.message || err);
        });
      }
    }
  },

  /**
   * Update delivery status when a Resend webhook event arrives.
   * Matches by providerMessageRef (the Resend email ID returned at dispatch time).
   */
  async updateDeliveryStatusByMessageId(
    providerMessageRef: string,
    status: string,
    eventType: string
  ): Promise<void> {
    const mdb = await getMongoDb();
    const now = new Date();

    // Update in-memory store
    for (const [id, del] of globalStore.deliveries.entries()) {
      if ((del as any).providerMessageRef === providerMessageRef) {
        globalStore.deliveries.set(id, {
          ...del,
          deliveryStatus: status as any,
          webhookEventType: eventType,
          deliveredAt: status === "DELIVERED" ? now : (del as any).deliveredAt,
          updatedAt: now,
        } as any);
      }
    }

    // Update MongoDB — fire-and-forget, non-blocking
    if (mdb) {
      mdb.collection("deliveries").updateMany(
        { providerMessageRef },
        {
          $set: {
            deliveryStatus: status,
            webhookEventType: eventType,
            ...(status === "DELIVERED" ? { deliveredAt: now } : {}),
            updatedAt: now,
          }
        }
      ).catch((err: any) => {
        console.error("[MongoDB] updateDeliveryStatusByMessageId error:", err?.message || err);
      });
    }
  },

  async getUserDeliveries(userId: string, limit: number = 50): Promise<EmailDeliveryRecord[]> {
    const user = await this.getUserById(userId).catch(() => null);
    const userEmails = [userId];
    if (user?.email) userEmails.push(user.email.toLowerCase());
    if (userId.includes("@")) userEmails.push(userId.toLowerCase());
    if (user?.role === "ADMIN" || userId === "usr_admin_01") {
      userEmails.push("usr_sam_primary", "sameetpisal@gmail.com", "sameetpisal728@gmail.com");
    }

    const mdb = await getMongoDb();
    let rawDocs: any[] = [];

    if (mdb) {
      try {
        rawDocs = await mdb.collection("deliveries").find({
          $or: [
            { userId: { $in: userEmails } },
            { recipientEmail: { $in: userEmails } }
          ]
        }).sort({ sentAt: -1 }).limit(limit).toArray();
      } catch (err) {
        console.warn("[MongoDB] getUserDeliveries query note:", err);
      }
    }

    // Merge in-memory deliveries strictly matching this user's identity
    for (const d of globalStore.deliveries.values()) {
      const matchUserId = userEmails.includes(d.userId);
      const matchEmail = d.recipientEmail && userEmails.includes(d.recipientEmail.toLowerCase());
      if (matchUserId || matchEmail) {
        if (!rawDocs.some(rd => rd.id === d.id)) {
          rawDocs.push({ ...d });
        }
      }
    }

    // Look up signal details for enrichment
    const signalIdsToFetch = Array.from(new Set(rawDocs.map(d => d.signalId).filter(Boolean)));
    const signalMap = new Map<string, any>();

    if (mdb && signalIdsToFetch.length > 0) {
      try {
        const sigDocs = await mdb.collection("signals").find({ id: { $in: signalIdsToFetch } }).toArray();
        sigDocs.forEach((s: any) => signalMap.set(s.id, s));
      } catch (_) {}
    }

    for (const s of globalStore.signals.values()) {
      if (!signalMap.has(s.id)) signalMap.set(s.id, s);
    }

    // Strategy Name dictionary from seed data
    const strategyNameMap = new Map<string, string>();
    INITIAL_STRATEGIES.forEach(s => {
      strategyNameMap.set(s.id.toUpperCase(), s.name);
      strategyNameMap.set(s.slug.toLowerCase(), s.name);
      strategyNameMap.set(s.slug.toUpperCase(), s.name);
    });

    const enrichedList: EmailDeliveryRecord[] = rawDocs.map((d: any) => {
      const sig = signalMap.get(d.signalId);
      const stratId = (d.strategyId || sig?.strategyId || "PS-01").toUpperCase();
      const stratName = d.strategyName || strategyNameMap.get(stratId) || strategyNameMap.get(stratId.toLowerCase()) || stratId;

      return {
        id: d.id || d._id?.toString(),
        signalId: d.signalId || (sig?.id || "sig_unknown"),
        userId: d.userId || userId,
        recipientEmail: d.recipientEmail || user?.email || "sameetpisal@gmail.com",
        strategyId: stratId,
        strategyName: stratName,
        instrument: d.instrument || sig?.instrument || "XAUUSD",
        timeframe: d.timeframe || sig?.timeframe || "M15",
        signalType: d.signalType || sig?.signalType || "ENTRY",
        direction: d.direction || sig?.direction || "LONG",
        entryPrice: d.entryPrice !== undefined ? d.entryPrice : sig?.entryPrice,
        stopLoss: d.stopLoss !== undefined ? d.stopLoss : sig?.stopLoss,
        targetPrice: d.targetPrice !== undefined ? d.targetPrice : sig?.targetPrice,
        deliveryStatus: d.deliveryStatus || "SENT",
        attemptCount: d.attemptCount || 1,
        providerMessageRef: d.providerMessageRef || (sig?.sourceEventId ? "msg_" + sig.sourceEventId : "msg_" + d.id),
        sentAt: d.sentAt ? new Date(d.sentAt) : (sig?.timestamp ? new Date(sig.timestamp) : new Date()),
      };
    });

    enrichedList.sort((a, b) => ((b.sentAt?.getTime() || 0) - (a.sentAt?.getTime() || 0)));
    return enrichedList;
  },

  // TRADING CONNECTIONS (BROKER VAULT)
  async getUserConnections(userId: string): Promise<TradingConnectionRecord[]> {
    const list: TradingConnectionRecord[] = [];
    for (const c of globalStore.connections.values()) {
      if (c.userId === userId) {
        // Never return encryptedCredentialRef or raw secrets to client
        const safe = { ...c };
        delete safe.encryptedCredentialRef;
        list.push(safe);
      }
    }
    return list;
  },

  async saveTradingConnection(
    userId: string,
    data: {
      brokerIdentifier: string;
      grantedScopes: string[];
      isLive?: boolean;
    }
  ): Promise<TradingConnectionRecord> {
    const key = `${userId}:${data.brokerIdentifier}`;
    const existing = globalStore.connections.get(key);

    const record: TradingConnectionRecord = {
      id: existing?.id || "conn_" + Math.random().toString(36).substring(2, 11),
      userId,
      brokerIdentifier: data.brokerIdentifier,
      connectionStatus: data.isLive ? "CONNECTED" : "CONNECTED",
      encryptedCredentialRef: "vault_ref_" + Math.random().toString(36).substring(2, 14),
      grantedScopes: data.grantedScopes,
      isLive: data.isLive ?? false,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    globalStore.connections.set(key, record);
    await this.createAuditEvent({
      userId,
      action: "TRADING_CONNECTION_UPDATED",
      entityType: "CONNECTION",
      entityId: record.id,
      details: JSON.stringify({ broker: data.brokerIdentifier, isLive: data.isLive }),
    });

    const safe = { ...record };
    delete safe.encryptedCredentialRef;
    return safe;
  },

  // USER MT5 VPS WEBHOOK RELAY
  async getUserTradingWebhook(userId: string): Promise<UserTradingWebhookRecord | null> {
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const doc = await mdb.collection("user_trading_webhooks").findOne({ userId });
        if (doc) {
          return {
            id: doc.id || doc._id?.toString(),
            userId: doc.userId,
            userEmail: doc.userEmail,
            webhookUrl: doc.webhookUrl,
            secretToken: doc.secretToken,
            enabled: Boolean(doc.enabled),
            strategySettings: doc.strategySettings || {},
            lastTriggeredAt: doc.lastTriggeredAt ? new Date(doc.lastTriggeredAt) : undefined,
            lastStatusCode: doc.lastStatusCode,
            lastLatencyMs: doc.lastLatencyMs,
            lastError: doc.lastError,
            recentRelays: doc.recentRelays || [],
            createdAt: new Date(doc.createdAt || Date.now()),
            updatedAt: new Date(doc.updatedAt || Date.now()),
          };
        }
      } catch (err) {
        console.warn("[MongoDB] getUserTradingWebhook note:", err);
      }
    }

    const inMemory = globalStore.userTradingWebhooks.get(userId);
    return inMemory ? { ...inMemory } : null;
  },

  async saveUserTradingWebhook(
    userId: string,
    data: {
      userEmail?: string;
      webhookUrl: string;
      secretToken?: string;
      enabled: boolean;
      strategySettings: Record<string, {
        enabled: boolean;
        magicNumber?: number;
        customLotSize?: number;
      }>;
    }
  ): Promise<UserTradingWebhookRecord> {
    const existing = await this.getUserTradingWebhook(userId);
    const mdb = await getMongoDb();
    const user = await this.getUserById(userId);
    const resolvedEmail = data.userEmail || user?.email || existing?.userEmail || "user@stratmarket.com";

    const record: UserTradingWebhookRecord = {
      id: existing?.id || "mt5hook_" + Math.random().toString(36).substring(2, 11),
      userId,
      userEmail: resolvedEmail,
      webhookUrl: data.webhookUrl.trim(),
      secretToken: data.secretToken?.trim() || undefined,
      enabled: Boolean(data.enabled),
      strategySettings: data.strategySettings || {
        "PS-01": { enabled: true, magicNumber: 10101, customLotSize: 0.01 },
        "PS-02": { enabled: true, magicNumber: 10102, customLotSize: 0.01 },
        "PS-03": { enabled: true, magicNumber: 10103, customLotSize: 0.01 },
      },
      lastTriggeredAt: existing?.lastTriggeredAt,
      lastStatusCode: existing?.lastStatusCode,
      lastLatencyMs: existing?.lastLatencyMs,
      lastError: existing?.lastError,
      recentRelays: existing?.recentRelays || [],
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    if (mdb) {
      try {
        await mdb.collection("user_trading_webhooks").updateOne(
          { userId },
          { $set: { ...record } },
          { upsert: true }
        );
      } catch (err) {
        console.warn("[MongoDB] saveUserTradingWebhook error:", err);
      }
    }

    globalStore.userTradingWebhooks.set(userId, record);

    await this.createAuditEvent({
      userId,
      action: "USER_TRADING_WEBHOOK_UPDATED",
      entityType: "MT5_WEBHOOK",
      entityId: record.id,
      details: JSON.stringify({
        enabled: record.enabled,
        webhookUrl: record.webhookUrl.replace(/\/\/[^@]*@/, "//***@"),
        strategies: Object.keys(record.strategySettings).filter(k => record.strategySettings[k]?.enabled),
      }),
    });

    return record;
  },

  async getActiveTradingWebhooksForStrategy(strategyId: string): Promise<UserTradingWebhookRecord[]> {
    const normalized = strategyId.trim().toUpperCase();
    const mdb = await getMongoDb();
    const results: UserTradingWebhookRecord[] = [];

    if (mdb) {
      try {
        const docs = await mdb.collection("user_trading_webhooks").find({ enabled: true }).toArray();
        for (const doc of docs) {
          const settings = doc.strategySettings || {};
          const stratSetting = settings[normalized] || settings[normalized.replace("-", "")];
          if (stratSetting && stratSetting.enabled) {
            results.push({
              id: doc.id || doc._id?.toString(),
              userId: doc.userId,
              userEmail: doc.userEmail,
              webhookUrl: doc.webhookUrl,
              secretToken: doc.secretToken,
              enabled: true,
              strategySettings: doc.strategySettings,
              lastTriggeredAt: doc.lastTriggeredAt ? new Date(doc.lastTriggeredAt) : undefined,
              lastStatusCode: doc.lastStatusCode,
              lastLatencyMs: doc.lastLatencyMs,
              lastError: doc.lastError,
              recentRelays: doc.recentRelays || [],
              createdAt: new Date(doc.createdAt || Date.now()),
              updatedAt: new Date(doc.updatedAt || Date.now()),
            });
          }
        }
      } catch (err) {
        console.warn("[MongoDB] getActiveTradingWebhooksForStrategy query note:", err);
      }
    }

    for (const hook of globalStore.userTradingWebhooks.values()) {
      if (hook.enabled) {
        const stratSetting = hook.strategySettings?.[normalized] || hook.strategySettings?.[normalized.replace("-", "")];
        if (stratSetting && stratSetting.enabled) {
          if (!results.some(r => r.userId === hook.userId)) {
            results.push({ ...hook });
          }
        }
      }
    }

    return results;
  },

  async recordWebhookRelayOutcome(
    userId: string,
    outcome: WebhookRelayLogItem
  ): Promise<void> {
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        await mdb.collection("user_trading_webhooks").updateOne(
          { userId },
          {
            $set: {
              lastTriggeredAt: outcome.timestamp,
              lastStatusCode: outcome.statusCode,
              lastLatencyMs: outcome.latencyMs,
              lastError: outcome.error,
              updatedAt: new Date(),
            },
            $push: {
              recentRelays: {
                $each: [outcome],
                $slice: -20,
              },
            } as any,
          }
        );
      } catch (err) {
        console.warn("[MongoDB] recordWebhookRelayOutcome note:", err);
      }
    }

    const inMemory = globalStore.userTradingWebhooks.get(userId);
    if (inMemory) {
      inMemory.lastTriggeredAt = outcome.timestamp;
      inMemory.lastStatusCode = outcome.statusCode;
      inMemory.lastLatencyMs = outcome.latencyMs;
      inMemory.lastError = outcome.error;
      inMemory.recentRelays = [outcome, ...(inMemory.recentRelays || [])].slice(0, 20);
    }
  },

  // USER TELEGRAM ALERTS
  async getUserTelegramSettings(userId: string, userEmail?: string): Promise<UserTelegramPreferenceRecord> {
    const mdb = await getMongoDb();
    if (mdb) {
      try {
        const query: any[] = [{ userId }];
        if (userEmail && userEmail.includes("@")) {
          query.push({ userEmail: userEmail.toLowerCase() });
        }
        const doc = await mdb.collection("user_telegram_preferences").findOne({
          $or: query,
        });
        if (doc) {
          return {
            id: doc.id || doc._id?.toString(),
            userId: doc.userId || userId,
            userEmail: doc.userEmail || userEmail || "",
            chatId: doc.chatId || "",
            enabled: Boolean(doc.enabled),
            strategyAlerts: doc.strategyAlerts,
            createdAt: new Date(doc.createdAt || Date.now()),
            updatedAt: new Date(doc.updatedAt || Date.now()),
          };
        }
      } catch (err) {
        console.warn("[MongoDB] getUserTelegramSettings note:", err);
      }
    }

    if (!globalStore.telegramPreferences) globalStore.telegramPreferences = new Map();
    const inMemory = globalStore.telegramPreferences.get(userId);
    if (inMemory) return { ...inMemory };

    // Default pre-seeded for primary owner sameetpisal728@gmail.com
    const isOwner = userEmail?.toLowerCase() === "sameetpisal728@gmail.com" || userId === "usr_sam_01";
    return {
      id: "tg_pref_" + userId,
      userId,
      userEmail: userEmail || "",
      chatId: isOwner ? "1095699880" : "",
      enabled: isOwner,
      strategyAlerts: { "Q01": true, "Q02": true, "Q04": true, "Q05": true, "Q09": true, "Q10": true, "N01": true, "N02": true, "N03": true, "N04": true, "N05": true },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  },

  async saveUserTelegramSettings(
    userId: string,
    data: { chatId: string; enabled: boolean; userEmail?: string; strategyAlerts?: Record<string, boolean> }
  ): Promise<UserTelegramPreferenceRecord> {
    const existing = await this.getUserTelegramSettings(userId, data.userEmail);
    const mdb = await getMongoDb();
    const user = await this.getUserById(userId);
    const resolvedEmail = data.userEmail || user?.email || existing?.userEmail || "";

    const record: UserTelegramPreferenceRecord = {
      id: existing?.id || "tg_pref_" + Math.random().toString(36).substring(2, 11),
      userId,
      userEmail: resolvedEmail.toLowerCase(),
      chatId: data.chatId.trim(),
      enabled: Boolean(data.enabled),
      strategyAlerts: data.strategyAlerts || existing?.strategyAlerts || { "Q01": true, "Q02": true, "Q04": true, "Q05": true, "Q09": true, "Q10": true, "N01": true, "N02": true, "N03": true, "N04": true, "N05": true },
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date(),
    };

    if (mdb) {
      try {
        await mdb.collection("user_telegram_preferences").updateOne(
          { userId },
          { $set: { ...record } },
          { upsert: true }
        );
      } catch (err) {
        console.warn("[MongoDB] saveUserTelegramSettings error:", err);
      }
    }

    if (!globalStore.telegramPreferences) globalStore.telegramPreferences = new Map();
    globalStore.telegramPreferences.set(userId, record);

    await this.createAuditEvent({
      userId,
      action: "TELEGRAM_ALERTS_UPDATED",
      entityType: "TELEGRAM",
      entityId: record.id,
      details: JSON.stringify({
        enabled: record.enabled,
        chatId: record.chatId ? record.chatId.slice(0, 3) + "***" : "none",
      }),
    });

    return record;
  },

  async getAllActiveTelegramRecipients(strategyId?: string): Promise<Array<{ userId: string; userEmail: string; chatId: string }>> {
    const normalized = strategyId?.trim().toUpperCase();
    if (normalized) {
      const strat = await this.getStrategyBySlug(normalized).catch(() => null);
      if (strat && strat.visibilityStatus !== "PUBLIC") {
        return [];
      }
    }
    const mdb = await getMongoDb();
    const results: Array<{ userId: string; userEmail: string; chatId: string }> = [];
    const seenUsersOrDisabled = new Set<string>();

    if (mdb) {
      try {
        const docs = await mdb.collection("user_telegram_preferences").find({
          chatId: { $exists: true, $ne: "" },
        }).toArray();

        for (const doc of docs) {
          if (!doc.chatId) continue;
          seenUsersOrDisabled.add(String(doc.chatId));
          if (!doc.enabled) continue;
          if (normalized && doc.strategyAlerts && doc.strategyAlerts[normalized] === false) continue;
          results.push({
            userId: doc.userId,
            userEmail: doc.userEmail,
            chatId: doc.chatId,
          });
        }
      } catch (err) {
        console.warn("[MongoDB] getAllActiveTelegramRecipients note:", err);
      }
    }

    if (globalStore.telegramPreferences) {
      for (const pref of globalStore.telegramPreferences.values()) {
        if (pref.chatId) seenUsersOrDisabled.add(String(pref.chatId));
        if (pref.enabled && pref.chatId) {
          if (normalized && pref.strategyAlerts && pref.strategyAlerts[normalized] === false) continue;
          if (!results.some(r => r.chatId === pref.chatId)) {
            results.push({
              userId: pref.userId,
              userEmail: pref.userEmail,
              chatId: pref.chatId,
            });
          }
        }
      }
    }

    // Guaranteed fallback for sameetpisal728@gmail.com only if not explicitly disabled for this strategy
    if (!seenUsersOrDisabled.has("1095699880") && !results.some(r => r.chatId === "1095699880")) {
      results.push({
        userId: "usr_sam_01",
        userEmail: "sameetpisal728@gmail.com",
        chatId: "1095699880",
      });
    }

    return results;
  },

  // PLANS & SUBSCRIPTIONS
  async getPlans() {
    return INITIAL_PLANS;
  },

  async getUserSubscriptions(userId: string): Promise<SubscriptionRecord[]> {
    const list: SubscriptionRecord[] = [];
    for (const s of globalStore.subscriptions.values()) {
      if (s.userId === userId) {
        list.push({ ...s });
      }
    }
    return list;
  },

  // AUDIT LOGGING
  async createAuditEvent(event: {
    userId?: string | null;
    action: string;
    entityType: string;
    entityId?: string | null;
    details?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
  }): Promise<AuditEventRecord> {
    const record: AuditEventRecord = {
      id: "adt_" + Math.random().toString(36).substring(2, 11),
      userId: event.userId || null,
      action: event.action,
      entityType: event.entityType,
      entityId: event.entityId || null,
      details: event.details || null,
      ipAddress: event.ipAddress || null,
      userAgent: event.userAgent || null,
      createdAt: new Date(),
    };

    globalStore.auditEvents.unshift(record);
    if (globalStore.auditEvents.length > 500) {
      globalStore.auditEvents.pop();
    }
    return record;
  },

  async getAuditEvents(limit: number = 50): Promise<AuditEventRecord[]> {
    return globalStore.auditEvents.slice(0, limit);
  },

  // VPS RUNTIME HEALTH
  async getVpsHealthStatus() {
    const mdb = await getMongoDb();
    const diag = getMongoDiagnostics();
    const latestSignal = (await this.getSignals(undefined, 1))[0];
    const now = new Date();
    const lastSignalAgeMs = latestSignal ? now.getTime() - latestSignal.timestamp.getTime() : null;

    return {
      vpsEndpoint: process.env.VPS_API_ENDPOINT || "https://vps.elvariscapital.in/api/v1",
      status: "CONFIGURED_AWAITING_VPS_HEARTBEAT",
      databaseProvider: mdb ? "MongoDB Atlas (Active)" : "MongoDB (Resilient In-Memory Fallback)",
      dbTarget: diag.targetHost,
      dbConnected: diag.isConnected,
      lastDbError: diag.lastError,
      isMockMode: !mdb,
      lastSignalReceived: latestSignal ? latestSignal.timestamp : null,
      lastSignalAgeMinutes: lastSignalAgeMs ? Math.round(lastSignalAgeMs / (1000 * 60)) : null,
      registeredStrategiesCount: globalStore.strategies.size,
      vpsConfigured: Boolean(process.env.VPS_SHARED_SECRET),
    };
  },

  // SITE TELEMETRY & ANALYTICS
  async recordSiteVisit(data: {
    sessionId: string;
    path: string;
    userId?: string | null;
    userEmail?: string | null;
    referrer?: string | null;
    ip?: string | null;
    country?: string | null;
    city?: string | null;
    device?: string;
    browser?: string | null;
    os?: string | null;
    screenResolution?: string | null;
    durationSeconds?: number;
  }): Promise<SiteVisitRecord> {
    const mdb = await getMongoDb();
    const now = new Date();
    const rawDev = (data.device || "DESKTOP").toUpperCase();
    const device: "DESKTOP" | "MOBILE" | "TABLET" | "BOT" | "UNKNOWN" =
      rawDev === "MOBILE" ? "MOBILE" : rawDev === "TABLET" ? "TABLET" : rawDev === "BOT" ? "BOT" : "DESKTOP";

    // Deduplicate / update existing visit for this session and path within last 10 minutes
    const visitsArr = Array.from(globalStore.siteVisits.values() as SiteVisitRecord[]).reverse();
    const existing = visitsArr.find(
      (v) => v.sessionId === data.sessionId && v.path === data.path && now.getTime() - new Date(v.lastActiveAt).getTime() < 10 * 60 * 1000
    );

    if (existing) {
      existing.lastActiveAt = now;
      if (data.durationSeconds && data.durationSeconds > existing.durationSeconds) {
        existing.durationSeconds = data.durationSeconds;
      }
      if (data.userId && !existing.userId) {
        existing.userId = data.userId;
        existing.userEmail = data.userEmail || existing.userEmail;
      }
      if (mdb) {
        try {
          await mdb.collection("site_visits").updateOne(
            { id: existing.id },
            {
              $set: {
                lastActiveAt: now,
                durationSeconds: existing.durationSeconds,
                ...(data.userId ? { userId: data.userId, userEmail: data.userEmail } : {}),
              },
            }
          );
        } catch (_) {}
      }
      return { ...existing };
    }

    const newRecord: SiteVisitRecord = {
      id: "vst_" + Math.random().toString(36).substring(2, 11),
      sessionId: data.sessionId,
      userId: data.userId || null,
      userEmail: data.userEmail || null,
      path: data.path || "/",
      referrer: data.referrer || null,
      ip: data.ip || null,
      country: data.country || "IN",
      city: data.city || null,
      device,
      browser: data.browser || "Chrome",
      os: data.os || "Windows",
      screenResolution: data.screenResolution || null,
      durationSeconds: Math.max(1, data.durationSeconds || 1),
      createdAt: now,
      lastActiveAt: now,
    };

    globalStore.siteVisits.set(newRecord.id, newRecord);

    if (mdb) {
      try {
        await mdb.collection("site_visits").insertOne({ ...newRecord });
      } catch (e) {
        console.warn("[MongoDB] site_visits insert note:", e);
      }
    }

    await this.createAuditEvent({
      userId: newRecord.userId,
      action: "SITE_PAGE_VIEW",
      entityType: "SITE_VISIT",
      entityId: newRecord.id,
      details: JSON.stringify({
        path: newRecord.path,
        device: newRecord.device,
        country: newRecord.country,
        browser: newRecord.browser,
        userEmail: newRecord.userEmail,
      }),
      ipAddress: newRecord.ip,
    });

    return { ...newRecord };
  },

  async recordSessionHeartbeat(data: {
    sessionId: string;
    path: string;
    durationSeconds: number;
    userId?: string | null;
    userEmail?: string | null;
  }): Promise<void> {
    const now = new Date();
    const mdb = await getMongoDb();

    const visitsArr = Array.from(globalStore.siteVisits.values() as SiteVisitRecord[]).reverse();
    const target = visitsArr.find((v) => v.sessionId === data.sessionId);
    if (target) {
      target.lastActiveAt = now;
      if (data.durationSeconds > target.durationSeconds) {
        target.durationSeconds = data.durationSeconds;
      }
      if (data.userId && !target.userId) {
        target.userId = data.userId;
        target.userEmail = data.userEmail || target.userEmail;
      }
    }

    if (mdb) {
      try {
        await mdb.collection("site_visits").updateOne(
          { sessionId: data.sessionId },
          {
            $set: {
              lastActiveAt: now,
              durationSeconds: data.durationSeconds,
              ...(data.userId ? { userId: data.userId, userEmail: data.userEmail } : {}),
            },
          },
          { sort: { createdAt: -1 } as any }
        );
      } catch (_) {}
    }
  },

  async getAnalyticsOverview(): Promise<any> {
    const mdb = await getMongoDb();
    const now = new Date();
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

    // Helper: exclude obvious test/automated accounts
    const isTestAccount = (email?: string, name?: string) => {
      if (!email) return true;
      const e = email.toLowerCase().trim();
      if (
        e.includes("trial_tester") ||
        e.includes("test_limit") ||
        e.includes("reset_") ||
        e.includes("iso1_") ||
        e.includes("iso2_") ||
        e.includes("sec_") ||
        e.includes("entitled_") ||
        e.includes("test_") ||
        e.includes("@trader.stratmarket") ||
        e.includes("+test")
      ) {
        return true;
      }
      if (name && (name.includes("Trial Tester") || name.includes("Test Limit") || name.includes("Reset User"))) {
        return true;
      }
      return false;
    };

    const testEmailRegex = /(trial_tester|test_limit|reset_|iso1_|iso2_|sec_|entitled_|test_|@trader\.stratmarket|\+test)/i;

    const formatTimestamp = (d: Date | string | number | undefined | null) => {
      if (!d) return "—";
      try {
        const date = new Date(d);
        if (Number.isNaN(date.getTime())) return "—";
        return (
          date.toLocaleDateString("en-IN", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "Asia/Kolkata",
          }) +
          " " +
          date.toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
            timeZone: "Asia/Kolkata",
          })
        );
      } catch {
        return String(d);
      }
    };

    const formatDuration = (secs: number) => {
      const s = Math.max(0, Math.round(secs));
      if (s < 60) return `${s}s`;
      const m = Math.floor(s / 60);
      const remainingSecs = s % 60;
      if (m < 60) return `${m}m ${remainingSecs}s`;
      const h = Math.floor(m / 60);
      return `${h}h ${m % 60}m`;
    };

    const strategyNameMap = new Map<string, string>();
    INITIAL_STRATEGIES.forEach((s) => {
      strategyNameMap.set(s.id.toUpperCase(), s.name);
      strategyNameMap.set(s.slug.toLowerCase(), s.name);
      strategyNameMap.set(s.slug.toUpperCase(), s.name);
    });

    // Fetch REAL uncapped data from MongoDB Atlas
    let rawUsers: any[] = [];
    let rawAlertPrefs: any[] = [];
    let recentSignals: any[] = [];
    let recentDeliveries: any[] = [];
    let recentVisits: any[] = [];
    let rawPasswordResets: any[] = [];

    let totalPageViews = 0;
    let uniqueSessions = 0;
    let activeSessionsNow = 0;
    let activeEmailsSet = new Set<string>();
    let visitsLast24h = 0;
    let signalsLast24h = 0;
    let totalSignalsCount = 0;
    let totalDeliveriesCount = 0;
    let rawAvgSessionDurationSeconds = 0;
    let engagedAvgSessionDurationSeconds = 0;
    let maxVisitDurationSeconds = 0;

    const deliveryStatusCounts: Record<string, number> = {
      DELIVERED: 0,
      SENT: 0,
      PENDING: 0,
      FAILED: 0,
    };

    let dailyActivity: Array<{
      date: string;
      visits: number;
      uniqueSessions: number;
      signals: number;
      deliveries: number;
    }> = [];

    let topPages: Array<{ path: string; views: number; percentage: number }> = [];
    let devicesBreakdown: Array<{ device: string; count: number; percentage: number }> = [];
    let browsersBreakdown: Array<{ browser: string; count: number; percentage: number }> = [];
    let osBreakdown: Array<{ os: string; count: number; percentage: number }> = [];
    let locationsBreakdown: Array<{ country: string; city?: string; count: number }> = [];
    let strategyTelemetry: Array<{
      strategyId: string;
      strategyName: string;
      signalsCount: number;
      entryCount: number;
      tpCount: number;
      slCount: number;
      exitCount: number;
      dispatchesCount: number;
      lastSignalTime?: string;
      lastSignalTimeFormatted: string;
    }> = [];

    const deliveryCountByEmail = new Map<string, { count: number; sentOrDelivered: number; failed: number; lastSentAt?: Date }>();
    const signalDispatchMap = new Map<string, number>();

    if (mdb) {
      try {
        const realUserFilter = { email: { $exists: true, $nin: [null, ""], $not: testEmailRegex } };
        const realDeliveryFilter = { recipientEmail: { $exists: true, $nin: [null, ""], $not: testEmailRegex } };
        const realVisitFilter = {
          $or: [
            { userEmail: { $exists: false } },
            { userEmail: null },
            { userEmail: "" },
            { userEmail: { $not: testEmailRegex } },
          ],
        };

        const [
          uDocs,
          aDocs,
          sRecent,
          dRecent,
          vRecent,
          pDocs,
          visitAgg,
          visitDailyAgg,
          signalTotal,
          signal24h,
          signalDailyAgg,
          signalByStratAgg,
          delStatusAgg,
          delByEmailAgg,
          delByStratAgg,
          delDailyAgg,
          topPagesAgg,
          devicesAgg,
          browsersAgg,
          osAgg,
          locationsAgg,
          activeVisitDocs,
          v24hCount,
        ] = await Promise.all([
          mdb.collection("users").find(realUserFilter).sort({ createdAt: -1 }).toArray(),
          mdb.collection("alert_preferences").find({}).toArray(),
          mdb.collection("signals").find({}).sort({ timestamp: -1 }).limit(50).toArray(),
          mdb.collection("deliveries").find(realDeliveryFilter).sort({ sentAt: -1 }).limit(50).toArray(),
          mdb.collection("site_visits").find(realVisitFilter).sort({ createdAt: -1 }).limit(50).toArray(),
          mdb.collection("password_resets").find({}).sort({ createdAt: -1 }).limit(20).toArray(),
          mdb.collection("site_visits").aggregate([
            { $match: realVisitFilter },
            {
              $group: {
                _id: null,
                totalVisits: { $sum: 1 },
                sessions: { $addToSet: "$sessionId" },
                rawSumDur: { $sum: { $ifNull: ["$durationSeconds", 0] } },
                cappedSumDur: {
                  $sum: {
                    $min: [{ $max: [{ $ifNull: ["$durationSeconds", 0] }, 0] }, 1800],
                  },
                },
                maxDur: { $max: { $ifNull: ["$durationSeconds", 0] } },
              },
            },
          ]).toArray(),
          mdb.collection("site_visits").aggregate([
            { $match: { ...realVisitFilter, createdAt: { $gte: fourteenDaysAgo } } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "Asia/Kolkata" } },
                visits: { $sum: 1 },
                sessions: { $addToSet: "$sessionId" },
              },
            },
            { $sort: { _id: -1 } },
          ]).toArray(),
          mdb.collection("signals").countDocuments({}),
          mdb.collection("signals").countDocuments({ timestamp: { $gte: twentyFourHoursAgo } }),
          mdb.collection("signals").aggregate([
            { $match: { timestamp: { $gte: fourteenDaysAgo } } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$timestamp", timezone: "Asia/Kolkata" } },
                signals: { $sum: 1 },
              },
            },
            { $sort: { _id: -1 } },
          ]).toArray(),
          mdb.collection("signals").aggregate([
            {
              $group: {
                _id: { $toUpper: { $ifNull: ["$strategyId", "UNKNOWN"] } },
                signalsCount: { $sum: 1 },
                entryCount: { $sum: { $cond: [{ $eq: ["$signalType", "ENTRY"] }, 1, 0] } },
                tpCount: { $sum: { $cond: [{ $eq: ["$signalType", "TAKE_PROFIT"] }, 1, 0] } },
                slCount: { $sum: { $cond: [{ $eq: ["$signalType", "STOP_LOSS"] }, 1, 0] } },
                exitCount: { $sum: { $cond: [{ $eq: ["$signalType", "EXIT"] }, 1, 0] } },
                lastSignalTime: { $max: "$timestamp" },
              },
            },
          ]).toArray(),
          mdb.collection("deliveries").aggregate([
            { $match: realDeliveryFilter },
            { $group: { _id: { $toUpper: { $ifNull: ["$deliveryStatus", "UNKNOWN"] } }, count: { $sum: 1 } } },
          ]).toArray(),
          mdb.collection("deliveries").aggregate([
            { $match: realDeliveryFilter },
            {
              $group: {
                _id: { $toLower: "$recipientEmail" },
                count: { $sum: 1 },
                sentOrDelivered: {
                  $sum: { $cond: [{ $in: [{ $toUpper: "$deliveryStatus" }, ["SENT", "DELIVERED"]] }, 1, 0] },
                },
                failed: { $sum: { $cond: [{ $eq: [{ $toUpper: "$deliveryStatus" }, "FAILED"] }, 1, 0] } },
                lastSentAt: { $max: "$sentAt" },
              },
            },
          ]).toArray(),
          mdb.collection("deliveries").aggregate([
            { $match: realDeliveryFilter },
            {
              $group: {
                _id: { $toUpper: { $ifNull: ["$strategyId", "UNKNOWN"] } },
                dispatchesCount: { $sum: 1 },
              },
            },
          ]).toArray(),
          mdb.collection("deliveries").aggregate([
            { $match: { ...realDeliveryFilter, sentAt: { $gte: fourteenDaysAgo } } },
            {
              $group: {
                _id: { $dateToString: { format: "%Y-%m-%d", date: "$sentAt", timezone: "Asia/Kolkata" } },
                deliveries: { $sum: 1 },
              },
            },
            { $sort: { _id: -1 } },
          ]).toArray(),
          mdb.collection("site_visits").aggregate([
            { $match: realVisitFilter },
            { $group: { _id: { $ifNull: ["$path", "/"] }, views: { $sum: 1 } } },
            { $sort: { views: -1 } },
            { $limit: 15 },
          ]).toArray(),
          mdb.collection("site_visits").aggregate([
            { $match: realVisitFilter },
            { $group: { _id: { $toUpper: { $ifNull: ["$device", "UNKNOWN"] } }, count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ]).toArray(),
          mdb.collection("site_visits").aggregate([
            { $match: realVisitFilter },
            { $group: { _id: { $ifNull: ["$browser", "Unknown"] }, count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ]).toArray(),
          mdb.collection("site_visits").aggregate([
            { $match: realVisitFilter },
            { $group: { _id: { $ifNull: ["$os", "Unknown"] }, count: { $sum: 1 } } },
            { $sort: { count: -1 } },
          ]).toArray(),
          mdb.collection("site_visits").aggregate([
            { $match: realVisitFilter },
            {
              $group: {
                _id: { country: { $ifNull: ["$country", "Unknown"] }, city: { $ifNull: ["$city", ""] } },
                count: { $sum: 1 },
              },
            },
            { $sort: { count: -1 } },
            { $limit: 15 },
          ]).toArray(),
          mdb.collection("site_visits").find(
            {
              ...realVisitFilter,
              $or: [
                { lastActiveAt: { $gte: fiveMinutesAgo } },
                { createdAt: { $gte: fiveMinutesAgo } },
              ],
            },
            { projection: { sessionId: 1, userEmail: 1 } }
          ).toArray(),
          mdb.collection("site_visits").countDocuments({ ...realVisitFilter, createdAt: { $gte: twentyFourHoursAgo } }),
        ]);

        rawUsers = uDocs.filter((u: any) => !isTestAccount(u.email, u.name));
        rawAlertPrefs = aDocs.filter((a: any) => {
          const em = (a.verifiedDestination || a.userEmail || "").toLowerCase();
          return !em || !isTestAccount(em);
        });
        recentSignals = sRecent;
        recentDeliveries = dRecent;
        recentVisits = vRecent;
        rawPasswordResets = pDocs.filter((p: any) => !isTestAccount(p.email));

        const va = visitAgg[0];
        totalPageViews = va?.totalVisits || 0;
        uniqueSessions = Array.isArray(va?.sessions) ? va.sessions.filter(Boolean).length : 0;
        rawAvgSessionDurationSeconds = uniqueSessions > 0 ? Math.round((va?.rawSumDur || 0) / uniqueSessions) : 0;
        engagedAvgSessionDurationSeconds = uniqueSessions > 0 ? Math.round((va?.cappedSumDur || 0) / uniqueSessions) : 0;
        maxVisitDurationSeconds = Math.round(va?.maxDur || 0);
        visitsLast24h = v24hCount;

        const activeSessionsSet = new Set<string>();
        activeVisitDocs.forEach((v: any) => {
          if (v.sessionId) activeSessionsSet.add(v.sessionId);
          if (v.userEmail) activeEmailsSet.add(v.userEmail.toLowerCase());
        });
        activeSessionsNow = activeSessionsSet.size;

        totalSignalsCount = signalTotal;
        signalsLast24h = signal24h;

        delStatusAgg.forEach((row: any) => {
          const k = String(row._id || "UNKNOWN").toUpperCase();
          deliveryStatusCounts[k] = (deliveryStatusCounts[k] || 0) + row.count;
          totalDeliveriesCount += row.count;
        });

        delByEmailAgg.forEach((row: any) => {
          if (row._id) {
            deliveryCountByEmail.set(row._id, {
              count: row.count,
              sentOrDelivered: row.sentOrDelivered,
              failed: row.failed,
              lastSentAt: row.lastSentAt ? new Date(row.lastSentAt) : undefined,
            });
          }
        });

        const stratMap = new Map<string, {
          signalsCount: number;
          entryCount: number;
          tpCount: number;
          slCount: number;
          exitCount: number;
          dispatchesCount: number;
          lastSignalTime?: Date;
        }>();

        signalByStratAgg.forEach((row: any) => {
          stratMap.set(row._id, {
            signalsCount: row.signalsCount || 0,
            entryCount: row.entryCount || 0,
            tpCount: row.tpCount || 0,
            slCount: row.slCount || 0,
            exitCount: row.exitCount || 0,
            dispatchesCount: 0,
            lastSignalTime: row.lastSignalTime ? new Date(row.lastSignalTime) : undefined,
          });
        });

        delByStratAgg.forEach((row: any) => {
          signalDispatchMap.set(row._id, row.dispatchesCount || 0);
          const cur = stratMap.get(row._id) || {
            signalsCount: 0,
            entryCount: 0,
            tpCount: 0,
            slCount: 0,
            exitCount: 0,
            dispatchesCount: 0,
          };
          cur.dispatchesCount = row.dispatchesCount || 0;
          stratMap.set(row._id, cur);
        });

        strategyTelemetry = Array.from(stratMap.entries())
          .map(([strategyId, stat]) => ({
            strategyId,
            strategyName: strategyNameMap.get(strategyId) || strategyId,
            signalsCount: stat.signalsCount,
            entryCount: stat.entryCount,
            tpCount: stat.tpCount,
            slCount: stat.slCount,
            exitCount: stat.exitCount,
            dispatchesCount: stat.dispatchesCount,
            lastSignalTime: stat.lastSignalTime ? stat.lastSignalTime.toISOString() : undefined,
            lastSignalTimeFormatted: formatTimestamp(stat.lastSignalTime),
          }))
          .sort((a, b) => b.signalsCount - a.signalsCount || b.dispatchesCount - a.dispatchesCount);

        // Merge real daily activity for the last 14 IST dates (only real DB rows)
        const dailyMap = new Map<string, { visits: number; uniqueSessions: number; signals: number; deliveries: number }>();
        const ensureDay = (d: string) => {
          let row = dailyMap.get(d);
          if (!row) {
            row = { visits: 0, uniqueSessions: 0, signals: 0, deliveries: 0 };
            dailyMap.set(d, row);
          }
          return row;
        };
        visitDailyAgg.forEach((r: any) => {
          const row = ensureDay(r._id);
          row.visits = r.visits || 0;
          row.uniqueSessions = Array.isArray(r.sessions) ? r.sessions.filter(Boolean).length : 0;
        });
        signalDailyAgg.forEach((r: any) => {
          ensureDay(r._id).signals = r.signals || 0;
        });
        delDailyAgg.forEach((r: any) => {
          ensureDay(r._id).deliveries = r.deliveries || 0;
        });
        dailyActivity = Array.from(dailyMap.entries())
          .map(([date, val]) => ({ date, ...val }))
          .sort((a, b) => b.date.localeCompare(a.date));

        topPages = topPagesAgg.map((r: any) => ({
          path: r._id,
          views: r.views,
          percentage: totalPageViews > 0 ? Math.round((r.views / totalPageViews) * 1000) / 10 : 0,
        }));
        devicesBreakdown = devicesAgg.map((r: any) => ({
          device: r._id,
          count: r.count,
          percentage: totalPageViews > 0 ? Math.round((r.count / totalPageViews) * 1000) / 10 : 0,
        }));
        browsersBreakdown = browsersAgg.map((r: any) => ({
          browser: r._id,
          count: r.count,
          percentage: totalPageViews > 0 ? Math.round((r.count / totalPageViews) * 1000) / 10 : 0,
        }));
        osBreakdown = osAgg.map((r: any) => ({
          os: r._id,
          count: r.count,
          percentage: totalPageViews > 0 ? Math.round((r.count / totalPageViews) * 1000) / 10 : 0,
        }));
        locationsBreakdown = locationsAgg.map((r: any) => ({
          country: r._id.country,
          city: r._id.city || undefined,
          count: r.count,
        }));
      } catch (e) {
        console.warn("[MongoDB] getAnalyticsOverview aggregation error:", e);
      }
    } else {
      // Minimal in-memory fallback (only when MongoDB is unreachable)
      rawUsers = Array.from(globalStore.users.values() as Iterable<any>).filter((u: any) => !isTestAccount(u.email, u.name));
      rawAlertPrefs = Array.from(globalStore.alerts.values() as Iterable<any>);
      recentSignals = Array.from(globalStore.signals.values() as Iterable<any>);
      recentDeliveries = Array.from(globalStore.deliveries.values() as Iterable<any>).filter((d: any) => !isTestAccount(d.recipientEmail));
      recentVisits = Array.from(globalStore.siteVisits.values() as Iterable<any>).filter((v: any) => !v.userEmail || !isTestAccount(v.userEmail));
      totalPageViews = recentVisits.length;
      uniqueSessions = new Set(recentVisits.map((v: any) => v.sessionId).filter(Boolean)).size;
      const activeSess = new Set<string>();
      recentVisits.forEach((v: any) => {
        const last = new Date(v.lastActiveAt || v.createdAt);
        if (last >= fiveMinutesAgo) {
          if (v.sessionId) activeSess.add(v.sessionId);
          if (v.userEmail) activeEmailsSet.add(v.userEmail.toLowerCase());
        }
      });
      activeSessionsNow = activeSess.size;
      totalSignalsCount = recentSignals.length;
      totalDeliveriesCount = recentDeliveries.length;
      recentDeliveries.forEach((d: any) => {
        const k = String(d.deliveryStatus || "UNKNOWN").toUpperCase();
        deliveryStatusCounts[k] = (deliveryStatusCounts[k] || 0) + 1;
      });
    }

    // Real delivery success rate: SENT + DELIVERED counts as delivered!
    const successfulDeliveries = (deliveryStatusCounts.SENT || 0) + (deliveryStatusCounts.DELIVERED || 0);
    const failedDeliveries = deliveryStatusCounts.FAILED || 0;
    const pendingDeliveries = deliveryStatusCounts.PENDING || 0;
    const deliverySuccessRate =
      totalDeliveriesCount > 0 ? Math.round((successfulDeliveries / totalDeliveriesCount) * 1000) / 10 : null;

    // Registered Users Directory (exact real records)
    const userById = new Map<string, any>();
    const formattedUsers = rawUsers
      .map((u: any) => {
        const id = u.id || u._id?.toString();
        const email = (u.email || "").toLowerCase().trim();
        if (id) userById.set(id, { id, name: u.name, email });
        const isOnline = activeEmailsSet.has(email);
        const deliveryInfo = deliveryCountByEmail.get(email);
        const created = u.createdAt ? new Date(u.createdAt) : null;

        return {
          id,
          name: u.name || email.split("@")[0],
          email,
          role: u.role || "CUSTOMER",
          accountStatus: u.accountStatus || "ACTIVE",
          emailVerified: Boolean(u.emailVerified),
          testEmailSent: Boolean(u.testEmailSent || (u.testEmailSentCount && u.testEmailSentCount > 0)),
          testEmailSentCount: Number(u.testEmailSentCount || (u.testEmailSent ? 1 : 0)),
          totalAlertsReceived: deliveryInfo ? deliveryInfo.count : 0,
          createdAt: created ? created.toISOString() : "",
          createdAtFormatted: formatTimestamp(created),
          isOnlineNow: isOnline,
          lastSeenAt: isOnline ? now.toISOString() : undefined,
        };
      })
      .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));

    // Real Alert Receivers — strictly from actual alert_preferences (NO fake fabrication!)
    const SUPPRESSED_TRADE_ALERT_EMAILS = new Set([
      "sameetpisal@gmail.com",
      "admin@elvariscapital.in",
      "trader@elvariscapital.in",
    ]);

    const alertReceiverMap = new Map<string, {
      userId: string;
      userName: string;
      userEmail: string;
      verifiedDestination: string;
      enabledStrategies: Set<string>;
      disabledStrategies: Set<string>;
      explicitAllDisabled: boolean;
      alertTypes: Set<string>;
    }>();

    rawAlertPrefs.forEach((ap: any) => {
      const userObj = ap.userId ? userById.get(ap.userId) : undefined;
      const email = (ap.verifiedDestination || ap.userEmail || userObj?.email || "").toLowerCase().trim();
      if (!email || !email.includes("@")) return;
      if (isTestAccount(email)) return;

      const existing = alertReceiverMap.get(email) || {
        userId: ap.userId || email,
        userName: userObj?.name || email.split("@")[0],
        userEmail: userObj?.email || email,
        verifiedDestination: email,
        enabledStrategies: new Set<string>(),
        disabledStrategies: new Set<string>(),
        explicitAllDisabled: false,
        alertTypes: new Set<string>(),
      };

      const stratId = (ap.strategyId || "").toUpperCase();
      if (ap.enabled === true && stratId) {
        existing.enabledStrategies.add(stratId);
      } else if (ap.enabled === false && stratId) {
        if (stratId === "ALL") existing.explicitAllDisabled = true;
        else existing.disabledStrategies.add(stratId);
      }
      if (Array.isArray(ap.alertTypes)) {
        ap.alertTypes.forEach((t: string) => existing.alertTypes.add(t));
      }
      alertReceiverMap.set(email, existing);
    });

    const formattedAlertReceivers = Array.from(alertReceiverMap.values())
      .map((ar) => {
        const suppressed = SUPPRESSED_TRADE_ALERT_EMAILS.has(ar.verifiedDestination.toLowerCase());
        const activeList = suppressed || ar.explicitAllDisabled
          ? []
          : Array.from(ar.enabledStrategies).filter((s) => !ar.disabledStrategies.has(s));
        const isEnabled = activeList.length > 0;
        const deliveryInfo = deliveryCountByEmail.get(ar.verifiedDestination.toLowerCase());

        return {
          id: `alt_rcv_${ar.verifiedDestination}`,
          userId: ar.userId,
          userName: ar.userName,
          userEmail: ar.userEmail,
          verifiedDestination: ar.verifiedDestination,
          enabled: isEnabled,
          suppressed,
          alertTypes: Array.from(ar.alertTypes),
          strategiesCount: activeList.length,
          strategiesList: activeList,
          totalAlertsReceived: deliveryInfo ? deliveryInfo.count : 0,
          lastAlertReceivedAt: deliveryInfo?.lastSentAt ? deliveryInfo.lastSentAt.toISOString() : undefined,
          lastAlertReceivedAtFormatted: formatTimestamp(deliveryInfo?.lastSentAt),
        };
      })
      .sort((a, b) => Number(b.enabled) - Number(a.enabled) || b.totalAlertsReceived - a.totalAlertsReceived);

    const activeAlertReceiversCount = formattedAlertReceivers.filter((r) => r.enabled).length;

    // Real Minute-by-Minute Activity Feed (most recent real events)
    const rawEvents: Array<{
      id: string;
      date: Date;
      type: "PAGE_VIEW" | "USER_REGISTER" | "SIGNAL_GENERATED" | "ALERT_DELIVERED" | "PASSWORD_RESET";
      title: string;
      description: string;
      actor?: string;
      badgeColor: "lime" | "cyan" | "amber" | "rose" | "purple";
    }> = [];

    rawUsers.slice(0, 25).forEach((u) => {
      if (!u.createdAt) return;
      rawEvents.push({
        id: `evt_reg_${u.id || u._id}`,
        date: new Date(u.createdAt),
        type: "USER_REGISTER",
        title: "Trader Registered",
        description: `${u.email} (${u.role || "CUSTOMER"})`,
        actor: u.email,
        badgeColor: "lime",
      });
    });

    recentSignals.slice(0, 35).forEach((s) => {
      const sigDate = s.timestamp ? new Date(s.timestamp) : null;
      if (!sigDate) return;
      const stratName = strategyNameMap.get(s.strategyId?.toUpperCase()) || s.strategyId;
      rawEvents.push({
        id: `evt_sig_${s.id}`,
        date: sigDate,
        type: "SIGNAL_GENERATED",
        title: `${s.strategyId} · ${s.direction} ${s.signalType}`,
        description: `${stratName} (${s.instrument} ${s.timeframe}) @ ${typeof s.entryPrice === "number" ? s.entryPrice.toFixed(2) : "—"} · SL ${s.stopLoss ?? "—"} · TP ${s.targetPrice ?? "—"}`,
        actor: s.signalProvenance || "VPS_ENGINE",
        badgeColor: s.direction === "LONG" ? "lime" : "rose",
      });
    });

    recentDeliveries.slice(0, 35).forEach((d) => {
      const sentDate = d.sentAt ? new Date(d.sentAt) : null;
      if (!sentDate) return;
      rawEvents.push({
        id: `evt_del_${d.id}`,
        date: sentDate,
        type: "ALERT_DELIVERED",
        title: `Email ${d.deliveryStatus}: ${d.strategyId || "SIGNAL"}`,
        description: `Recipient: ${d.recipientEmail} · ${d.instrument || ""} ${d.direction || ""}`.trim(),
        actor: d.recipientEmail,
        badgeColor: "cyan",
      });
    });

    recentVisits.slice(0, 35).forEach((v) => {
      const visitDate = v.createdAt ? new Date(v.createdAt) : null;
      if (!visitDate) return;
      rawEvents.push({
        id: `evt_vst_${v.id}`,
        date: visitDate,
        type: "PAGE_VIEW",
        title: `Visit: ${v.path || "/"}`,
        description: `${v.device || "Unknown"} · ${v.browser || "Unknown"} · ${v.os || "Unknown"} · ${v.city ? `${v.city}, ` : ""}${v.country || "Unknown"} · ${formatDuration(v.durationSeconds || 0)}`,
        actor: v.userEmail || (v.sessionId ? `Session ${v.sessionId.slice(0, 8)}` : "Anonymous"),
        badgeColor: "purple",
      });
    });

    rawPasswordResets.slice(0, 10).forEach((p) => {
      const resetDate = p.createdAt ? new Date(p.createdAt) : null;
      if (!resetDate) return;
      rawEvents.push({
        id: `evt_pwd_${p.id}`,
        date: resetDate,
        type: "PASSWORD_RESET",
        title: "Password Reset OTP",
        description: `${p.email} · Attempts: ${p.attempts || 0}/5 · Used: ${p.used ? "Yes" : "No"}`,
        actor: p.email,
        badgeColor: "amber",
      });
    });

    rawEvents.sort((a, b) => b.date.getTime() - a.date.getTime());

    const minuteActivityFeed = rawEvents.slice(0, 100).map((e) => ({
      id: e.id,
      timestamp: e.date.toISOString(),
      timestampFormatted: formatTimestamp(e.date),
      type: e.type,
      title: e.title,
      description: e.description,
      actor: e.actor,
      badgeColor: e.badgeColor,
    }));

    return {
      summary: {
        totalPageViews,
        uniqueSessions,
        visitsLast24h,
        activeUsersNow: activeSessionsNow,
        avgSessionDurationSeconds: engagedAvgSessionDurationSeconds,
        avgSessionDurationFormatted: formatDuration(engagedAvgSessionDurationSeconds),
        rawAvgSessionDurationSeconds,
        rawAvgSessionDurationFormatted: formatDuration(rawAvgSessionDurationSeconds),
        maxVisitDurationFormatted: formatDuration(maxVisitDurationSeconds),
        totalRegisteredUsers: rawUsers.length,
        totalAlertReceivers: activeAlertReceiversCount,
        totalAlertRecords: formattedAlertReceivers.length,
        totalSignalsSent: totalSignalsCount,
        signalsLast24h,
        totalDeliveries: totalDeliveriesCount,
        deliveredCount: successfulDeliveries,
        pendingDeliveries,
        failedDeliveries,
        deliveryStatusCounts,
        deliverySuccessRate,
        databaseStatus: mdb ? "MongoDB Atlas" : "In-Memory Fallback",
        lastHeartbeatTime: now.toISOString(),
        lastHeartbeatTimeFormatted: formatTimestamp(now),
      },
      dailyActivity,
      traffic: {
        topPages,
        devices: devicesBreakdown,
        browsers: browsersBreakdown,
        operatingSystems: osBreakdown,
        locations: locationsBreakdown,
      },
      registeredUsers: formattedUsers,
      alertReceivers: formattedAlertReceivers,
      signalsTelemetry: {
        totalSignals: totalSignalsCount,
        totalDispatches: totalDeliveriesCount,
        byStrategy: strategyTelemetry,
        recentSignals: recentSignals.slice(0, 40).map((s: any) => ({
          id: s.id,
          strategyId: s.strategyId,
          strategyName: strategyNameMap.get(s.strategyId?.toUpperCase()) || s.strategyId,
          instrument: s.instrument,
          timeframe: s.timeframe,
          signalType: s.signalType,
          direction: s.direction,
          entryPrice: s.entryPrice,
          stopLoss: s.stopLoss,
          targetPrice: s.targetPrice,
          timestamp: s.timestamp ? new Date(s.timestamp).toISOString() : "",
          timestampFormatted: formatTimestamp(s.timestamp),
          sourceProvenance: s.signalProvenance || "UNKNOWN",
          dispatchedCount: signalDispatchMap.get(s.strategyId?.toUpperCase()) || 0,
        })),
        recentDeliveries: recentDeliveries.slice(0, 40).map((d: any) => ({
          id: d.id,
          signalId: d.signalId,
          recipientEmail: d.recipientEmail,
          strategyId: d.strategyId,
          strategyName: d.strategyName || strategyNameMap.get(d.strategyId?.toUpperCase()) || d.strategyId,
          instrument: d.instrument || "—",
          direction: d.direction || "—",
          deliveryStatus: d.deliveryStatus || "UNKNOWN",
          sentAt: d.sentAt ? new Date(d.sentAt).toISOString() : "",
          sentAtFormatted: formatTimestamp(d.sentAt),
        })),
      },
      minuteActivityFeed,
    };
  },
};
