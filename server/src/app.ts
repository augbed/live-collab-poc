import express from "express";
import documentsRouter from "./documents/routes";

const app = express();

app.use(express.json());

const apiRouter = express.Router();
apiRouter.use("/documents", documentsRouter);

app.use("/api", apiRouter);

export default app;
