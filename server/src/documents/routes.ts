import { Router } from "express";
import {
  createDocument,
  deleteDocumentByID,
  getAllDocuments,
  getDocumentByID,
} from "./repository";
import { randomUUID } from "crypto";

const router = Router();

router.get("/", async (_req, res) => {
  try {
    const documents = await getAllDocuments();
    res.json(documents);
  } catch (err) {
    res.status(500).json({ error: "unknown error while fetching documents" });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const document = await getDocumentByID(req.params.id);
    if (!document) {
      res.status(404).json({ error: "Document not found" });
      return;
    }

    res.json(document);
  } catch (err) {
    res.status(500).json({ error: "unknown error while fetching a document" });
  }
});

router.post("/", async (req, res) => {
  const { name } = req.body as { name?: string };
  if (!name?.trim()) {
    return res.status(400).json({ error: "name is required" });
  }

  const now = new Date();
  const document = {
    id: randomUUID(),
    name: name,
    content: "",
    version: 0,
    createdAt: now,
    updatedAt: now,
  };

  await createDocument(document);

  res.json(document);
});

router.delete("/:id", async (req, res) => {
  try {
    await deleteDocumentByID(req.params.id);
    res.status(200).send();
  } catch (err) {
    res.status(500).json({ error: "unknown error while deleting document" });
  }
});

export default router;
