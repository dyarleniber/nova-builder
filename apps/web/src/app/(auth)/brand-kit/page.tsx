import { getBrandKit } from '@/lib/api/brandKit';
import { BrandKitOverview } from '@/components/brand-kit/BrandKitOverview';

export default async function BrandKitPage() {
    const brandKit = await getBrandKit();

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold">Brand Kit</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Your brand profile guides every post we create. Click any card to edit.
                </p>
            </div>
            <BrandKitOverview initialBrandKit={brandKit} />
        </div>
    );
}
