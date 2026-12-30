import type { NextConfig } from "next";

if (process.env.NODE_ENV === "production") {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!siteUrl || /localhost|127\.0\.0\.1/i.test(siteUrl)) {
    console.warn("Pramana production configuration warning: set NEXT_PUBLIC_SITE_URL to the deployed HTTPS origin; certificate QR links would otherwise point to localhost.");
  }
}

const nextConfig: NextConfig = { reactStrictMode: true, devIndicators: false };
export default nextConfig;
