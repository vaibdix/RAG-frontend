import {
	AllSessionsResponseSchema,
	BackendMessageSchema,
	BackendSessionSchema,
	type ChatMessage,
	type ChatSession,
	type CreateChatMessageRequest,
	CreateChatMessageRequestSchema,
	type CreateChatSessionRequest,
	CreateChatSessionRequestSchema,
	type UpdateChatSessionRequest,
	UpdateChatSessionRequestSchema,
} from "../schemas";
import { ValidationError } from "../utils/apiClient";
import { safeParseWithLogging } from "../utils/zodHelpers";

class ChatService {
	private apiBaseUrl: string;

	constructor() {
		this.apiBaseUrl = import.meta.env.VITE_FASTAPI_BACKEND_URL || "http://localhost:8000";
	}

	private getAuthHeaders(token: string): Record<string, string> {
		return {
			"Content-Type": "application/json",
			Authorization: `Bearer ${token}`,
		};
	}

	async getAllSessions(token: string): Promise<ChatSession[]> {
		const response = await fetch(`${this.apiBaseUrl}/api/chat/sessions`, {
			headers: this.getAuthHeaders(token),
		});

		if (!response.ok) {
			throw new Error(`Failed to fetch sessions: ${response.statusText}`);
		}

		const rawData = await response.json();

		// Validate response with detailed logging
		const validationResult = safeParseWithLogging(
			AllSessionsResponseSchema,
			rawData,
			"getAllSessions",
		);
		if (!validationResult.success) {
			throw new ValidationError(
				"Sessions response validation failed",
				validationResult.error.issues,
			);
		}

		const data = validationResult.data;
		return data.sessions.map((session) => ({
			id: session.id,
			title: session.title,
			messages: session.messages.map((msg) => ({
				id: msg.id,
				role: msg.role,
				content: msg.content,
				sources: msg.sources,
				metadata: msg.metadata,
				isGPTMode: msg.is_gpt_mode,
				created_at: msg.created_at,
				message_order: msg.message_order,
			})),
			created_at: session.created_at,
			updated_at: session.updated_at,
		}));
	}

	async getSession(sessionId: string, token: string): Promise<ChatSession> {
		const response = await fetch(`${this.apiBaseUrl}/api/chat/sessions/${sessionId}`, {
			headers: this.getAuthHeaders(token),
		});

		if (!response.ok) {
			throw new Error(`Failed to fetch session: ${response.statusText}`);
		}

		const rawData = await response.json();
		const validationResult = safeParseWithLogging(BackendSessionSchema, rawData, "getSession");
		if (!validationResult.success) {
			throw new ValidationError(
				"Session response validation failed",
				validationResult.error.issues,
			);
		}

		const session = validationResult.data;
		return {
			id: session.id,
			title: session.title,
			messages: session.messages.map((msg) => ({
				id: msg.id,
				role: msg.role,
				content: msg.content,
				sources: msg.sources,
				metadata: msg.metadata,
				isGPTMode: msg.is_gpt_mode,
				created_at: msg.created_at,
				message_order: msg.message_order,
			})),
			created_at: session.created_at,
			updated_at: session.updated_at,
		};
	}

	async createSession(request: CreateChatSessionRequest, token: string): Promise<ChatSession> {
		const requestValidation = CreateChatSessionRequestSchema.safeParse(request);
		if (!requestValidation.success) {
			throw new ValidationError(
				"Create session request validation failed",
				requestValidation.error.issues,
			);
		}

		const response = await fetch(`${this.apiBaseUrl}/api/chat/sessions`, {
			method: "POST",
			headers: this.getAuthHeaders(token),
			body: JSON.stringify(requestValidation.data),
		});

		if (!response.ok) {
			throw new Error(`Failed to create session: ${response.statusText}`);
		}

		const rawData = await response.json();
		const validationResult = safeParseWithLogging(BackendSessionSchema, rawData, "createSession");
		if (!validationResult.success) {
			throw new ValidationError(
				"Create session response validation failed",
				validationResult.error.issues,
			);
		}

		const session = validationResult.data;
		return {
			id: session.id,
			title: session.title,
			messages: [],
			created_at: session.created_at,
			updated_at: session.updated_at,
		};
	}

	async updateSession(
		sessionId: string,
		request: UpdateChatSessionRequest,
		token: string,
	): Promise<ChatSession> {
		try {
			const requestValidation = UpdateChatSessionRequestSchema.safeParse(request);
			if (!requestValidation.success) {
				throw new ValidationError(
					"Update session request validation failed",
					requestValidation.error.issues,
				);
			}

			const response = await fetch(`${this.apiBaseUrl}/api/chat/sessions/${sessionId}`, {
				method: "PUT",
				headers: this.getAuthHeaders(token),
				body: JSON.stringify(requestValidation.data),
			});

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(
					`Failed to update session: ${response.status} ${response.statusText} - ${errorText}`,
				);
			}

			const rawData = await response.json();
			const validationResult = safeParseWithLogging(BackendSessionSchema, rawData, "updateSession");
			if (!validationResult.success) {
				throw new ValidationError(
					"Update session response validation failed",
					validationResult.error.issues,
				);
			}

			const session = validationResult.data;
			return {
				id: session.id,
				title: session.title,
				messages: [],
				created_at: session.created_at,
				updated_at: session.updated_at,
			};
		} catch (error) {
			throw error;
		}
	}

	async deleteSession(sessionId: string, token: string): Promise<void> {
		const response = await fetch(`${this.apiBaseUrl}/api/chat/sessions/${sessionId}`, {
			method: "DELETE",
			headers: this.getAuthHeaders(token),
		});

		if (!response.ok) {
			throw new Error(`Failed to delete session: ${response.statusText}`);
		}
	}

	async addMessage(request: CreateChatMessageRequest, token: string): Promise<ChatMessage> {
		try {
			const requestValidation = CreateChatMessageRequestSchema.safeParse(request);
			if (!requestValidation.success) {
				throw new ValidationError(
					"Add message request validation failed",
					requestValidation.error.issues,
				);
			}

			const response = await fetch(
				`${this.apiBaseUrl}/api/chat/sessions/${request.session_id}/messages`,
				{
					method: "POST",
					headers: this.getAuthHeaders(token),
					body: JSON.stringify(requestValidation.data),
				},
			);

			if (!response.ok) {
				const errorText = await response.text();
				throw new Error(
					`Failed to add message: ${response.status} ${response.statusText} - ${errorText}`,
				);
			}

			const rawData = await response.json();
			const validationResult = safeParseWithLogging(BackendMessageSchema, rawData, "addMessage");
			if (!validationResult.success) {
				throw new ValidationError(
					"Add message response validation failed",
					validationResult.error.issues,
				);
			}

			const message = validationResult.data;
			return {
				id: message.id,
				role: message.role,
				content: message.content,
				sources: message.sources,
				metadata: message.metadata,
				isGPTMode: message.is_gpt_mode,
				created_at: message.created_at,
				message_order: message.message_order,
			};
		} catch (error) {
			throw error;
		}
	}
}

export const chatService = new ChatService();
export type {
	ChatMessage,
	ChatSession,
	CreateChatMessageRequest,
	CreateChatSessionRequest,
	UpdateChatSessionRequest,
};
