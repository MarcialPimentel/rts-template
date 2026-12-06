// Theme gate: a game copied from this template must have its own look before client work ships.
//
// - In the template itself (package name "rts-template"): checks that every colour lives in
//   client/src/theme.css, so a copy only has one file to restyle.
// - In a game: fails when client/src/theme.css still holds the template's placeholder, or when
//   the client still uses the old template palette, but only if the pull request changes
//   client code (docs-only and server-only pull requests pass). Outside CI it only warns.
//
// Fix it by running /game-art-direction (writes docs/art-direction.md) and putting the chosen
// palette and fonts into client/src/theme.css.
import { execSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1");
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const isTemplate = pkg.name === "rts-template";
const themePath = join(root, "client/src/theme.css");

// The palette the template used before theme.css existed. Copies made back then carry it.
const OLD_TEMPLATE_PALETTE = ["#0b0f0a", "#1e293b", "#273449", "#0f172a", "#111827", "#24301f"];

function clientFiles(dir = join(root, "client/src")) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return clientFiles(path);
    return /\.(css|ts|tsx|html)$/.test(name) ? [path] : [];
  });
}

const problems = [];

if (!existsSync(themePath)) {
  problems.push("client/src/theme.css is missing: every colour and font belongs there.");
} else if (isTemplate) {
  const style = readFileSync(join(root, "client/src/style.css"), "utf8");
  if (/#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(style)) {
    problems.push("client/src/style.css has a colour in it. Put it in theme.css as a token.");
  }
} else {
  if (readFileSync(themePath, "utf8").includes("PLACEHOLDER-THEME")) {
    problems.push("client/src/theme.css is still the template's placeholder look.");
  }
  for (const file of clientFiles()) {
    const text = readFileSync(file, "utf8").toLowerCase();
    const hits = OLD_TEMPLATE_PALETTE.filter((hex) => text.includes(hex));
    if (hits.length) problems.push(`${file.slice(root.length)} uses the old template palette (${hits.join(", ")}).`);
  }
}

if (!problems.length) {
  console.log(isTemplate ? "Theme check: template colours all live in theme.css." : "Theme check: this game has its own look.");
  process.exit(0);
}

// In a game's pull request, only block when it touches the client.
let blocking = isTemplate;
const base = process.env.GITHUB_BASE_REF;
if (!isTemplate && base) {
  try {
    const changed = execSync(`git diff --name-only origin/${base}...HEAD`, { cwd: root, encoding: "utf8" });
    blocking = changed.split("\n").some((f) => f.startsWith("client/"));
  } catch {
    blocking = true; // can't tell what changed: be strict
  }
}

const header = isTemplate
  ? "Theme check failed:"
  : "This game still looks like the template. Run /game-art-direction, then put the chosen look in client/src/theme.css.";
console[blocking ? "error" : "warn"](`${header}\n- ${problems.join("\n- ")}`);
process.exit(blocking ? 1 : 0);
