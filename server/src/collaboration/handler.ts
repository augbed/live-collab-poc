import { WebSocket } from "ws";
import { applyOp, transformOp, TextOp } from "../../../common/ot";
import { ClientMessage, ServerMessage } from "../../../common/messages";
import { getDocumentByID, updateDocument } from "../documents/repository";

interface DocumentSession {
  clients: Set<WebSocket>;
  history: TextOp[];
  content: string;
  version: number;
  name: string;
  createdAt: Date;
}

const sessions = new Map<string, DocumentSession>();

function send(ws: WebSocket, msg: ServerMessage) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

async function getOrCreateSession(
  documentId: string,
): Promise<DocumentSession | null> {
  if (sessions.has(documentId)) return sessions.get(documentId)!;

  const doc = await getDocumentByID(documentId);
  if (!doc) return null;

  const session: DocumentSession = {
    clients: new Set(),
    history: [],
    content: doc.content,
    version: doc.version,
    name: doc.name,
    createdAt: doc.createdAt,
  };
  sessions.set(documentId, session);
  return session;
}

export function handleConnection(ws: WebSocket) {
  let joinedDocId: string | null = null;

  ws.on("message", async (raw) => {
    let msg: ClientMessage;
    try {
      msg = JSON.parse(raw.toString()) as ClientMessage;
    } catch {
      return;
    }

    if (msg.type === "join") {
      const session = await getOrCreateSession(msg.documentId);
      if (!session) {
        send(ws, { type: "error", message: "Document not found" });
        return;
      }

      joinedDocId = msg.documentId;
      session.clients.add(ws);

      send(ws, {
        type: "init",
        document: {
          id: msg.documentId,
          name: session.name,
          content: session.content,
          version: session.version,
        },
      });
      return;
    }

    if (msg.type === "operation") {
      if (!joinedDocId) return;
      const session = sessions.get(joinedDocId);
      if (!session) return;

      const { operation, revision } = msg;

      let transformedOp = operation;
      for (const serverOp of session.history.slice(revision)) {
        transformedOp = transformOp(transformedOp, serverOp, false);
      }

      session.content = applyOp(session.content, transformedOp);
      session.history.push(transformedOp);
      session.version++;

      await updateDocument({
        id: joinedDocId,
        name: session.name,
        content: session.content,
        version: session.version,
        createdAt: session.createdAt,
        updatedAt: new Date(),
      });

      send(ws, { type: "ack", revision: session.version });

      const broadcastMsg: ServerMessage = {
        type: "operation",
        operation: transformedOp,
        revision: session.version,
      };
      for (const client of session.clients) {
        if (client !== ws) send(client, broadcastMsg);
      }
    }
  });

  ws.on("close", () => {
    if (!joinedDocId) return;
    const session = sessions.get(joinedDocId);
    if (!session) return;
    session.clients.delete(ws);
    if (session.clients.size === 0) {
      sessions.delete(joinedDocId);
    }
  });
}
