import cors from "cors";
import express from "express";
import helmet from "helmet";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { logger } from "./shared/logger/logger.js";
import { Errors } from "./shared/errors/AppError.js";
import { errorHandler } from "./shared/middleware/errorHandler.js";
import { alertsRouter } from "./services/alerts/alerts.routes.js";
import { analyticsRouter } from "./services/analytics/analytics.routes.js";
import { auditRouter } from "./services/audit/audit.routes.js";
import { authRouter } from "./services/auth/auth.routes.js";
import { batchesRouter } from "./services/batches/batches.routes.js";
import { jobsRouter } from "./services/jobs/jobs.routes.js";
import { logisticsRouter } from "./services/logistics/logistics.routes.js";
import { mediaRouter } from "./services/media/media.routes.js";
import { notificationsRouter } from "./services/notifications/notifications.routes.js";
import { producersRouter } from "./services/producers/producers.routes.js";
import { productsRouter } from "./services/products/products.routes.js";
import { qrRouter } from "./services/qr/qr.routes.js";
import { returnsRouter } from "./services/returns/returns.routes.js";
import { scansRouter } from "./services/scans/scans.routes.js";
import { subscriptionsRouter } from "./services/subscriptions/subscriptions.routes.js";
import { supportRouter } from "./services/support/support.routes.js";

export function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || env.corsOriginList.includes(origin)) {
          return callback(null, true);
        }
        if (
          env.NODE_ENV !== "production" &&
          /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
        ) {
          return callback(null, true);
        }
        return callback(new Error("CORS origin not allowed"));
      },
      credentials: true
    })
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(pinoHttp({ logger }));

  const healthHandler = (_req: express.Request, res: express.Response) => {
    res.json({ ok: true, service: "ecosmart-api", version: "1.0.0" });
  };

  app.get("/health", healthHandler);
  app.get("/api/v1/health", healthHandler);

  const api = express.Router();
  api.use(scansRouter);
  api.use(mediaRouter);
  api.use(authRouter);
  api.use(producersRouter);
  api.use(subscriptionsRouter);
  api.use(productsRouter);
  api.use(batchesRouter);
  api.use(qrRouter);
  api.use(alertsRouter);
  api.use(notificationsRouter);
  api.use(analyticsRouter);
  api.use(logisticsRouter);
  api.use(returnsRouter);
  api.use(supportRouter);
  api.use(auditRouter);
  api.use(jobsRouter);

  app.use("/api/v1", api);

  app.use((_req, _res, next) => next(Errors.notFound()));
  app.use(errorHandler);

  return app;
}
