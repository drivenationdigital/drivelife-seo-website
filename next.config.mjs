/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    remotePatterns: [
      // Post media + avatars (Cloudflare Images)
      { protocol: 'https', hostname: 'imagedelivery.net' },
      // WordPress media (in case the API returns wp-uploaded files)
      { protocol: 'https', hostname: 'www.carevents.com' },
      { protocol: 'https', hostname: 'carevents.com' },
      // Gravatar fallback
      { protocol: 'https', hostname: 'secure.gravatar.com' },
      // Video stills (Cloudflare Stream). A video post's thumbnail is
      // customer-<code>.cloudflarestream.com/<id>/thumbnails/thumbnail.jpg;
      // without this the optimiser refuses it and the tile is broken anyway.
      // Scoped to the thumbnail path so it cannot be used to proxy anything
      // else off those hosts.
      {
        protocol: 'https',
        hostname: '**.cloudflarestream.com',
        pathname: '/*/thumbnails/**',
      },
      {
        protocol: 'https',
        hostname: 'videodelivery.net',
        pathname: '/*/thumbnails/**',
      },
      // YouTube stills. Scoped to /vi/ - the thumbnail path - for the
      // same reason the Stream hosts above are scoped: an unscoped
      // host entry turns the image optimiser into an open proxy for
      // anything that host will serve.
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        pathname: '/vi/**',
      },
      // Channel avatars. Not scoped, because the path is an opaque
      // hash with no stable prefix - and this host serves images and
      // nothing else.
      {
        protocol: 'https',
        hostname: 'yt3.ggpht.com',
      },
    ],
  },
  async redirects() {
    return [
      {
        source: '/user/:username',
        destination: '/profile/:username',
        permanent: true,
      },
    ];
  }
};

export default nextConfig;
