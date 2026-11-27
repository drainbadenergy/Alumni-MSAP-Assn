/**
 * @fileoverview Zod validation schemas for Stories / Articles routes.
 *
 * @module validators/storiesValidator
 */

import { z } from 'zod';

const ALLOWED_CATEGORIES = [
  'Spotlight', 'Career', 'Community', 'Cultural', 'Sports', 'Achievement', 'Research', 'Alumni'
];

export const createStorySchema = z.object({
  title: z
    .string({ required_error: 'Title is required' })
    .trim()
    .min(1, 'Title is required')
    .max(255, 'Title cannot exceed 255 characters'),
  source: z
    .string()
    .trim()
    .max(100, 'Source cannot exceed 100 characters')
    .optional()
    .or(z.literal(''))
    .default('MSAP Alumni'),
  publishedDate: z
    .string()
    .trim()
    .max(50)
    .optional()
    .or(z.literal('')),
  imageUrl: z
    .string({ required_error: 'Cover image is required' })
    .trim()
    .min(1, 'Cover image is required')
    .max(1000, 'Image URL is too long'),
  excerpt: z
    .string({ required_error: 'Summary / Excerpt is required' })
    .trim()
    .min(1, 'Summary / Excerpt is required')
    .max(500, 'Excerpt cannot exceed 500 characters'),
  category: z
    .enum(ALLOWED_CATEGORIES, {
      errorMap: () => ({ message: `category must be one of: ${ALLOWED_CATEGORIES.join(', ')}` }),
    })
    .default('Spotlight'),
  content: z.string().max(50000, 'Content cannot exceed 50,000 characters').optional().or(z.literal('')),
  isFeatured: z.boolean().default(false),
});

export const updateStorySchema = createStorySchema.partial().extend({
  lastKnownUpdatedAt: z.string().optional(),
});
