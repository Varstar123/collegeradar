import { defineConfig } from "@neon/config/v1";
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());

export default defineConfig({
  // Declare your Neon services here
  preview: {
    realtime: {allowedOrigins:['http://localhost:3000','http://localhost:3001',...(process.env.APP_URL ? [process.env.APP_URL] : [])]},
  },
  auth: true,
  functions: {
    hello: { name: "College directory", source: "./hello.ts", env: {ORIGIN_SECRET:process.env.NEON_FUNCTION_SECRET!} },
  },
  // Branch policy: per-branch tuning
  branch: (branch) => {
    if (branch.isDefault) {
      // Default branch: no overrides, uses project defaults
      return {};
    }
    if (!branch.exists) {
      // New non-default branches: auto-expire
      // Run `neon checkout <name>` to create a new branch with these settings
      return { ttl: "7d" };
    }
    // Existing branch: no changes
    return {};
  },
});
