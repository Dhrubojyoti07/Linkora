const { z } = require('zod');
const { validateDestinationUrl, validateCustomAlias } = require('../utils/urlValidator');

const createLinkSchema = z
  .object({
    originalUrl: z
      .string({ required_error: 'Destination URL is required' })
      .trim()
      .min(1, 'Destination URL is required'),
    customAlias: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : null)),
    title: z
      .string()
      .trim()
      .max(140, 'Title must not exceed 140 characters')
      .optional()
      .default(''),
    expiresAt: z
      .string()
      .datetime({ offset: true })
      .optional()
      .nullable()
      .or(z.literal(''))
      .transform((val) => (val ? new Date(val) : null)),
    password: z
      .string()
      .min(4, 'Link password must be at least 4 characters')
      .max(72, 'Link password must not exceed 72 characters')
      .optional()
      .nullable()
      .or(z.literal(''))
      .transform((val) => (val && val.length > 0 ? val : null)),
  })
  .superRefine((data, ctx) => {
    const urlCheck = validateDestinationUrl(data.originalUrl);
    if (!urlCheck.valid) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['originalUrl'],
        message: urlCheck.error,
      });
    }

    if (data.customAlias) {
      const aliasCheck = validateCustomAlias(data.customAlias);
      if (!aliasCheck.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customAlias'],
          message: aliasCheck.error,
        });
      }
    }

    if (data.expiresAt && data.expiresAt.getTime() <= Date.now()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['expiresAt'],
        message: 'Expiration date must be in the future',
      });
    }
  });

const updateLinkSchema = z
  .object({
    originalUrl: z.string().trim().min(1).optional(),
    customAlias: z
      .string()
      .trim()
      .optional()
      .nullable()
      .transform((val) => (val && val.length > 0 ? val : undefined)),
    title: z.string().trim().max(140).optional(),
    status: z.enum(['active', 'paused', 'disabled']).optional(),
    expiresAt: z
      .union([z.string().datetime({ offset: true }), z.literal(''), z.null()])
      .optional()
      .transform((val) => {
        if (val === undefined) return undefined;
        if (val === '' || val === null) return null;
        return new Date(val);
      }),
    password: z
      .union([z.string().min(4).max(72), z.literal(''), z.null()])
      .optional(),
    removePassword: z.boolean().optional(),
  })
  .superRefine((data, ctx) => {
    if (data.originalUrl !== undefined) {
      const urlCheck = validateDestinationUrl(data.originalUrl);
      if (!urlCheck.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['originalUrl'],
          message: urlCheck.error,
        });
      }
    }

    if (data.customAlias !== undefined) {
      const aliasCheck = validateCustomAlias(data.customAlias);
      if (!aliasCheck.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['customAlias'],
          message: aliasCheck.error,
        });
      }
    }
  });

const unlockLinkSchema = z.object({
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

const listLinksQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().max(120).optional().default(''),
  status: z.enum(['all', 'active', 'paused', 'disabled', 'expired']).optional().default('all'),
  sortBy: z.enum(['createdAt', 'clickCount', 'lastClickedAt', 'title']).optional().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

module.exports = {
  createLinkSchema,
  updateLinkSchema,
  unlockLinkSchema,
  listLinksQuerySchema,
};
