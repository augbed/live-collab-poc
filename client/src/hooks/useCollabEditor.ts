import { useEffect, useRef, useState, useCallback } from "react";
import { applyOp, transformOp, makeOps, TextOp } from "../../../common/ot";
import { ClientMessage, ServerMessage } from "../../../common/messages";

export type ConnectionStatus = "connecting" | "connected" | "disconnected";

export interface CollabEditor {
  content: string;
  status: ConnectionStatus;
  onChange: (newContent: string) => void;
}

export function useCollabEditor(docId: string): CollabEditor {
  const [content, setContent] = useState("");
  const [status, setStatus] = useState<ConnectionStatus>("connecting");

  const revisionRef = useRef(0);
  const inFlightRef = useRef<TextOp | null>(null);
  const bufferRef = useRef<TextOp[]>([]);
  const contentRef = useRef("");
  const wsRef = useRef<WebSocket | null>(null);

  function sendOp(op: TextOp, revision: number) {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    const msg: ClientMessage = { type: "operation", operation: op, revision };
    ws.send(JSON.stringify(msg));
  }

  useEffect(() => {
    const ws = new WebSocket(`/ws?docId=${docId}`);
    wsRef.current = ws;

    ws.onopen = () => {
      const msg: ClientMessage = { type: "join", documentId: docId };
      ws.send(JSON.stringify(msg));
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data as string) as ServerMessage;

      if (msg.type === "init") {
        contentRef.current = msg.document.content;
        revisionRef.current = msg.document.version;
        inFlightRef.current = null;
        bufferRef.current = [];
        setContent(msg.document.content);
        setStatus("connected");
        return;
      }

      if (msg.type === "ack") {
        revisionRef.current = msg.revision;
        if (bufferRef.current.length > 0) {
          inFlightRef.current = bufferRef.current[0];
          bufferRef.current = bufferRef.current.slice(1);
          sendOp(inFlightRef.current, revisionRef.current);
        } else {
          inFlightRef.current = null;
        }
        return;
      }

      if (msg.type === "operation") {
        revisionRef.current = msg.revision;
        let serverOp = msg.operation;

        if (inFlightRef.current) {
          const ifPrime = transformOp(inFlightRef.current, serverOp, true);
          serverOp = transformOp(serverOp, inFlightRef.current, false);
          inFlightRef.current = ifPrime;
        }

        bufferRef.current = bufferRef.current.map((bufOp) => {
          const bufPrime = transformOp(bufOp, serverOp, true);
          serverOp = transformOp(serverOp, bufOp, false);
          return bufPrime;
        });

        contentRef.current = applyOp(contentRef.current, serverOp);
        setContent(contentRef.current);
        return;
      }
    };

    ws.onclose = () => setStatus("disconnected");
    ws.onerror = () => setStatus("disconnected");

    return () => {
      ws.close();
      wsRef.current = null;
    };
  }, [docId]);

  const onChange = useCallback((newContent: string) => {
    const ops = makeOps(contentRef.current, newContent);
    if (ops.length === 0) return;

    contentRef.current = newContent;
    setContent(newContent);

    if (!inFlightRef.current) {
      inFlightRef.current = ops[0];
      sendOp(ops[0], revisionRef.current);
      bufferRef.current = [...bufferRef.current, ...ops.slice(1)];
    } else {
      bufferRef.current = [...bufferRef.current, ...ops];
    }
  }, []);

  return { content, status, onChange };
}
