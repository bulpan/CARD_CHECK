import type { Prisma } from "@prisma/client";

import { getAdminEmailList } from "@/server/admin-auth";

export function getDormantSignupUserWhere(): Prisma.UserWhereInput {
  const adminEmails = getAdminEmailList();

  return {
    deletedAt: null,
    NOT: [
      ...(adminEmails.length > 0 ? [{ email: { in: adminEmails } }] : []),
      { email: { contains: "tester", mode: "insensitive" } }
    ],
    cards: { none: {} },
    transactions: { none: {} },
    cardPerformances: { none: {} },
    cardPerformanceEntries: { none: {} },
    supportInquiries: { none: {} }
  };
}
