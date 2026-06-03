import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [
            // MinIO local dev (docker compose)
            { protocol: 'http', hostname: 'localhost', port: '9000' }
            // Add your R2 public hostname here when deploying, e.g.:
            // { protocol: 'https', hostname: 'pub.yourdomain.com' }
        ]
    }
};

export default nextConfig;
