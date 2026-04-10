import { Document } from "../../../common/document";
import pool from "../db";

function rowToDocument(row: Record<string, unknown>): Document {
  return {
    id: row.id as string,
    name: row.name as string,
    content: row.content as string,
    version: row.version as number,
    createdAt: row.created_at as Date,
    updatedAt: row.updated_at as Date,
  };
}

export async function getAllDocuments(): Promise<Document[]> {
  const result = await pool.query(
    "SELECT * FROM documents ORDER BY created_at DESC",
  );
  return result.rows.map(rowToDocument);
}

export async function getDocumentByID(
  id: string,
): Promise<Document | undefined> {
  const result = await pool.query("SELECT * FROM documents WHERE id = $1", [
    id,
  ]);
  return result.rows[0] ? rowToDocument(result.rows[0]) : undefined;
}

export async function createDocument(document: Document): Promise<void> {
  await pool.query(
    `INSERT INTO documents (id, name, content, version, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      document.id,
      document.name,
      document.content,
      document.version,
      document.createdAt,
      document.updatedAt,
    ],
  );
}

export async function updateDocument(document: Omit<Document, "createdAt">): Promise<void> {
  await pool.query(
    `UPDATE documents
     SET name = $2, content = $3, version = $4, updated_at = $5
     WHERE id = $1`,
    [
      document.id,
      document.name,
      document.content,
      document.version,
      document.updatedAt,
    ],
  );
}

export async function deleteDocumentByID(id: string): Promise<void> {
  await pool.query("DELETE FROM documents WHERE id = $1", [id]);
}
