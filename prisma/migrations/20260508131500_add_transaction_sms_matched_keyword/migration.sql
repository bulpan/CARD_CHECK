ALTER TABLE "Transaction" ADD COLUMN "smsMatchedKeyword" TEXT;

CREATE INDEX "Transaction_userId_smsMatchedKeyword_approvedAt_idx"
ON "Transaction"("userId", "smsMatchedKeyword", "approvedAt");
