import { z } from 'zod';

// Single source of truth for contact form validation bounds.
// The frontend (components/ContactForm.tsx) and the server
// (app/api/contact/route.ts) must stay in sync. Import these here
// instead of duplicating constants.

export const MAX_NAME = 100;
export const MIN_NAME = 2;
export const MAX_EMAIL = 254;
export const MAX_MESSAGE = 5_000;
export const MIN_MESSAGE = 10;

export const EMAIL_RE =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;

export const contactSchema = z.object({
  full_name: z
    .string()
    .min(MIN_NAME, { message: `Name must be at least ${MIN_NAME} characters` })
    .max(MAX_NAME, { message: `Name cannot exceed ${MAX_NAME} characters` }),
  email: z
    .string()
    .max(MAX_EMAIL, { message: 'Email address is too long' })
    .regex(EMAIL_RE, { message: 'Please enter a valid email address' }),
  textarea: z
    .string()
    .min(MIN_MESSAGE, {
      message: `Message must be at least ${MIN_MESSAGE} characters`,
    })
    .max(MAX_MESSAGE, {
      message: `Message cannot exceed ${MAX_MESSAGE} characters`,
    }),
});

export type ContactInput = z.infer<typeof contactSchema>;
