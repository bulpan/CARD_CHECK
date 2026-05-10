-- CreateTable
CREATE TABLE "CardPerformance" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "matchKeyword" TEXT NOT NULL,
    "resetDay" INTEGER NOT NULL DEFAULT 1,
    "targetAmount" INTEGER NOT NULL DEFAULT 0,
    "note" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CardPerformance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CardPerformanceEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "performanceId" TEXT NOT NULL,
    "transactionId" TEXT,
    "signedAmount" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "memo" TEXT,
    "sourceLabel" TEXT,
    "occurredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "CardPerformanceEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "CardPerformance_userId_matchKeyword_key" ON "CardPerformance"("userId", "matchKeyword");

-- CreateIndex
CREATE INDEX "CardPerformance_userId_isActive_idx" ON "CardPerformance"("userId", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "CardPerformanceEntry_performanceId_transactionId_key" ON "CardPerformanceEntry"("performanceId", "transactionId");

-- CreateIndex
CREATE INDEX "CardPerformanceEntry_userId_occurredAt_idx" ON "CardPerformanceEntry"("userId", "occurredAt");

-- CreateIndex
CREATE INDEX "CardPerformanceEntry_performanceId_occurredAt_idx" ON "CardPerformanceEntry"("performanceId", "occurredAt");

-- CreateIndex
CREATE INDEX "CardPerformanceEntry_transactionId_idx" ON "CardPerformanceEntry"("transactionId");

-- AddForeignKey
ALTER TABLE "CardPerformance" ADD CONSTRAINT "CardPerformance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardPerformanceEntry" ADD CONSTRAINT "CardPerformanceEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardPerformanceEntry" ADD CONSTRAINT "CardPerformanceEntry_performanceId_fkey" FOREIGN KEY ("performanceId") REFERENCES "CardPerformance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CardPerformanceEntry" ADD CONSTRAINT "CardPerformanceEntry_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "Transaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;
