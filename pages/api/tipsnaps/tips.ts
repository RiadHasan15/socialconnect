import type { NextApiRequest, NextApiResponse } from 'next';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  return res.status(501).json({ 
    error: 'This endpoint is temporarily disabled during migration from middleware',
    message: 'Please check back later'
  });
}