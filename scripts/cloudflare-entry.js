import { createServer } from "node:http";
import { httpServerHandler } from "cloudflare:node";
import { openEdgeOneDatabase } from "../server/edgeone-db.js";
import { createApp } from "../server/app.js";

globalThis.__TEAMMATE_FAST_HASH__ = true;
globalThis.__TEAMMATE_SEEDING__ = true;

const db = openEdgeOneDatabase();
globalThis.__TEAMMATE_SEEDING__ = false;
const app = createApp(db, { seed: false, secureCookie: true, serveStatic: false });
const server = createServer(app);

export default httpServerHandler(server);
