import { Request, Response, NextFunction } from "express";
import { ZodSchema } from "zod";

export function validate(schema: ZodSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const flattened = result.error.flatten().fieldErrors;
      const firstField = Object.keys(flattened)[0];
      const firstMsg = firstField && flattened[firstField]?.[0]
        ? `${firstField}: ${flattened[firstField]![0]}`
        : "Validation failed";

      return res.status(400).json({
        success: false,
        message: firstMsg,
        errors: flattened,
      });
    }
    req.body = result.data;
    next();
  };
}
