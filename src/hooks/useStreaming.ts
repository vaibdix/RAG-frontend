import { useCallback, useRef, useState, useTransition } from "react";
import type { DocumentSource } from "../components/ChatInterface";
import { getErrorMessage, isNetworkError, isTimeoutError } from "../utils/apiClient";
import { parseSSEStream } from "../utils/sseParser";

interface ChatMessage {
	id: string;
	role: "user" | "assistant";
	content: string;
	sources?: DocumentSource[];
	metadata?: Record<string, unknown>;
	isGPTMode?: boolean;
}

interface UseStreamingProps {
	setIsLoading: (loading: boolean) => void;
	addMessageToChat: (
		chatId: string,
		message: Omit<ChatMessage, "created_at" | "message_order">,
	) => Promise<void>;
}

export function useStreaming({ setIsLoading, addMessageToChat }: UseStreamingProps) {
	const [streamingContent, setStreamingContent] = useState("");
	const [currentSources, setCurrentSources] = useState<DocumentSource[]>([]);
	const [isPending, startTransition] = useTransition();
	const abortControllerRef = useRef<AbortController | null>(null);
	const streamingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

	const processRegularSearch = useCallback(
		async (queryText: string, chatId: string) => {
			setIsLoading(true);
			setStreamingContent("");
			setCurrentSources([]);

			let accumulatedContent = "";

			try {
				if (abortControllerRef.current) {
					abortControllerRef.current.abort();
				}
				abortControllerRef.current = new AbortController();

				const response = await fetch("/api/search", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						query: queryText,
						max_tokens: 1000,
						temperature: 0.1,
					}),
					signal: abortControllerRef.current?.signal,
				});

				if (!response.ok) {
					throw new Error(`HTTP error! status: ${response.status}`);
				}

				const reader = response.body?.getReader();
				if (!reader) {
					throw new Error("No reader available for SSE stream");
				}

				for await (const event of parseSSEStream(reader)) {
					if (event.event === "content") {
						accumulatedContent += event.data.content;
						startTransition(() => {
							setStreamingContent(accumulatedContent);
						});
					} else if (event.event === "complete") {
						break;
					} else if (event.event === "error") {
						throw new Error(event.data.error || "Unknown search error");
					}
				}

				const assistantMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
					id: (Date.now() + 1).toString(),
					role: "assistant",
					content: accumulatedContent,
					sources: [],
				};
				await addMessageToChat(chatId, assistantMessage);
				setStreamingContent("");
			} catch (error) {
				if (error instanceof Error && error.name === "AbortError") {
					if (accumulatedContent.trim()) {
						const assistantMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
							id: (Date.now() + 1).toString(),
							role: "assistant",
							content: accumulatedContent,
							sources: [],
						};
						await addMessageToChat(chatId, assistantMessage);
					}
					return;
				}

				let errorContent = "Sorry, I encountered an error processing your search request.";

				if (isNetworkError(error)) {
					errorContent =
						"Network connection failed. Please check your internet connection and try again.";
				} else if (isTimeoutError(error)) {
					errorContent =
						"Request timed out. The server might be busy. Please try again in a moment.";
				}

				const errorMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
					id: (Date.now() + 1).toString(),
					role: "assistant",
					content: errorContent,
				};
				await addMessageToChat(chatId, errorMessage);
			} finally {
				setIsLoading(false);
			}
		},
		[setIsLoading, addMessageToChat],
	);

	const processRAGQuery = useCallback(
		async (queryText: string, chatId: string) => {
			setIsLoading(true);
			setStreamingContent("");
			setCurrentSources([]);

			let accumulatedContent = "";
			let sources: DocumentSource[] = [];

			try {
				if (abortControllerRef.current) {
					abortControllerRef.current.abort();
				}
				abortControllerRef.current = new AbortController();
				const response = await fetch("/api/chat", {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({
						messages: [{ role: "user", content: queryText }],
						query: queryText,
						top_k: 5,
						max_tokens: 1000,
						temperature: 0.2,
						streamEnabled: true,
					}),
					signal: abortControllerRef.current?.signal,
				});

				if (!response.ok) {
					throw new Error(`HTTP error! status: ${response.status}`);
				}

				const reader = response.body?.getReader();
				if (!reader) {
					throw new Error("No reader available for SSE stream");
				}

				// Use the shared SSE parser
				for await (const event of parseSSEStream(reader)) {
					if (event.event === "sources") {
						sources = event.data.map((src) => ({
							document_id: src.document_id || "",
							filename: src.filename || "",
							s3_url: src.s3_url || "",
							chunk_index: src.page_number || 0,
							similarity_score: src.similarity_score || 0,
							text_preview: src.chunk_text || "",
							upload_timestamp: "",
						}));
						setCurrentSources(sources);
					} else if (event.event === "content") {
						accumulatedContent += event.data.content;
						startTransition(() => {
							setStreamingContent(accumulatedContent);
						});
					} else if (event.event === "complete") {
						break;
					} else if (event.event === "error") {
						throw new Error(event.data.error || "Unknown streaming error");
					}
				}

				const assistantMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
					id: (Date.now() + 1).toString(),
					role: "assistant",
					content: accumulatedContent,
					sources,
				};
				await addMessageToChat(chatId, assistantMessage);
				setStreamingContent("");
			} catch (error) {
				if (error instanceof Error && error.name === "AbortError") {
					if (accumulatedContent.trim()) {
						const assistantMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
							id: (Date.now() + 1).toString(),
							role: "assistant",
							content: accumulatedContent,
							sources: currentSources,
						};
						await addMessageToChat(chatId, assistantMessage);
					}
					return;
				}

				let errorContent = "Sorry, I encountered an error processing your request.";

				if (isNetworkError(error)) {
					errorContent =
						"Network connection failed. Please check your internet connection and try again.";
				} else if (isTimeoutError(error)) {
					errorContent =
						"Request timed out. The server might be busy. Please try again in a moment.";
				} else {
					const errorMsg = getErrorMessage(error);
					if (errorMsg.includes("500")) {
						errorContent = "The server encountered an error. Please try again later.";
					} else if (errorMsg.includes("429")) {
						errorContent = "Too many requests. Please wait a moment before trying again.";
					} else if (errorMsg.includes("401") || errorMsg.includes("403")) {
						errorContent = "Authentication error. Please refresh the page and try again.";
					}
				}

				const errorMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
					id: (Date.now() + 1).toString(),
					role: "assistant",
					content: errorContent,
				};
				await addMessageToChat(chatId, errorMessage);
			} finally {
				setIsLoading(false);
			}
		},
		[setIsLoading, addMessageToChat, currentSources],
	);

	const handleStopStreaming = useCallback(() => {
		const currentContent = streamingContent;

		setIsLoading(false);
		setStreamingContent("");

		try {
			if (abortControllerRef.current) {
				abortControllerRef.current.abort();
				abortControllerRef.current = null;
			}
		} catch (error) {
		}

		try {
			if (streamingTimeoutRef.current) {
				clearTimeout(streamingTimeoutRef.current);
				streamingTimeoutRef.current = null;
			}
		} catch (error) {
		}

		return currentContent;
	}, [streamingContent, setIsLoading]);

	const cleanup = useCallback(() => {
		if (abortControllerRef.current) {
			abortControllerRef.current.abort();
		}
		if (streamingTimeoutRef.current) {
			clearTimeout(streamingTimeoutRef.current);
		}
	}, []);

	return {
		streamingContent,
		currentSources,
		processRegularSearch,
		processRAGQuery,
		handleStopStreaming,
		cleanup,
		isPending,
	};
}
