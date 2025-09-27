import { z } from 'zod';

// Common validation schemas for API endpoints

export const userSchema = z.object({
  id: z.string().uuid(),
  username: z.string().min(3).max(30),
  display_name: z.string().min(1).max(100),
  email: z.string().email().optional(),
  avatar_url: z.string().url().optional(),
  plan: z.enum(['free', 'pro', 'elite', 'creator']).default('free'),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const tipSnapSchema = z.object({
  id: z.string().uuid(),
  creator_id: z.string().uuid(),
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  media_url: z.string().url(),
  thumbnail_url: z.string().url().optional(),
  category: z.string().max(50).optional(),
  is_premium: z.boolean().default(false),
  price: z.number().positive().optional(),
  currency: z.string().length(3).default('GBP'),
  likes_count: z.number().int().min(0).default(0),
  comments_count: z.number().int().min(0).default(0),
  views_count: z.number().int().min(0).default(0),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const commentSchema = z.object({
  id: z.string().uuid(),
  tip_snap_id: z.string().uuid(),
  user_id: z.string().uuid(),
  content: z.string().min(1).max(500),
  parent_id: z.string().uuid().optional(),
  likes_count: z.number().int().min(0).default(0),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

export const tipSchema = z.object({
  id: z.string().uuid(),
  tip_snap_id: z.string().uuid(),
  tipper_id: z.string().uuid(),
  amount: z.number().positive(),
  currency: z.string().length(3).default('GBP'),
  message: z.string().max(200).optional(),
  created_at: z.string().datetime(),
});

export const subscriptionSchema = z.object({
  id: z.string().uuid(),
  subscriber_id: z.string().uuid(),
  creator_id: z.string().uuid(),
  plan: z.enum(['monthly', 'yearly']),
  amount: z.number().positive(),
  currency: z.string().length(3).default('GBP'),
  status: z.enum(['active', 'cancelled', 'expired']).default('active'),
  created_at: z.string().datetime(),
  updated_at: z.string().datetime(),
});

// Request validation schemas
export const createTipSnapSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  media_url: z.string().url(),
  thumbnail_url: z.string().url().optional(),
  category: z.string().max(50).optional(),
  is_premium: z.boolean().default(false),
  price: z.number().positive().optional(),
  currency: z.string().length(3).default('GBP'),
});

export const createCommentSchema = z.object({
  tip_snap_id: z.string().uuid(),
  content: z.string().min(1).max(500),
  parent_id: z.string().uuid().optional(),
});

export const createTipSchema = z.object({
  tip_snap_id: z.string().uuid(),
  amount: z.number().positive(),
  currency: z.string().length(3).default('GBP'),
  message: z.string().max(200).optional(),
});

export const createSubscriptionSchema = z.object({
  creator_id: z.string().uuid(),
  plan: z.enum(['monthly', 'yearly']),
  amount: z.number().positive(),
  currency: z.string().length(3).default('GBP'),
});

// Query parameter schemas
export const paginationSchema = z.object({
  page: z.string().transform(Number).pipe(z.number().int().min(1)).default('1'),
  limit: z.string().transform(Number).pipe(z.number().int().min(1).max(100)).default('20'),
});

export const searchSchema = z.object({
  query: z.string().min(1).max(100),
  category: z.string().max(50).optional(),
  sort: z.enum(['newest', 'oldest', 'popular', 'trending']).default('newest'),
});

export const filterSchema = z.object({
  category: z.string().max(50).optional(),
  is_premium: z.string().transform(val => val === 'true').pipe(z.boolean()).optional(),
  creator_id: z.string().uuid().optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
});

// Endpoint-specific schemas
export const endpointSchemas = {
  createTipSnap: createTipSnapSchema,
  createComment: createCommentSchema,
  createTip: createTipSchema,
  createSubscription: createSubscriptionSchema,
  pagination: paginationSchema,
  search: searchSchema,
  filter: filterSchema,
};
