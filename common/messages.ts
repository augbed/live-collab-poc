import { TextOp } from "./ot";

export type ClientMessage =
  | { type: "join"; documentId: string }
  | { type: "operation"; operation: TextOp; revision: number };

export type ServerMessage =
  | {
      type: "init";
      document: { id: string; name: string; content: string; version: number };
    }
  | { type: "operation"; operation: TextOp; revision: number }
  | { type: "ack"; revision: number }
  | { type: "error"; message: string };
