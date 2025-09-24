import type { z } from "zod";

interface ApiError extends Error {
	status?: number;
	response?: Response;
}

export class ValidationError extends Error {
	public issues: z.ZodIssue[];

	constructor(message: string, issues: z.ZodIssue[]) {
		super(message);
		this.name = "ValidationError";
		this.issues = issues;
	}
}

class ApiClient {
	private baseUrl: string;

	constructor(baseUrl: string = "") {
		this.baseUrl = baseUrl;
	}

	private getAuthHeaders(requireAuth: boolean = true): Record<string, string> {
		if (typeof window === "undefined" || !requireAuth) return {};
		const token = localStorage.getItem("auth_token");
		return token ? { Authorization: `Bearer ${token}` } : {};
	}

	private async createApiError(response: Response): Promise<ApiError> {
		const error = new Error() as ApiError;
		error.status = response.status;
		error.response = response;

		try {
			const data = await response.json();
			error.message =
				data.error || data.detail || `HTTP ${response.status}: ${response.statusText}`;
		} catch {
			error.message = `HTTP ${response.status}: ${response.statusText}`;
		}

		return error;
	}

	async request<T>(
		endpoint: string,
		options: RequestInit = {},
		requireAuth: boolean = true,
		schema?: z.ZodSchema<T>,
	): Promise<T> {
		const url = this.baseUrl + endpoint;

		const response = await fetch(url, {
			headers: {
				"Content-Type": "application/json",
				...this.getAuthHeaders(requireAuth),
				...options.headers,
			},
			...options,
		});

		if (!response.ok) {
			throw await this.createApiError(response);
		}

		const contentType = response.headers.get("content-type");
		let data: unknown;

		if (contentType?.includes("application/json")) {
			data = await response.json();
		} else {
			data = await response.text();
		}
		if (schema) {
			const result = schema.safeParse(data);
			if (!result.success) {
				throw new ValidationError("Response validation failed", result.error.issues);
			}
			return result.data;
		}

		return data as T;
	}

	async get<T>(endpoint: string, requireAuth: boolean = true, schema?: z.ZodSchema<T>): Promise<T> {
		return this.request<T>(endpoint, { method: "GET" }, requireAuth, schema);
	}

	async post<T>(
		endpoint: string,
		data?: unknown,
		requireAuth: boolean = true,
		schema?: z.ZodSchema<T>,
	): Promise<T> {
		return this.request<T>(
			endpoint,
			{
				method: "POST",
				body: data ? JSON.stringify(data) : undefined,
			},
			requireAuth,
			schema,
		);
	}

	async put<T>(endpoint: string, data?: unknown, schema?: z.ZodSchema<T>): Promise<T> {
		return this.request<T>(
			endpoint,
			{
				method: "PUT",
				body: data ? JSON.stringify(data) : undefined,
			},
			true,
			schema,
		);
	}

	async delete<T>(endpoint: string, schema?: z.ZodSchema<T>): Promise<T> {
		return this.request<T>(endpoint, { method: "DELETE" }, true, schema);
	}


	async upload<T>(endpoint: string, file: File, schema?: z.ZodSchema<T>): Promise<T> {
		const formData = new FormData();
		formData.append("file", file);

		const response = await fetch(this.baseUrl + endpoint, {
			method: "POST",
			headers: {
				...this.getAuthHeaders(true), 
			},
			body: formData,
		});

		if (!response.ok) {
			throw await this.createApiError(response);
		}

		const data = await response.json();
		if (schema) {
			const result = schema.safeParse(data);
			if (!result.success) {
				throw new ValidationError("Upload response validation failed", result.error.issues);
			}
			return result.data;
		}

		return data as T;
	}
}

export const apiClient = new ApiClient("/api");

export function getErrorMessage(error: unknown): string {
	if (error instanceof Error) {
		return error.message;
	}

	if (typeof error === "string") {
		return error;
	}

	return "An unexpected error occurred";
}

export function isNetworkError(error: unknown): boolean {
	if (error instanceof Error) {
		return (
			error.message.includes("NetworkError") ||
			error.message.includes("Failed to fetch") ||
			error.message.includes("Network request failed")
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
