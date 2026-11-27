import { z } from 'zod';

export const DEVICE_CATEGORIES = [
  'Printer',
  'Laptop',
  'Desktop computer',
  'IT support',
  'Other',
] as const;

export type DeviceCategory = (typeof DEVICE_CATEGORIES)[number];

const noLineBreaks = (value: string) => !/[\r\n]/.test(value);

const optionalPhoneSchema = z
  .string()
  .trim()
  .max(30, 'Contact number must be 30 characters or fewer.')
  .refine(
    (val) => val === '' || /^[0-9+\-\s()]{7,30}$/.test(val),
    'Please enter a valid telephone or mobile number.'
  )
  .optional()
  .default('');

const requiredPhoneSchema = z
  .string()
  .trim()
  .min(7, 'Please enter a valid contact number.')
  .max(30, 'Contact number must be 30 characters or fewer.')
  .refine(
    (val) => /^[0-9+\-\s()]{7,30}$/.test(val),
    'Please enter a valid telephone or mobile number.'
  );

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Please enter your email address.')
  .max(160, 'Email address must be 160 characters or fewer.')
  .refine(noLineBreaks, 'Email address contains invalid characters.')
  .pipe(z.email({ error: 'Please enter a valid email address.' }));

export const askSurgeonSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(100, 'Full name must be 100 characters or fewer.')
    .refine(noLineBreaks, 'Full name contains invalid characters.'),
  email: emailSchema,
  contactNumber: optionalPhoneSchema,
  deviceCategory: z.enum(DEVICE_CATEGORIES, {
    error: 'Please select a device category.',
  }),
  makeAndModel: z
    .string()
    .trim()
    .max(120, 'Make and model must be 120 characters or fewer.')
    .refine(noLineBreaks, 'Make and model contains invalid characters.')
    .optional()
    .default(''),
  subject: z
    .string()
    .trim()
    .min(3, 'Please enter a short subject (at least 3 characters).')
    .max(140, 'Subject must be 140 characters or fewer.')
    .refine(noLineBreaks, 'Subject contains invalid characters.'),
  question: z
    .string()
    .trim()
    .min(10, 'Please describe your question in a little more detail (at least 10 characters).')
    .max(3000, 'Your question must be 3,000 characters or fewer.'),
  // Spam & duplicate protection metadata
  website: z.string().max(200).optional().default(''),
  turnstileToken: z.string().max(4096).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(128).optional().default(''),
  startedAt: z.number().int().positive().optional(),
});

export type AskSurgeonInput = z.infer<typeof askSurgeonSchema>;

export const bookRepairSchema = z.object({
  customerName: z
    .string()
    .trim()
    .min(2, 'Please enter your full name (at least 2 characters).')
    .max(100, 'Name must be 100 characters or fewer.')
    .refine(noLineBreaks, 'Name contains invalid characters.'),
  contactNumber: requiredPhoneSchema,
  email: emailSchema,
  deviceCategory: z.enum(DEVICE_CATEGORIES, {
    error: 'Please select a device category.',
  }),
  makeAndModel: z
    .string()
    .trim()
    .min(2, 'Please enter the device make and model.')
    .max(120, 'Make and model must be 120 characters or fewer.')
    .refine(noLineBreaks, 'Make and model contains invalid characters.'),
  faultDescription: z
    .string()
    .trim()
    .min(10, 'Please provide a brief description of the fault (at least 10 characters).')
    .max(3000, 'Fault description must be 3,000 characters or fewer.'),
  // Spam & duplicate protection metadata
  website: z.string().max(200).optional().default(''),
  turnstileToken: z.string().max(4096).optional().default(''),
  idempotencyKey: z.string().trim().min(8).max(128).optional().default(''),
  startedAt: z.number().int().positive().optional(),
});

export type BookRepairInput = z.infer<typeof bookRepairSchema>;

export function extractFieldErrors(error: z.ZodError): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !fieldErrors[key]) {
      fieldErrors[key] = issue.message;
    }
  }
  return fieldErrors;
}
