import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [
            // Placeholder images returned by the mock image generator (USE_MOCK_INTEGRATIONS=true)
            { protocol: 'https', hostname: 'placehold.co' }
            // Add your R2 public hostname here when deploying, e.g.:
            // { protocol: 'https', hostname: 'pub.yourdomain.com' }
        ]
    }
};

export default nextConfig;
