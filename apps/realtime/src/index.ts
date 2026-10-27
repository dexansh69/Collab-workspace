import { WebSocketServer } from "ws";

const wss = new WebSocketServer({ port: 4001 });
wss.on("connection", (ws) => {
  ws.on("message", (m) => ws.send(`echo: ${m}`));
});
console.log("realtime on :4001");
