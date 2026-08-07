import { describe, it, expect, vi } from "vitest";
import { planService, createPlanSchema } from "../modules/plans/service.js";

vi.mock("../shared/prisma.js", () => ({
  prisma: {
    plan: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
  },
}));

describe("planService", () => {
  it("createPlanSchema validates correct data", () => {
    const data = createPlanSchema.parse({
      name: "Pro",
      amount: 1999,
      currency: "usd",
      interval: "MONTH",
    });
    expect(data.name).toBe("Pro");
    expect(data.amount).toBe(1999);
  });

  it("createPlanSchema rejects missing name", () => {
    expect(() =>
      createPlanSchema.parse({ amount: 1999, interval: "MONTH" })
    ).toThrow();
  });

  it("createPlanSchema rejects negative amount", () => {
    expect(() =>
      createPlanSchema.parse({
        name: "Pro",
        amount: -1,
        interval: "MONTH",
      })
    ).toThrow();
  });
});
