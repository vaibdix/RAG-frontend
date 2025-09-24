import type { z } from "zod";

export function safeParseWithLogging<T>(
	schema: z.ZodSchema<T>,
	data: unknown,
	context: string,
): { success: true; data: T } | { success: false; error: z.ZodError } {
	const result = schema.safeParse(data);

	return result;
}

export function parseWithFallback<T>(
	schema: z.ZodSchema<T>,
	data: unknown,
	context: string,
	fallback: T,
): T {
	const result = safeParseWithLogging(schema, data, context);
	if (result.success) {
		return result.data;
	}
	return fallback;
}
