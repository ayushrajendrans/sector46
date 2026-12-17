import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 390, 640, 768, 1024, 1440, 1920],
    // Placeholder photography host (remove once real product shots are in /public/media)
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      // product photos uploaded from the admin panel (Supabase Storage)
      { protocol: "https", hostname: "*.supabase.co", pathname: "/storage/v1/object/public/**" },
    ],
  },
};

export default nextConfig;
