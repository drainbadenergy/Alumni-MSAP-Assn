import { z } from 'zod';

export const createEventSchema = z.object({
  title: z.string().trim().min(1, 'Event title is required').max(200),
  category: z.string().trim().min(1).max(50).default('General'),
  dateDisplay: z.string().trim().optional(),
  date_display: z.string().trim().optional(),
  timeDisplay: z.string().trim().optional(),
  time_display: z.string().trim().optional(),
  location: z.string().trim().max(200).optional().or(z.literal('')),
  description: z.string().trim().max(5000).optional().or(z.literal('')),
  isFeatured: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  registrationLink: z.string().trim().optional().nullable().or(z.literal('')),
  registration_link: z.string().trim().optional().nullable().or(z.literal('')),
});

export const updateEventSchema = createEventSchema.partial();

