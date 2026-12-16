import express from "express";
import { errorHandler } from "./middleware/error-handler.js";
import { authRouter } from "./routes/auth.routes.js";
import { healthRouter } from "./routes/health.routes.js";
import { monitorRouter } from "./routes/monitor.route.js";

const app = express();

app.use(express.json({ limit: "100kb" }));
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/health", healthRouter);
app.use("/api/v1/monitors", monitorRouter);
app.use(errorHandler);

app.listen(4000, () => {
  console.log("Server is running on port 4000");
});
