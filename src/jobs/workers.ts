import { Worker } from "bullmq";
import { connection } from "./queue.js";
import { dunningService } from "../modules/dunning/service.js";
import { logger } from "../shared/logger.js";

export function startWorkers() {
  new Worker(
    "dunning",
    async (job) => {
      const { invoiceId } = job.data as { invoiceId: string };
      logger.info({ jobId: job.id, invoiceId }, "Dunning worker started");
      return dunningService.process(invoiceId);
    },
    { connection },
  );

  new Worker(
    "billing",
    async (job) => {
      logger.info({ jobId: job.id, name: job.name, data: job.data }, "Billing worker started");
    },
    { connection },
  );

  logger.info("BullMQ workers started");
}
