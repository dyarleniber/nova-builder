import { getBrandKitProducts } from '@/lib/api/brandKit';
import { ProductList } from '@/components/brand-kit/ProductList';

export default async function BrandKitProductsPage() {
    const products = await getBrandKitProducts();

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-semibold">Products & Services</h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    Add the products or services you want to feature in your posts.
                </p>
            </div>
            <ProductList initialProducts={products} />
        </div>
    );
}
