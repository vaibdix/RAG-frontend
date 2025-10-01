import { useQueryClient } from "@tanstack/react-query";
import { Bot, CheckIcon, GlobeIcon, Loader2Icon, XIcon } from "lucide-react";
import { Fragment, useCallback, useEffect, useEffectEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
	chatKeys,
	useAddMessage,
	useChatSession,
	useCreateChatSession,
	useEditMessage,
	useUpdateChatTitle,
} from "../hooks/useChatQueries";
import { useSpeechToText } from "../hooks/useSpeechToText";
import { useChatStore } from "../stores/chatStore";
import { parseSSEStream } from "../utils/sseParser";
import {
	Conversation,
	ConversationContent,
	ConversationScrollButton,
} from "./ai-elements/conversation";
import { Loader } from "./ai-elements/loader";
import { Message, MessageContent } from "./ai-elements/message";
import {
	PromptInput,
	PromptInputActionAddAttachments,
	PromptInputActionMenu,
	PromptInputActionMenuContent,
	PromptInputActionMenuTrigger,
	PromptInputAttachments,
	PromptInputBody,
	PromptInputButton,
	PromptInputModelSelect,
	PromptInputModelSelectContent,
	PromptInputModelSelectItem,
	PromptInputModelSelectTrigger,
	PromptInputModelSelectValue,
	PromptInputSubmit,
	PromptInputTextarea,
	PromptInputToolbar,
	PromptInputTools,
} from "./ai-elements/prompt-input";
import { Response } from "./ai-elements/response";
import { ChatMessageSkeleton } from "./ChatSkeleton";
import { Button } from "./ui/button";
import { WaveformVisualizer } from "./WaveformVisualizer";

interface DocumentSource {
	document_id: string;
	filename: string;
	chunk_index: number;
	similarity_score: number;
	text_preview: string;
	s3_url: string;
	upload_timestamp: string;
}

interface ChatMessage {
	id: string;
	role: "user" | "assistant";
	content: string;
	sources?: DocumentSource[];
	metadata?: Record<string, unknown>;
	isGPTMode?: boolean;
	created_at: string;
	message_order: number;
}

interface ChatInterfaceProps {
	isLoading: boolean;
	setIsLoading: (loading: boolean) => void;
	onChatCreated?: (chatId: string) => void;
}

export type { DocumentSource, ChatMessage, ChatInterfaceProps };

export default function ChatInterface({
	isLoading,
	setIsLoading,
	onChatCreated,
}: ChatInterfaceProps) {
	const [input, setInput] = useState("");
	const [streamingContent, setStreamingContent] = useState("");
	const [streamingSources, setStreamingSources] = useState<DocumentSource[]>([]);
	const [webSearch, setWebSearch] = useState(false);
	const [model, setModel] = useState("gpt-4o-mini");
	const [isStreamingActive, setIsStreamingActive] = useState(false);
	const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
	const [editContent, setEditContent] = useState("");
	const navigate = useNavigate();

	const {
		isRecording,
		isProcessing,
		startRecording,
		stopRecording,
		clearResult,
		result,
		error: speechError,
	} = useSpeechToText();

	const models = [
		{ id: "gpt-5", name: "GPT-5" },
		{ id: "gpt-5-mini", name: "GPT-5-Mini" },
		{ id: "gpt-5-nano", name: "GPT-5-Nano" },
		{ id: "gpt-4o-mini", name: "GPT-4o Mini" },
		{ id: "gpt-4", name: "GPT-4" },
		{ id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo" },
	];

	const currentChatId = useChatStore((state) => state.currentChatId);
	const { data: currentChat, isLoading: chatLoading } = useChatSession(currentChatId);
	const createChatMutation = useCreateChatSession();
	const addMessageMutation = useAddMessage();
	const updateTitleMutation = useUpdateChatTitle();
	const editMessageMutation = useEditMessage();
	const queryClient = useQueryClient();
	const messages = currentChat?.messages || [];
	const status = isLoading ? "submitted" : "ready";
	const onSpeechResult = useEffectEvent(() => {
		if (result?.text) {
			setInput(result.text);
			clearResult();
		}
	});

	useEffect(() => {
		onSpeechResult();
	}, [result]);

	const handleAudioClick = useCallback(async () => {
		if (isRecording) {
			stopRecording();
		} else {
			await startRecording();
		}
	}, [isRecording, startRecording, stopRecording]);

	const CustomSubmitButton = useCallback(() => {
		const hasInput = input.trim().length > 0;
		const showAudioButton = !hasInput && !isLoading;

		if (showAudioButton) {
			let buttonClass =
				"h-8 w-8 rounded-full bg-foreground text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground";

			if (isRecording) {
				buttonClass = "h-8 w-8 rounded-full bg-red-500 text-white hover:bg-red-600";
			} else if (isProcessing) {
				buttonClass =
					"h-8 w-8 rounded-full bg-foreground text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground";
			}

			return (
				<Button
					className={buttonClass}
					size="icon"
					type="button"
					onClick={handleAudioClick}
					disabled={isProcessing}
				>
					{isProcessing ? (
						<Loader2Icon className="size-4 animate-spin" />
					) : (
						<WaveformVisualizer isActive={isRecording} className="text-current" />
					)}
				</Button>
			);
		}

		return <PromptInputSubmit disabled={!input && !status} status={status} />;
	}, [input, isLoading, handleAudioClick, isProcessing, isRecording, status]);

	const generateTitle = useCallback((message: string): string => {
		const cleaned = message.trim().replace(/\s+/g, " ");
		if (cleaned.length <= 30) return cleaned;
		const truncated = cleaned.substring(0, 30);
		const lastSpace = truncated.lastIndexOf(" ");
		return lastSpace > 15 ? `${truncated.substring(0, lastSpace)}...` : `${truncated}...`;
	}, []);

	const onUpdateTitle = useEffectEvent(() => {
		if (currentChat && currentChat.messages.length > 0 && !updateTitleMutation.isPending) {
			const firstUserMessage = currentChat.messages.find((msg) => msg.role === "user");
			if (firstUserMessage) {
				const expectedTitle = generateTitle(firstUserMessage.content);

				if (currentChat.title !== expectedTitle && currentChat.title === "New Chat") {
					updateTitleMutation.mutate({
						sessionId: currentChat.id,
						title: expectedTitle,
					});
				}
			}
		}
	});

	useEffect(() => {
		onUpdateTitle();
	}, [currentChat, updateTitleMutation.isPending]);

	const processStreaming = useCallback(
		async (query: string, chatId: string, useGPTSearch = false) => {
			setStreamingContent("");
			setStreamingSources([]);
			setIsLoading(true);
			setIsStreamingActive(true);

			try {
				const endpoint = useGPTSearch ? "/api/search" : "/api/query";
				const requestBody = useGPTSearch
					? { query, max_tokens: 1000, temperature: 0.1, stream: true }
					: {
							query,
							top_k: 5,
							max_tokens: 1000,
							temperature: 0.2,
							stream: true,
						};

				const response = await fetch(endpoint, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(requestBody),
				});

				if (!response.ok) {
					throw new Error(`HTTP error! status: ${response.status}`);
				}

				let accumulatedContent = "";
				let sources: DocumentSource[] = [];

				if (useGPTSearch) {
					const gptReader = response.body?.getReader();
					if (!gptReader) {
						throw new Error("No reader available for GPT stream");
					}

					for await (const event of parseSSEStream(gptReader)) {
						if (event.event === "content") {
							accumulatedContent += event.data.content;
							requestAnimationFrame(() => {
								setStreamingContent(accumulatedContent);
							});
						} else if (event.event === "complete") {
							break;
						} else if (event.event === "error") {
							throw new Error(event.data.error || "Unknown streaming error");
						}
					}
				} else {
					const reader = response.body?.getReader();
					if (!reader) {
						throw new Error("No reader available for SSE stream");
					}

					for await (const event of parseSSEStream(reader)) {
						if (event.event === "sources") {
							sources = event.data.map(
								(src: {
									document_id?: string;
									filename?: string;
									chunk_index?: number;
									similarity_score?: number;
									chunk_text?: string;
									text_preview?: string;
									s3_url?: string;
									upload_timestamp?: string;
								}) => ({
									document_id: src.document_id || "",
									filename: src.filename || "",
									chunk_index: src.chunk_index || 0,
									similarity_score: src.similarity_score || 0,
									text_preview: src.chunk_text || src.text_preview || "",
									s3_url: src.s3_url || "",
									upload_timestamp: src.upload_timestamp || "",
								}),
							);
							setStreamingSources(sources);
						} else if (event.event === "content") {
							accumulatedContent += event.data.content;
							requestAnimationFrame(() => {
								setStreamingContent(accumulatedContent);
							});
						} else if (event.event === "complete") {
							break;
						} else if (event.event === "error") {
							throw new Error(event.data.error || "Unknown streaming error");
						}
					}
				}

				const assistantMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
					id: `msg-${Date.now()}`,
					role: "assistant",
					content: accumulatedContent,
					sources: useGPTSearch ? [] : sources,
					isGPTMode: useGPTSearch,
				};

				await addMessageMutation.mutateAsync({
					sessionId: chatId,
					message: assistantMessage,
				});

				await queryClient.invalidateQueries({
					queryKey: chatKeys.session(chatId),
				});

				setStreamingContent("");
				setStreamingSources([]);
			} catch (error) {
				const errorMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
					id: `msg-${Date.now()}`,
					role: "assistant",
					content: "Sorry, I encountered an error processing your request.",
				};
				await addMessageMutation.mutateAsync({
					sessionId: chatId,
					message: errorMessage,
				});

				await queryClient.invalidateQueries({
					queryKey: chatKeys.session(chatId),
				});
			} finally {
				setIsLoading(false);
				setIsStreamingActive(false);
			}
		},
		[addMessageMutation, setIsLoading, queryClient],
	);

	const regenerate = useCallback(() => {
		const lastMessage = messages[messages.length - 1];
		if (lastMessage && lastMessage.role === "assistant" && messages.length > 1) {
			const userMessage = messages[messages.length - 2];
			if (userMessage.role === "user" && currentChatId) {
				processStreaming(userMessage.content, currentChatId, lastMessage.isGPTMode || false);
			}
		}
	}, [messages, currentChatId, processStreaming]);

	const startEditing = useCallback((messageId: string, content: string) => {
		setEditingMessageId(messageId);
		setEditContent(content);
	}, []);

	const cancelEditing = useCallback(() => {
		setEditingMessageId(null);
		setEditContent("");
	}, []);

	const saveEdit = useCallback(async () => {
		if (!currentChatId || !editingMessageId) return;

		try {
			await editMessageMutation.mutateAsync({
				sessionId: currentChatId,
				messageId: editingMessageId,
				content: editContent,
			});
			cancelEditing();
		} catch (error) {
		}
	}, [currentChatId, editingMessageId, editContent, editMessageMutation, cancelEditing]);

	const onAutoScroll = useEffectEvent(() => {
		if (streamingContent && isStreamingActive) {
			requestAnimationFrame(() => {
				const conversationElement = document.querySelector("[data-conversation]");
				if (conversationElement) {
					conversationElement.scrollTo({
						top: conversationElement.scrollHeight,
						behavior: "smooth",
					});
				}
			});
		}
	});

	useEffect(() => {
		onAutoScroll();
	}, [streamingContent, isStreamingActive]);

	const handleSubmit = useCallback(
		async (e: React.FormEvent) => {
			e.preventDefault();
			if (!input.trim() || isLoading) return;

			let chatId = currentChatId;

			if (!chatId) {
				try {
					chatId = await createChatMutation.mutateAsync("New Chat");
					navigate(`/chat/${chatId}`);
					onChatCreated?.(chatId);

					await new Promise((resolve) => setTimeout(resolve, 150));
				} catch (error) {
					return;
				}
			}

			if (!chatId) {
				return;
			}

			const isFirstMessage = !currentChat || currentChat.messages.length === 0;

			const userMessage: Omit<ChatMessage, "created_at" | "message_order"> = {
				id: `msg-${Date.now()}`,
				role: "user",
				content: input,
				isGPTMode: webSearch,
			};

			try {
				await addMessageMutation.mutateAsync({
					sessionId: chatId,
					message: userMessage,
				});

				await queryClient.invalidateQueries({
					queryKey: chatKeys.session(chatId),
				});

				if (isFirstMessage) {
					const title = generateTitle(input);
					await updateTitleMutation.mutateAsync({
						sessionId: chatId,
						title,
					});
				}

				await processStreaming(input, chatId, webSearch);

				setInput("");
			} catch (error) {

			}
		},
		[
			input,
			isLoading,
			currentChatId,
			currentChat,
			webSearch,
			createChatMutation,
			addMessageMutation,
			updateTitleMutation,
			generateTitle,
			processStreaming,
			navigate,
			onChatCreated,
			queryClient,
		],
	);

	return (
		<div className="flex flex-col h-full bg-background">
			<div className="flex-1 min-h-0 flex flex-col">
				<Conversation className="flex-1 min-h-0 overflow-hidden" data-conversation>
					<ConversationContent className="max-w-4xl mx-auto space-y-4 scrollbar-hide">
						{chatLoading ? (
							<ChatMessageSkeleton />
						) : messages.length === 0 ? (
							<div className="text-center py-12">
								<Bot size={48} className="mx-auto text-muted-foreground mb-4" />
								<h3 className="text-lg font-medium mb-2">Welcome to RAG Chat!</h3>
								<p className="text-muted-foreground max-w-md mx-auto">
									Upload your documents and start asking questions. Responses will stream in
									real-time as the AI generates them.
								</p>
							</div>
						) : (
							<>
								{messages.map((message) => {
									return (
										<div key={message.id}>
											<Fragment key={`${message.id}-content`}>
												{editingMessageId === message.id ? (
													<div className="w-full space-y-2 p-4">
														<textarea
															value={editContent}
															onChange={(e) => setEditContent(e.target.value)}
															className="w-full min-h-[100px] p-2 rounded border bg-background resize-y"
														/>
														<div className="flex gap-2">
															<Button size="sm" onClick={saveEdit}>
																<CheckIcon className="size-3 mr-1" />
																Save
															</Button>
															<Button size="sm" variant="outline" onClick={cancelEditing}>
																<XIcon className="size-3 mr-1" />
																Cancel
															</Button>
														</div>
													</div>
												) : (
													<Message
														from={message.role}
														messageId={message.id}
														content={message.content}
														onEdit={
															message.role === "user"
																? (id) => startEditing(id, message.content)
																: undefined
														}
														onRegenerate={
															message.role === "assistant" && message.id === messages.at(-1)?.id
																? () => regenerate()
																: undefined
														}
														sources={
															message.role === "assistant" &&
															message.sources &&
															(message.sources as DocumentSource[]).length > 0
																? (message.sources as DocumentSource[])
																: undefined
														}
													>
														<MessageContent>
															<Response>{message.content}</Response>
														</MessageContent>
													</Message>
												)}
											</Fragment>
										</div>
									);
								})}

								{isStreamingActive && streamingContent && (
									<div className="animate-in slide-in-from-bottom-2 duration-300">
										<Message
											from="assistant"
											messageId="streaming-temp"
											content={streamingContent}
											sources={streamingSources.length > 0 ? streamingSources : undefined}
										>
											<MessageContent>
												<Response isStreaming={isStreamingActive}>{streamingContent}</Response>
											</MessageContent>
										</Message>
									</div>
								)}

								{isLoading && !streamingContent && <Loader />}
							</>
						)}
					</ConversationContent>
					<ConversationScrollButton />
				</Conversation>

				<div className="p-0 flex-shrink-0">
					<div className="max-w-4xl mx-auto">
						{speechError && (
							<div className="mb-2 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-sm flex items-center gap-2">
								<XIcon className="size-4 shrink-0" />
								<span>{speechError}</span>
								<button
									onClick={() => clearResult()}
									className="ml-auto text-xs underline hover:no-underline"
									type="button"
								>
									Dismiss
								</button>
							</div>
						)}

						{isProcessing && (
							<div className="mb-2 p-3 rounded-lg bg-muted border border-border text-sm flex items-center gap-2">
								<Loader2Icon className="size-4 animate-spin shrink-0" />
								<span>Transcribing audio...</span>
							</div>
						)}

						<PromptInput onSubmit={handleSubmit} className="mt-4">
							<PromptInputBody>
								<PromptInputAttachments></PromptInputAttachments>
								<PromptInputTextarea onChange={(e) => setInput(e.target.value)} value={input} />
							</PromptInputBody>
							<PromptInputToolbar>
								<PromptInputTools>
									<PromptInputActionMenu>
										<PromptInputActionMenuTrigger />
										<PromptInputActionMenuContent>
											<PromptInputActionAddAttachments />
										</PromptInputActionMenuContent>
									</PromptInputActionMenu>
									<PromptInputButton
										variant={webSearch ? "default" : "ghost"}
										onClick={() => setWebSearch(!webSearch)}
									>
										<GlobeIcon size={16} />
										<span>Search</span>
									</PromptInputButton>
									<PromptInputModelSelect
										onValueChange={(value) => {
											setModel(value);
										}}
										value={model}
									>
										<PromptInputModelSelectTrigger>
											<PromptInputModelSelectValue />
										</PromptInputModelSelectTrigger>
										<PromptInputModelSelectContent>
											{models.map((model) => (
												<PromptInputModelSelectItem key={model.id} value={model.id}>
													{model.name}
												</PromptInputModelSelectItem>
											))}
										</PromptInputModelSelectContent>
									</PromptInputModelSelect>
								</PromptInputTools>
								<CustomSubmitButton />
							</PromptInputToolbar>
						</PromptInput>
					</div>
				</div>
			</div>
		</div>
	);
}
