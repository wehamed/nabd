import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("stripe", () => {
  const mockPay = vi.fn().mockResolvedValue({});
  class MockStripe {
    invoices = { pay: mockPay };
  }
  return { default: MockStripe };
});

vi.mock("../shared/prisma.js", () => ({
  prisma: {
    invoice: { findUnique: vi.fn(), update: vi.fn() },
    subscription: { update: vi.fn() },
    paymentAttempt: { create: vi.fn() },
  },
}));

vi.mock("../config/env.js", () => ({
  env: { STRIPE_SECRET_KEY: "sk_test_mock", NODE_ENV: "test" },
}));

import { dunningService } from "../modules/dunning/service.js";

describe("dunningService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns paid if invoice already PAID", async () => {
    const { prisma } = await import("../shared/prisma.js");
    vi.mocked(prisma.invoice.findUnique).mockResolvedValue({
      id: "inv_1",
      status: "PAID",
      subscriptionId: "sub_1",
      stripeInvoiceId: null,
      paymentAttempts: [],
      subscription: { status: "ACTIVE" },
    } as any);

    expect(await dunningService.process("inv_1")).toBe("paid");
  });

  it("returns failed if invoice not found", async () => {
    const { prisma } = await import("../shared/prisma.js");
    vi.mocked(prisma.invoice.findUnique).mockResolvedValue(null);

    expect(await dunningService.process("inv_nonexistent")).toBe("failed");
  });

  it("suspends subscription after max attempts", async () => {
    const { prisma } = await import("../shared/prisma.js");
    vi.mocked(prisma.invoice.findUnique).mockResolvedValue({
      id: "inv_1",
      status: "DUE",
      subscriptionId: "sub_1",
      stripeInvoiceId: "in_1",
      subscription: { status: "PAST_DUE" },
      paymentAttempts: [
        { attemptNumber: 1, status: "FAILED" },
        { attemptNumber: 2, status: "FAILED" },
        { attemptNumber: 3, status: "FAILED" },
      ],
    } as any);

    const result = await dunningService.process("inv_1");
    expect(result).toBe("suspended");
    expect(prisma.subscription.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: "sub_1" },
        data: { status: "SUSPENDED" },
      })
    );
  });
});
