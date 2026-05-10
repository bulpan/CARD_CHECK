ALTER TABLE "Transaction" ADD COLUMN "rawHash" TEXT;

UPDATE "Transaction"
SET
  "rawHash" = md5("rawText"),
  "rawText" = CONCAT(
    '기존 반영 내역 · ',
    CASE WHEN "isCancel" THEN '취소 ' ELSE '승인 ' END,
    to_char("amount", 'FM999,999,999,999,990'),
    '원',
    CASE WHEN "sourceCardLabel" IS NOT NULL AND btrim("sourceCardLabel") <> ''
      THEN CONCAT(' · 카드 ', "sourceCardLabel")
      ELSE ''
    END,
    CASE WHEN "approvedAt" IS NOT NULL
      THEN CONCAT(' · ', to_char("approvedAt" AT TIME ZONE 'Asia/Seoul', 'MM/DD HH24:MI'))
      ELSE ''
    END
  )
WHERE "rawText" IS NOT NULL;

CREATE INDEX "Transaction_userId_rawHash_approvedAt_idx"
ON "Transaction"("userId", "rawHash", "approvedAt");
