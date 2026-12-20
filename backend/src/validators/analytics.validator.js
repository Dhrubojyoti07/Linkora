const { z } = require('zod');

const analyticsQuerySchema = z
  .object({
    range: z.enum(['7d', '30d', '90d', 'custom']).default('30d'),
    startDate: z.string().optional(),
    endDate: z.string().optional(),
    linkId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid linkId').optional(),
  })
  .superRefine((data, ctx) => {
    if (data.range === 'custom') {
      if (!data.startDate || !data.endDate) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['startDate'],
          message: 'startDate and endDate are required for custom date ranges',
        });
        return;
      }

      const start = new Date(data.startDate);
      const end = new Date(data.endDate);
      if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['startDate'],
          message: 'Invalid custom date range',
        });
        return;
      }

      if (start > end) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['startDate'],
          message: 'startDate must be before or equal to endDate',
        });
      }
    }
  });

module.exports = {
  analyticsQuerySchema,
};
