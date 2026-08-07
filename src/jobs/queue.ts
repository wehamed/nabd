import { Queue } from "bullmq";
import { env } from "../config/env.js";

const redisUrl = new URL(env.REDIS_URL || "redis://localhost:6379");

export const connection = {
  host: redisUrl.hostname,
  port: Number(redisUrl.port),
  maxRetriesPerRequest: null,
};

export const billingQueue = new Queue("billing", { connection });
export const dunningQueue = new Queue("dunning", { connection });
