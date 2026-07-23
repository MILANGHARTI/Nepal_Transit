import { spawn } from "node:child_process";

const port = Number(process.env.MGM_E2E_PORT || 43_117);
const origin = `http://127.0.0.1:${port}`;
const output = [];

const server = spawn(
  process.execPath,
  ["node_modules/next/dist/bin/next", "start", "-p", String(port)],
  {
    env: { ...process.env, NODE_ENV: "production" },
    stdio: ["ignore", "pipe", "pipe"],
  },
);
server.stdout.on("data", (chunk) => output.push(String(chunk)));
server.stderr.on("data", (chunk) => output.push(String(chunk)));

const delay = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function waitForServer() {
  for (let attempt = 0; attempt < 60; attempt += 1) {
    if (server.exitCode !== null) {
      throw new Error(`Next.js exited before startup.\n${output.join("")}`);
    }
    try {
      const response = await fetch(origin, {
        signal: AbortSignal.timeout(1_000),
      });
      if (response.ok) return;
    } catch {}
    await delay(250);
  }
  throw new Error(`Next.js did not become ready.\n${output.join("")}`);
}

const checks = [
  ["/", 200, "Know before"],
  ["/explore", 200, "5 routes found"],
  [
    "/explore?origin=Satdobato&destination=King%27s%20College%20Nepal",
    200,
    "1 route found",
  ],
  ["/routes/ratnapark-koteshwor", 200, "Ordered stops"],
  ["/routes/satdobato-kings-college", 200, "Ordered directions"],
  ["/contribute", 200, "Share local route knowledge"],
  ["/contribute?mode=native", 200, "Native Route builder"],
  ["/verify", 200, "Community verification"],
  [
    "/native-routes/boudha-patan-community-microbus",
    200,
    "Ordered local guide",
  ],
  ["/profile", 200, "Connect a wallet"],
  ["/demo", 200, "Three-minute demo"],
  ["/about", 200, "Project charter"],
  ["/routes/not-a-route", 404, "This route is not on the map"],
];

try {
  await waitForServer();
  for (const [path, expectedStatus, expectedText] of checks) {
    const response = await fetch(`${origin}${path}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(5_000),
    });
    const body = await response.text();
    const visibleText = body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
    if (
      response.status !== expectedStatus ||
      !visibleText.includes(expectedText)
    ) {
      throw new Error(
        `${path} expected ${expectedStatus} and ${JSON.stringify(expectedText)}, received ${response.status}.`,
      );
    }
  }
  process.stdout.write(
    `Website happy path passed ${checks.length} production-server checks.\n`,
  );
} finally {
  server.kill("SIGTERM");
  await Promise.race([
    new Promise((resolve) => server.once("exit", resolve)),
    delay(3_000),
  ]);
}
