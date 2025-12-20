import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const thisDir = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(thisDir, "..");

dotenv.config({ path: path.join(projectRoot, ".env") });

