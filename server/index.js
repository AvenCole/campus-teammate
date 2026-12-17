import { openDatabase } from "./db.js";
import { createApp } from "./app.js";

const port = Number(process.env.PORT || 3001);
const host = process.env.HOST || "127.0.0.1";
const db = openDatabase();
const app = createApp(db);
app.listen(port, host, () => {
  console.log(`队友 API 已启动：http://${host}:${port}`);
});
