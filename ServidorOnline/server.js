const http = require("http");
const fs = require("fs");
const path = require("path");
const WebSocket = require("ws");

const PORT = process.env.PORT || 8080;

// Sirve automaticamente la build WebGL (si existe en ../WebBuild o ./public) + WebSocket Online en el mismo puerto
const WEB_DIR = fs.existsSync(path.join(__dirname, "public", "index.html"))
  ? path.join(__dirname, "public")
  : path.join(__dirname, "..", "WebBuild");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".wasm": "application/wasm",
  ".data": "application/octet-stream",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".json": "application/json; charset=utf-8"
};

const salas = new Map();
let esperandoQuick = null;

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];

  if (urlPath === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, salas: salas.size, clientes: wss.clients.size }));
    return;
  }

  if (urlPath === "/config.js") {
    const cfg = {
      supabaseUrl: process.env.SUPABASE_URL || "",
      supabaseKey: process.env.SUPABASE_PUBLISHABLE_KEY || ""
    };
    res.writeHead(200, { "Content-Type": "application/javascript; charset=utf-8", "Cache-Control": "no-store" });
    res.end("window.TAZOS_CONFIG = " + JSON.stringify(cfg) + ";");
    return;
  }

  if (fs.existsSync(WEB_DIR)) {
    let rel = urlPath === "/" ? "/index.html" : urlPath;
    const safePath = path.normalize(rel).replace(/^(\.\.[/\\])+/, "");
    const fullPath = path.join(WEB_DIR, safePath);

    if (fullPath.startsWith(WEB_DIR) && fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
      const isGz = fullPath.endsWith(".gz");
      const baseExt = path.extname(isGz ? fullPath.slice(0, -3) : fullPath).toLowerCase();
      const headers = {
        "Content-Type": MIME[baseExt] || "application/octet-stream",
        "Cache-Control": baseExt === ".html" ? "no-cache" : "public, max-age=86400"
      };
      if (isGz) headers["Content-Encoding"] = "gzip";
      res.writeHead(200, headers);
      fs.createReadStream(fullPath).pipe(res);
      return;
    }
  }

  res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(`Servidor Tazos Pokemon 386 Online OK | Salas activas: ${salas.size} | Conectados: ${wss.clients.size}`);
});

const wss = new WebSocket.Server({ server });

function enviar(ws, obj) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    try { ws.send(JSON.stringify(obj)); } catch {}
  }
}

function salirSala(ws) {
  if (esperandoQuick === ws) esperandoQuick = null;
  if (!ws._sala) return;
  const sala = salas.get(ws._sala);
  if (sala) {
    const otro = sala.p0 === ws ? sala.p1 : sala.p0;
    if (otro) { enviar(otro, { tipo: "RIVAL_SALIO" }); otro._sala = null; }
    salas.delete(ws._sala);
  }
  ws._sala = null;
}

wss.on("connection", (ws) => {
  ws.isAlive = true;
  ws.on("pong", () => { ws.isAlive = true; });

  ws.on("message", (raw) => {
    let msg; try { msg = JSON.parse(raw.toString()); } catch { return; }

    if (msg.tipo === "QUICK") {
      salirSala(ws);
      if (esperandoQuick && esperandoQuick !== ws && esperandoQuick.readyState === WebSocket.OPEN) {
        const host = esperandoQuick; esperandoQuick = null;
        let cod = String(Math.floor(1000 + Math.random() * 9000));
        while (salas.has(cod)) cod = String(Math.floor(1000 + Math.random() * 9000));
        salas.set(cod, { p0: host, p1: ws });
        host._sala = cod; ws._sala = cod;
        enviar(host, { tipo: "SALA_LISTA", codigo: cod, rol: 0 });
        enviar(ws,   { tipo: "SALA_LISTA", codigo: cod, rol: 1 });
      } else {
        esperandoQuick = ws;
        enviar(ws, { tipo: "ESPERANDO_QUICK" });
      }
    } else if (msg.tipo === "CREAR") {
      salirSala(ws);
      let cod = String(Math.floor(1000 + Math.random() * 9000));
      while (salas.has(cod)) cod = String(Math.floor(1000 + Math.random() * 9000));
      salas.set(cod, { p0: ws, p1: null });
      ws._sala = cod;
      enviar(ws, { tipo: "SALA_CREADA", codigo: cod, rol: 0 });
    } else if (msg.tipo === "UNIRSE") {
      salirSala(ws);
      const cod = String(msg.codigo || "").trim();
      const sala = salas.get(cod);
      if (!sala || sala.p1) { enviar(ws, { tipo: "ERROR_SALA" }); return; }
      sala.p1 = ws; ws._sala = cod;
      enviar(sala.p0, { tipo: "SALA_LISTA", codigo: cod, rol: 0 });
      enviar(sala.p1, { tipo: "SALA_LISTA", codigo: cod, rol: 1 });
    } else if (ws._sala) {
      const sala = salas.get(ws._sala);
      if (sala) {
        const otro = sala.p0 === ws ? sala.p1 : sala.p0;
        enviar(otro, msg);
      }
    }
  });

  ws.on("close", () => salirSala(ws));
  ws.on("error", () => salirSala(ws));
});

// Keep-alive cada 25s para evitar cortes en servidores gratuitos (Render/Railway/Fly)
const interval = setInterval(() => {
  wss.clients.forEach((ws) => {
    if (ws.isAlive === false) { salirSala(ws); return ws.terminate(); }
    ws.isAlive = false;
    try { ws.ping(); } catch {}
  });
}, 25000);

wss.on("close", () => clearInterval(interval));

server.listen(PORT, () => console.log("Tazos Pokemon 386 (Web + WebSocket Online) escuchando en puerto " + PORT));
