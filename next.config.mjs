/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ["192.168.1.95", "127.0.0.1", "localhost"],
  async headers() {
    return [
      {
        // Hero push-in frames. Names are not hashed, so re-rendered frames need a new folder name.
        source: "/home/:path*",
        headers: [
          { key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" },
        ],
      },
    ];
  },
};

export default nextConfig;
