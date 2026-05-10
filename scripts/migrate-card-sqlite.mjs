import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { PrismaClient } from "@prisma/client";

const DEFAULT_SOURCE_SQLITE_PATH = "/Users/user/Desktop/github/CARD/data/card_alert.db";
const DEFAULT_TARGET_EMAIL = "bulpan@gmail.com";

function readJsonFromSqlite(sqlitePath) {
  const python = String.raw`
import json
import sqlite3
import sys

db_path = sys.argv[1]
conn = sqlite3.connect(db_path)
conn.row_factory = sqlite3.Row

def rows(sql):
    return [dict(row) for row in conn.execute(sql).fetchall()]

payload = {
    "users": rows("""
        SELECT id, user_id, display_name, telegram_chat_id, created_at
        FROM users
        ORDER BY id
    """),
    "cards": rows("""
        SELECT id, user_id, card_name, monthly_limit, is_active, limit_reset_day,
               reset_cycle, reset_month, match_keywords, shared_chat_ids,
               benefit_threshold, created_at, updated_at
        FROM cards
        ORDER BY id
    """),
    "transactions": rows("""
        SELECT id, user_id, card_id, amount, raw_text, approved_at, created_at,
               COALESCE(is_excluded, 0) AS is_excluded,
               COALESCE(is_cancel, 0) AS is_cancel
        FROM transactions
        ORDER BY id
    """)
}
print(json.dumps(payload, ensure_ascii=False))
conn.close()
`;

  const output = execFileSync("python3", ["-c", python, sqlitePath], {
    encoding: "utf8",
    maxBuffer: 1024 * 1024 * 64
  });
  return JSON.parse(output);
}

function parseUserMap() {
  if (process.env.USER_MAP_JSON) return JSON.parse(process.env.USER_MAP_JSON);

  return {
    yosep: process.env.TARGET_EMAIL || DEFAULT_TARGET_EMAIL
  };
}

function toDate(value) {
  if (!value) return undefined;
  const normalized = String(value).replace(" ", "T");
  const parsed = new Date(normalized);
  return Number.isNaN(parsed.getTime()) ? undefined : parsed;
}

function cleanNullableText(value) {
  const text = typeof value === "string" ? value.trim() : "";
  return text || null;
}

function normalizeCycle(value) {
  return value === "yearly" ? "yearly" : "monthly";
}

function normalizeInt(value, fallback, min, max) {
  const parsed = Number.parseInt(String(value ?? ""), 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

async function main() {
  const sqlitePath = process.env.SOURCE_SQLITE_PATH || DEFAULT_SOURCE_SQLITE_PATH;
  const dryRun = process.env.RUN_MIGRATION !== "true";
  const userMap = parseUserMap();

  if (!existsSync(sqlitePath)) {
    throw new Error(`SQLite DB not found: ${sqlitePath}`);
  }

  const source = readJsonFromSqlite(sqlitePath);
  const oldUsersByPk = new Map(source.users.map((user) => [Number(user.id), user]));
  const mappedSourceUserIds = new Set(source.users.filter((user) => userMap[user.user_id]).map((user) => Number(user.id)));
  const cardsToMigrate = source.cards.filter((card) => mappedSourceUserIds.has(Number(card.user_id)));
  const transactionsToMigrate = source.transactions.filter((tx) => mappedSourceUserIds.has(Number(tx.user_id)));
  const skippedUsers = [...new Set(source.users.filter((user) => !userMap[user.user_id]).map((user) => user.user_id))];

  if (dryRun) {
    console.log(
      JSON.stringify(
        {
          mode: "dry-run",
          source_sqlite: sqlitePath,
          user_map: userMap,
          skipped_users: skippedUsers,
          users: mappedSourceUserIds.size,
          cards: cardsToMigrate.length,
          transactions: transactionsToMigrate.length,
          note: "Dry-run reads SQLite only. Actual migration requires the mapped target account to exist in CARD_SERVICE."
        },
        null,
        2
      )
    );
    return;
  }

  const prisma = new PrismaClient();
  const mappedUsers = new Map();

  for (const oldUser of source.users) {
    const targetEmail = userMap[oldUser.user_id];
    if (!targetEmail) {
      continue;
    }

    const targetUser = await prisma.user.findUnique({ where: { email: targetEmail } });
    if (!targetUser) {
      throw new Error(
        `Target user not found for ${oldUser.user_id}: ${targetEmail}. Sign up first, then rerun this script.`
      );
    }
    mappedUsers.set(Number(oldUser.id), targetUser);
  }

  console.log(
    JSON.stringify(
      {
        mode: dryRun ? "dry-run" : "write",
        source_sqlite: sqlitePath,
        user_map: userMap,
        skipped_users: skippedUsers,
        users: mappedUsers.size,
        cards: cardsToMigrate.length,
        transactions: transactionsToMigrate.length
      },
      null,
      2
    )
  );

  const cardMap = new Map();

  for (const oldCard of cardsToMigrate) {
    const targetUser = mappedUsers.get(Number(oldCard.user_id));
    const oldOwner = oldUsersByPk.get(Number(oldCard.user_id));
    const baseName = String(oldCard.card_name || "").trim();
    const cardName =
      Object.values(userMap).filter((email) => email === targetUser.email).length > 1 && oldOwner?.user_id
        ? `${baseName} (${oldOwner.user_id})`
        : baseName;

    const card = await prisma.card.upsert({
      where: {
        userId_name: {
          userId: targetUser.id,
          name: cardName
        }
      },
      create: {
        userId: targetUser.id,
        name: cardName,
        monthlyLimit: Number(oldCard.monthly_limit) || 0,
        limitResetDay: normalizeInt(oldCard.limit_reset_day, 1, 1, 31),
        resetCycle: normalizeCycle(oldCard.reset_cycle),
        resetMonth: normalizeInt(oldCard.reset_month, 1, 1, 12),
        matchKeywords: cleanNullableText(oldCard.match_keywords),
        sharedChatIds: cleanNullableText(oldCard.shared_chat_ids),
        benefitThreshold: Number(oldCard.benefit_threshold) || 0,
        isActive: Number(oldCard.is_active) === 1,
        createdAt: toDate(oldCard.created_at)
      },
      update: {
        monthlyLimit: Number(oldCard.monthly_limit) || 0,
        limitResetDay: normalizeInt(oldCard.limit_reset_day, 1, 1, 31),
        resetCycle: normalizeCycle(oldCard.reset_cycle),
        resetMonth: normalizeInt(oldCard.reset_month, 1, 1, 12),
        matchKeywords: cleanNullableText(oldCard.match_keywords),
        sharedChatIds: cleanNullableText(oldCard.shared_chat_ids),
        benefitThreshold: Number(oldCard.benefit_threshold) || 0,
        isActive: Number(oldCard.is_active) === 1
      }
    });
    cardMap.set(Number(oldCard.id), card);
  }

  let createdTransactions = 0;
  let updatedTransactions = 0;
  let skippedTransactions = 0;

  for (const oldTx of transactionsToMigrate) {
    const targetUser = mappedUsers.get(Number(oldTx.user_id));
    const targetCard = cardMap.get(Number(oldTx.card_id));
    if (!targetUser || !targetCard) {
      skippedTransactions += 1;
      continue;
    }

    const approvedAt = toDate(oldTx.approved_at) ?? new Date();
    const amount = Number(oldTx.amount) || 0;
    const rawText = oldTx.raw_text || "마이그레이션 내역";
    const isCancel = Number(oldTx.is_cancel) === 1;
    const isExcluded = Number(oldTx.is_excluded) === 1;
    const createdAt = toDate(oldTx.created_at);

    const existing = await prisma.transaction.findFirst({
      where: {
        userId: targetUser.id,
        cardId: targetCard.id,
        amount,
        rawText,
        approvedAt,
        isCancel,
        ...(createdAt ? { createdAt } : {})
      },
      select: { id: true, isExcluded: true }
    });
    if (existing) {
      if (existing.isExcluded !== isExcluded) {
        await prisma.transaction.update({
          where: { id: existing.id },
          data: { isExcluded }
        });
        updatedTransactions += 1;
      }
      skippedTransactions += 1;
      continue;
    }

    await prisma.transaction.create({
      data: {
        userId: targetUser.id,
        cardId: targetCard.id,
        amount,
        rawText,
        sourceCardLabel: targetCard.name,
        approvedAt,
        isCancel,
        isExcluded,
        createdAt
      }
    });
    createdTransactions += 1;
  }

  console.log(
    JSON.stringify(
      {
        migrated_cards: cardMap.size,
        created_transactions: createdTransactions,
        updated_transactions: updatedTransactions,
        skipped_transactions: skippedTransactions
      },
      null,
      2
    )
  );

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
