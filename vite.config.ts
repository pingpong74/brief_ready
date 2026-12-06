import { defineConfig, loadEnv, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";

function auditApiDevServer(): Plugin {
  return {
    name: "briefready-audit-api",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url ?? "/").split("?")[0];
        if (pathname !== "/api/audit") {
          next();
          return;
        }

        try {
          const module = await server.ssrLoadModule("/api/audit.ts");
          const handler = (module as { default?: unknown }).default;
          if (typeof handler !== "function") {
            throw new Error("api/audit.ts does not export a default handler.");
          }
          await (
            handler as (
              req: IncomingMessage,
              res: ServerResponse,
            ) => Promise<void>
          )(req, res);
        } catch (error) {
          console.error("audit dev middleware failed", error);
          if (res.headersSent) {
            res.end();
            return;
          }
          res.statusCode = 500;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(
            JSON.stringify({
              error: {
                code: "DEV_SERVER_ERROR",
                message: "The local audit handler crashed.",
              },
            }),
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  // Vite loads .env files into `env`, but server code reads process.env.
  const env = loadEnv(mode, process.cwd(), "");
  for (const key of ["GEMINI_API_KEY", "GEMINI_MODEL", "MOCK_GEMINI"] as const) {
    if (!process.env[key] && env[key]) {
      process.env[key] = env[key];
    }
  }

  return {
    plugins: [react(), tailwindcss(), auditApiDevServer()],
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    server: {
      port: 3000,
      strictPort: true,
    },
  };
});
