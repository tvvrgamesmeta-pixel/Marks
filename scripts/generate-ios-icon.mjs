import sharp from "sharp";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
await sharp(path.join(root,"assets/marks-icon.svg")).resize(1024,1024).png().toFile(path.join(root,"assets/icon.png"));
console.log("Generated 1024x1024 iOS app icon.");
