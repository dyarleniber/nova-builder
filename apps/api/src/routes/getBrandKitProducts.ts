import type { RequestHandler, Request } from 'express';
import type { FindProducts } from '../collections/findProducts.js';

interface Dependencies {
    findProducts: FindProducts;
}

type Factory = (deps: Dependencies) => RequestHandler;

export const getBrandKitProductsFactory: Factory = ({ findProducts }) => {
    return async (req: Request, res, next) => {
        try {
            const workspaceId = (req as Request & { workspaceId: string }).workspaceId;
            const products = await findProducts(workspaceId);
            res.json(products);
        } catch (err) {
            next(err);
        }
    };
};
