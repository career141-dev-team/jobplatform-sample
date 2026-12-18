/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Where the backend sends the browser after sign-in (apps/api auth.controller): errors and the new-client path.
  async redirects() {
    return [
      { source: "/sign-in", destination: "/auth", permanent: false },
      { source: "/admin/sign-in", destination: "/auth?intent=admin", permanent: false },
      { source: "/company/setup", destination: "/employer", permanent: false },
    ];
  },
};

export default nextConfig;
