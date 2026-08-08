import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const connectionString = process.env.DATABASE_URL || "postgresql://postgres:postgres@localhost:5432/fitness_platform";
const adapter = new PrismaPg(connectionString);
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.plan.findFirst();
  if (!existing) {
    await prisma.plan.create({
      data: {
        name: "Monthly subscription",
        amount: 2999,
        currency: "usd",
        interval: "MONTH",
        trialDays: 7,
      },
    });
    console.log("Seed: Plan created");
  } else {
    console.log("Plans already exist, skipping seed");
  }
  await prisma.$disconnect();
}

main();
