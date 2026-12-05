/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  experimental: {
    serverActions: {
      // Recorded answers are uploaded to a Server Action for transcription.
      bodySizeLimit: '10mb',
    },
  },
};

export default nextConfig;
