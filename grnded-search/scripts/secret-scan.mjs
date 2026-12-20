#!/usr/bin/env node
// Minimal tracked-file secret scan. Fails on likely credentials. Not a substitute
// for a dedicated scanner (e.g. gitleaks) in CI, which is on the backlog.
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PATTERNS = [
  ["private key", /-----BEGIN (RSA |EC |OPENSSH |)PRIVATE KEY-----/],
  ["Anthropic key", /sk-ant-[A-Za-z0-9_-]{20,}/],
  ["OpenAI key", /sk-(proj-)?[A-Za-z0-9]{32,}/],
  ["AWS access key", /AKIA[0-9A-Z]{16}/],
  ["GitHub token", /gh[pousr]_[A-Za-z0-9]{36,}/],
  ["Slack token", /xox[baprs]-[A-Za-z0-9-]{10,}/],
  ["Google API key", /AIza[0-9A-Za-z_-]{35}/],
  ["JWT", /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["assigned secret", /(SECRET|PASSWORD|API_KEY|SERVICE_ROLE_KEY|TOKEN)\s*=\s*["']?[A-Za-z0-9/+_-]{16,}/],
];
const files = execSync("git ls-files -co --exclude-standard .", { encoding: "utf8" })
  .split("\n")
  .filter((f) => f && !/\.(png|jpg|jpeg|webp|gif|pdf|ico|lock)$/.test(f) && !f.endsWith("pnpm-lock.yaml"));
let hits = 0;
for (const f of files) {
  let text;
  try {
    text = readFileSync(f, "utf8");
  } catch {
    continue;
  }
  text.split("\n").forEach((line, i) => {
    for (const [name, re] of PATTERNS) {
      if (re.test(line)) {
        hits++;
        console.error(`${f}:${i + 1}: possible ${name}`);
      }
    }
  });
}
if (hits) {
  console.error(`secret scan failed: ${hits} finding(s)`);
  process.exit(1);
}
console.log(`secret scan clean (${files.length} files)`);
