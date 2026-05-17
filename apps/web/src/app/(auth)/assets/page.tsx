import { getAssets } from '@/lib/api/assets';
import { AssetGrid } from '@/components/assets/AssetGrid';

export default async function AssetsPage() {
    const assets = await getAssets();

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold">Asset Library</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Photos and images used across your posts. Upload new assets or manage existing ones.
                </p>
            </div>
            <AssetGrid initialAssets={assets} />
        </div>
    );
}
