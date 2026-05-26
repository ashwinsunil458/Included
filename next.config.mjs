import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  /**
   * Keep pdf-parse / mammoth out of the bundle so pdf-parse does not pull test assets at build time.
   * Next.js 16 defaults to Turbopack; use `serverExternalPackages` instead of a custom webpack `externals` hook.
   */
  serverExternalPackages: ["pdf-parse", "mammoth"],
  /** Prefer this app dir when another lockfile exists higher on the drive. */
  turbopack: {
    root: __dirname,
  },
};

export default nextConfig;
