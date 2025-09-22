import { z } from "zod";

// ========== User & Auth Schemas ==========

export const UserSchema = z.object({
	id: z.string(),
	username: z.string().min(3).max(50),
	email: z.string().email(),
	avatar_url: z.string().url().optional().nullable(),
	is_active: z.boolean(),
	is_admin: z.boolean(),
	created_at: z.string(),
	last_login: z.string().optional().nullable(),
});

export const LoginRequestSchema = z.object({
	username: z.string().min(3, "Username must be at least 3 characters"),
	password: z.string().min(6, "Password must be at least 6 characters"),
});

export const RegisterRequestSchema = z.object({
	username: z.string().min(3, "Username must be at least 3 characters").max(50),
	email: z.string().email("Invalid email address"),
	password: z
		.string()
		.min(6, "Password must be at least 6 characters")
		.max(100, "Password too long"),
});

export const LoginResponseSchema = z.object({
	access_token: z.string(),
	token_type: z.string().optional().default("bearer"),
});

// ========== Chat & Message Schemas ==========

export const ChatMessageSchema = z.object({
	id: z.string(),
	role: z.enum(["user", "assistant"]),
	content: z.string(),
	sources: z.array(z.unknown()).optional().nullable(),
	metadata: z.record(z.string(), z.unknown()).optional().nullable(),
	isGPTMode: z.boolean().optional().nullable(),
	created_at: z.string(),
	message_order: z.number().int().nonnegative(),
});

export const ChatSessionSchema = z.object({
	id: z.string(),
	title: z.string(),
	messages: z.array(ChatMessageSchema),
	created_at: z.string(),
	updated_at: z.string(),
});

export const BackendMessageSchema = z.object({
	id: z.string(),
	role: z.enum(["user", "assistant"]),
	content: z.string(),
	sources: z.array(z.unknown()).optional().nullable(),
	metadata: z.record(z.string(), z.unknown()).optional().nullable(),
	is_gpt_mode: z.boolean().optional().nullable(),
	created_at: z.string(),
	message_order: z.number().int().nonnegative(),
});

export const BackendSessionSchema = z.object({
	id: z.string(),
	title: z.string(),
	messages: z.array(BackendMessageSchema),
	created_at: z.string(),
	updated_at: z.string(),
});

export const CreateChatSessionRequestSchema = z.object({
	title: z.string().optional(),
});

export const UpdateChatSessionRequestSchema = z.object({
	title: z.string().min(1, "Title cannot be empty"),
});

export const CreateChatMessageRequestSchema = z.object({
	session_id: z.string(),
	role: z.enum(["user", "assistant"]),
	content: z.string().min(1, "Message content cannot be empty"),
	sources: z.array(z.unknown()).optional().nullable(),
	metadata: z.record(z.string(), z.unknown()).optional().nullable(),
	is_gpt_mode: z.boolean().optional().nullable(),
});

export const AllSessionsResponseSchema = z.object({
	sessions: z.array(BackendSessionSchema),
});

// ========== Document Schemas ==========

export const DocumentSchema = z.object({
	document_id: z.string(),
	filename: z.string(),
	s3_url: z.string().url(),
	upload_timestamp: z.string(),
	chunk_count: z.number().int().nonnegative().optional(),
});

export const BackendDocumentSchema = z.object({
	document_id: z.string().optional(),
	id: z.string().optional(),
	filename: z.string(),
	s3_url: z.string().url().optional(),
	url: z.string().url().optional(),
	upload_timestamp: z.string().optional(),
	created_at: z.string().optional(),
	chunk_count: z.number().int().nonnegative().optional(),
	chunks: z.number().int().nonnegative().optional(),
});

export const DocumentsResponseSchema = z.object({
	documents: z.array(BackendDocumentSchema).optional(),
});

export const DocumentSourceSchema = z.object({
	document_id: z.string(),
	filename: z.string(),
	s3_url: z.string(),
	chunk_index: z.number().int().nonnegative(),
	similarity_score: z.number().min(0).max(1),
	text_preview: z.string(),
	upload_timestamp: z.string(),
});

export const UploadDocumentResponseSchema = z.object({
	message: z.string(),
	document_id: z.string(),
	filename: z.string(),
	s3_url: z.string().url(),
	processing_results: z.object({
		text_length: z.number().int().nonnegative(),
		chunks_created: z.number().int().nonnegative(),
		embeddings_generated: z.number().int().nonnegative(),
		vectors_stored: z.number().int().nonnegative(),
		semantic_chunks_used: z.boolean(),
		chunk_types: z.array(z.string()),
		content_classifications: z.array(z.string()),
	}),
	document_metadata: z.object({
		filename: z.string().optional(),
		file_extension: z.string().optional(),
		content_type: z.string().optional().nullable(),
		char_count: z.number().int().nonnegative().optional().nullable(),
		word_count: z.number().int().nonnegative().optional().nullable(),
		line_count: z.number().int().nonnegative().optional().nullable(),
		page_count: z.number().int().nonnegative().optional().nullable(),
		estimated_reading_time_minutes: z.number().int().nonnegative().optional().nullable(),
		language: z.string().optional().nullable(),
		has_tables: z.boolean().optional().nullable(),
		has_lists: z.boolean().optional().nullable(),
		has_ocr_content: z.boolean().optional().nullable(),
		file_size: z.number().int().nonnegative().optional().nullable(),
	}),
	warnings: z.array(z.string()).optional().nullable(),
});

// ========== Streaming & SSE Schemas ==========

export const RAGQueryRequestSchema = z.object({
	messages: z.array(
		z.object({
			role: z.enum(["user", "assistant"]),
			content: z.string(),
		}),
	),
	query: z.string(),
	top_k: z.number().int().positive().optional().default(5),
	max_tokens: z.number().int().positive().optional().default(1000),
	temperature: z.number().min(0).max(2).optional().default(0.2),
	streamEnabled: z.boolean().optional().default(true),
});

export const SearchRequestSchema = z.object({
	query: z.string().min(1, "Query cannot be empty"),
	max_tokens: z.number().int().positive().optional().default(1000),
	temperature: z.number().min(0).max(2).optional().default(0.1),
});

export const SSESourceEventSchema = z.object({
	event: z.literal("sources"),
	data: z.array(
		z.object({
			document_id: z.string().optional(),
			filename: z.string().optional(),
			s3_url: z.string().optional(),
			page_number: z.number().optional(),
			similarity_score: z.number().optional(),
			chunk_text: z.string().optional(),
		}),
	),
});

export const SSEContentEventSchema = z.object({
	event: z.literal("content"),
	data: z.object({
		content: z.string(),
	}),
});

export const SSECompleteEventSchema = z.object({
	event: z.literal("complete"),
	data: z.record(z.string(), z.unknown()).optional(),
});

export const SSEErrorEventSchema = z.object({
	event: z.literal("error"),
	data: z.object({
		error: z.string(),
	}),
});

// ========== Type Exports ==========

export type User = z.infer<typeof UserSchema>;
export type LoginRequest = z.infer<typeof LoginRequestSchema>;
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;
export type LoginResponse = z.infer<typeof LoginResponseSchema>;

export type ChatMessage = z.infer<typeof ChatMessageSchema>;
export type ChatSession = z.infer<typeof ChatSessionSchema>;
export type BackendMessage = z.infer<typeof BackendMessageSchema>;
export type BackendSession = z.infer<typeof BackendSessionSchema>;
export type CreateChatSessionRequest = z.infer<typeof CreateChatSessionRequestSchema>;
export type UpdateChatSessionRequest = z.infer<typeof UpdateChatSessionRequestSchema>;
export type CreateChatMessageRequest = z.infer<typeof CreateChatMessageRequestSchema>;
export type AllSessionsResponse = z.infer<typeof AllSessionsResponseSchema>;

export type Document = z.infer<typeof DocumentSchema>;
export type BackendDocument = z.infer<typeof BackendDocumentSchema>;
export type DocumentsResponse = z.infer<typeof DocumentsResponseSchema>;
export type DocumentSource = z.infer<typeof DocumentSourceSchema>;
export type UploadDocumentResponse = z.infer<typeof UploadDocumentResponseSchema>;

export type RAGQueryRequest = z.infer<typeof RAGQueryRequestSchema>;
export type SearchRequest = z.infer<typeof SearchRequestSchema>;
export type SSESourceEvent = z.infer<typeof SSESourceEventSchema>;
export type SSEContentEvent = z.infer<typeof SSEContentEventSchema>;
export type SSECompleteEvent = z.infer<typeof SSECompleteEventSchema>;
export type SSEErrorEvent = z.infer<typeof SSEErrorEventSchema>;
