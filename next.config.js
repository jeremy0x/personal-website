/** @type {import('next').NextConfig} */
const nextConfig = {
  agentRules: false,
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "wsrv.nl",
      },
    ],
  },
  async headers() {
    return [
      {
        source: "/:file(llms.txt|llms-full.txt)",
        headers: [{ key: "X-Robots-Tag", value: "noindex" }],
      },
      {
        source: "/Resume_JeremiahAworetan.pdf",
        headers: [
          {
            key: "Link",
            value:
              '<https://www.jeremy0x.dev/Resume_JeremiahAworetan.pdf>; rel="canonical"',
          },
        ],
      },
    ];
  },
  async redirects() {
    return [
      // Redirect all jeremy0x.dev traffic to www.jeremy0x.dev
      {
        source: "/:path*",
        has: [{ type: "host", value: "jeremy0x.dev" }],
        destination: "https://www.jeremy0x.dev/:path*",
        permanent: true,
      },
    ];
  },
};

module.exports = nextConfig;
