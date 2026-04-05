import { execSync } from "child_process";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const tsxBin = join(__dirname, "node_modules", ".bin", "tsx.cmd");
const entry = join(__dirname, "src", "server.ts");

execSync(`"${tsxBin}" watch "${entry}"`, {
  cwd: __dirname,
  stdio: "inherit",
});
