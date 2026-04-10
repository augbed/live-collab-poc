import express from "express";
import documentsRouter from "./documents/routes";

const app = express();

app.use(express.json());
app.use("/documents", documentsRouter);

export default app;
