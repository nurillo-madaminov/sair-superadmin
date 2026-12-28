import type { NextConfig } from "next";

// Staff only: never framed by another site, never indexed.
const config: NextConfig = {
  async headers() {
    return [{ source: "/:path*", headers: [
      { key: "X-Frame-Options", value: "DENY" },
      { key: "X-Robots-Tag", value: "noindex, nofollow" },
      { key: "Referrer-Policy", value: "no-referrer" },
    ] }];
  },
};

export default config;
