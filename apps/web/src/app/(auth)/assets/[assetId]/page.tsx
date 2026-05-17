import { notFound } from 'next/navigation';
import { getAsset } from '@/lib/api/assets';
import { AssetDetail } from '@/components/assets/AssetDetail';

interface Props {
    params: Promise<{ assetId: string }>;
}

export default async function AssetDetailPage({ params }: Props) {
    const { assetId } = await params;
    const asset = await getAsset(assetId).catch(() => null);

    if (!asset) notFound();

    return <AssetDetail asset={asset} />;
}
