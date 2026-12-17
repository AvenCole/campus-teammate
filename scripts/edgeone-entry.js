import express from "express";
import { openEdgeOneDatabase } from "../server/edgeone-db.js";
import { createApp } from "../server/app.js";

const outer = express();
const ready = (async () => createApp(await openEdgeOneDatabase()))();
ready.catch((error) => console.error("EdgeOne function init failed:", error));

outer.use((req, res, next) => {
  ready.then((app) => app(req, res, next)).catch(next);
});

export default outer;
