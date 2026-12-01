import path from "path";
import { fileURLToPath } from "url";

const backendDirectory = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

export const uploadsDirectory = path.join(backendDirectory, "uploads");
