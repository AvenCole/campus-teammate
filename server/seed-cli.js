import { openDatabase } from "./db.js";
import { seedDatabase } from "./seed.js";

const reset = process.argv.includes("--reset");
const db = openDatabase();
const result = seedDatabase(db, { reset });
console.log(JSON.stringify(result));
db.close();
