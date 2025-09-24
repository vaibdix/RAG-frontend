import { toast } from "sonner";

export type ErrorSeverity = "error" | "warning" | "info";

interface ErrorHandlerOptions {
	message?: string;
	showToast?: boolean;
	severity?: ErrorSeverity;
	context?: Record<string, unknown>;
	duration?: number;
}

function getHttpErrorMessage(status?: number): string {
	switch (status) {
		case 400:
			return "Invalid request. Please check your input and try again.";
		case 401:
			return "You need to log in to perform this action.";
		case 403:
			return "You don't have permission to perform this action.";
		case 404:
			return "The requested resource was not found.";
		case 409:
			return "This action conflicts with existing data.";
		case 429:
			return "Too many requests. Please wait a moment and try again.";
		case 500:
			return "Server error. Please try again later.";
		case 502:
			return "Service temporarily unavailable. Please try again.";
		case 503:
			return "Service is under maintenance. Please try again later.";
		default:
			return "An unexpected error occurred. Please try again.";
	}
}

export function getErrorMessage(error: unknown): string {
	if (typeof error === "string") {
		return error;
	}

	if (error instanceof Error) {
		const apiError = error as Error & { status?: number; response?: Response };
		if (apiError.status) {
			return getHttpErrorMessage(apiError.status);
		}
		return error.message;
	}

	if (typeof error === "object" && error !== null) {
		const errorObj = error as Record<string, unknown>;
		if (typeof errorObj.message === "string") {
			return errorObj.message;
		}
		if (typeof errorObj.detail === "string") {
			return errorObj.detail;
		}
		if (typeof errorObj.error === "string") {
			return errorObj.error;
		}
	}

	return "An unexpected error occurred";
}

export function isNetworkError(error: unknown): boolean {
	if (error instanceof Error) {
		return (
			error.message.includes("NetworkError") ||
			error.message.includes("Failed to fetch") ||
			error.message.includes("Network request failed") ||
			error.name === "NetworkError"
		);
	}
	return false;
}

export function isTimeoutError(error: unknown): boolean {
	if (error instanceof Error) {
		return (
			error.message.includes("timeout") ||
			error.message.includes("Timeout") ||
			error.name === "TimeoutError"
		);
	}
	return false;
}

export function isAuthError(error: unknown): boolean {
	if (error instanceof Error) {
		const apiError = error as Error & { status?: number };
		return apiError.status === 401 || apiError.status === 403;
	}
	return false;
}

export function handleError(error: unknown, options: ErrorHandlerOptions = {}): void {
	const {
		message: customMessage,
		showToast = true,
		severity = "error",
		context,
		duration = 5000,
	} = options;

	let errorMessage = customMessage || getErrorMessage(error);

	if (!customMessage) {
		if (isNetworkError(error)) {
			errorMessage = "Network connection failed. Please check your internet connection.";
		} else if (isTimeoutError(error)) {
			errorMessage = "Request timed out. The server might be busy.";
		} else if (isAuthError(error)) {
			errorMessage = "Authentication failed. Please log in again.";
		}
	}

	if (showToast) {
		switch (severity) {
			case "error":
				toast.error(errorMessage, { duration });
				break;
			case "warning":
				toast.warning(errorMessage, { duration });
				break;
			case "info":
				toast.info(errorMessage, { duration });
				break;
		}
	}
}

export function handleSuccess(
	message: string,
	options: {
		duration?: number;
		description?: string;
	} = {},
): void {
	const { duration = 3000, description } = options;
	toast.success(message, {
		duration,
		description,
	});
}

export async function withRetry<T>(
	fn: () => Promise<T>,
	options: {
		maxRetries?: number;
		baseDelay?: number;
		maxDelay?: number;
		onRetry?: (attempt: number, error: unknown) => void;
	} = {},
): Promise<T> {
	const { maxRetries = 3, baseDelay = 1000, maxDelay = 10000, onRetry } = options;

	let lastError: unknown;

	for (let attempt = 0; attempt <= maxRetries; attempt++) {
		try {
			return await fn();
		} catch (error) {
			lastError = error;

			if (isAuthError(error)) {
				throw error;
			}

			const apiError = error as Error & { status?: number };
			if (apiError.status && apiError.status >= 400 && apiError.status < 500) {
				throw error;
			}

			if (attempt === maxRetries) {
				throw error;
			}

			const delay = Math.min(baseDelay * 2 ** attempt, maxDelay);

			if (onRetry) {
				onRetry(attempt + 1, error);
			}

			await new Promise((resolve) => setTimeout(resolve, delay));
		}
	}

	throw lastError;
}

export function catchAsyncErrors<T extends (...args: unknown[]) => Promise<unknown>>(
	fn: T,
	errorOptions?: ErrorHandlerOptions,
): T {
	return (async (...args: unknown[]) => {
		try {
			return await fn(...args);
		} catch (error) {
			handleError(error, errorOptions);
			throw error;
		}
	}) as T;
}
