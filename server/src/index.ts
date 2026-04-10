import http from "http";
import { WebSocketServer } from "ws";
import app from "./app";
import { handleConnection } from "./collaboration/handler";

const port = 3000;

const server = http.createServer(app);
const wss = new WebSocketServer({ server, path: "/ws" });

wss.on("connection", handleConnection);

server.listen(port, () => {
  console.log(`Server listening on port ${port}`);
});
