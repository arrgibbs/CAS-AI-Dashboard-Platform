import { execSync } from "child_process";
import { fileURLToPath } from "url";
import { dirname, join } from "path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const nextBin = join(__dirname, "node_modules", ".bin", "next.cmd");

execSync(`"${nextBin}" dev --port 3000`, {
  cwd: __dirname,
  stdio: "inherit",
});
