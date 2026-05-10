ALTER TABLE "Card"
ADD COLUMN "additionalLimit" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "additionalLimitCycleStart" TIMESTAMP(3);

CREATE TABLE "CardPeriodSnapshot" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cardId" TEXT,
    "cardName" TEXT NOT NULL,
    "cycleStart" TIMESTAMP(3) NOT NULL,
    "cycleEnd" TIMESTAMP(3) NOT NULL,
    "baseLimit" INTEGER NOT NULL,
    "additionalLimit" INTEGER NOT NULL DEFAULT 0,
    "totalLimit" INTEGER NOT NULL,
    "usedAmount" INTEGER NOT NULL,
    "transactionCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardPeriodSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CardPeriodSnapshot_userId_cardId_cycleStart_key" ON "CardPeriodSnapshot"("userId", "cardId", "cycleStart");
CREATE INDEX "CardPeriodSnapshot_userId_cycleStart_idx" ON "CardPeriodSnapshot"("userId", "cycleStart");
CREATE INDEX "CardPeriodSnapshot_cardId_cycleStart_idx" ON "CardPeriodSnapshot"("cardId", "cycleStart");

ALTER TABLE "CardPeriodSnapshot" ADD CONSTRAINT "CardPeriodSnapshot_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CardPeriodSnapshot" ADD CONSTRAINT "CardPeriodSnapshot_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card"("id") ON DELETE SET NULL ON UPDATE CASCADE;
