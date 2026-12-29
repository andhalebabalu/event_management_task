import { z } from 'zod';
import { invalid } from '../utils/httpError.js';

/** Validates req[source] and puts the parsed result on req.valid[source]. */
export const validate = (schema, source = 'body') => (req, res, next) => {
  const result = schema.safeParse(req[source] ?? {});
  if (!result.success) {
    throw invalid(result.error.issues.map(({ path, message }) => ({ field: path.join('.'), message })));
  }
  req.valid = { ...req.valid, [source]: result.data };
  next();
};

export const idParam = validate(z.object({ id: z.coerce.number().int().positive('Invalid id.') }), 'params');
