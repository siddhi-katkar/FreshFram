import type { Request, Response } from 'express';
import { marketplaceService } from '../services/marketplaceService.ts';

export const marketplaceController = {
  browse(req: Request, res: Response): void {
    const category = typeof req.query.category === 'string' ? req.query.category : 'all';
    const farmer = typeof req.query.farmer === 'string' ? req.query.farmer : '';
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    res.json(marketplaceService.browse({ category, farmer, q }));
  },

  getDetail(req: Request, res: Response): void {
    res.json(marketplaceService.getListingDetail(String(req.params.id)));
  },
};
