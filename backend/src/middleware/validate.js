const { z } = require('zod');

/**
 * Middleware adapter to map Zod validation errors to consistent JSON responses.
 * Rejects invalid requests before they reach the controller.
 */
const validate = (schema) => async (req, res, next) => {
  try {
    // We run parseAsync on the three payload areas.
    // Replace the original req properties with the stripped/validated versions
    if (schema.body) {
      req.body = await schema.body.parseAsync(req.body);
    }
    if (schema.query) {
      req.query = await schema.query.parseAsync(req.query);
    }
    if (schema.params) {
      req.params = await schema.params.parseAsync(req.params);
    }
    next();
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.errors.map((e) => ({
        path: e.path.join('.'),
        message: e.message,
      }));
      return res.status(400).json({
        success: false,
        error: {
          message: 'Validation Failure',
          issues,
        },
      });
    }
    next(error);
  }
};

module.exports = validate;
