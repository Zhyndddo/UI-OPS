/** @type {import('next').NextConfig} */
const nextConfig = {
  // Round 736 — /khai-bao-demo was renamed /newproject; old links (incl. /<token>/thong-tin) keep working
  async redirects() {
    return [
      { source: "/khai-bao-demo", destination: "/newproject", permanent: false },
      { source: "/khai-bao-demo/:path*", destination: "/newproject/:path*", permanent: false },
    ];
  },
};
export default nextConfig;
