import { create } from "zustand";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { type ChatMessage, type ChatSession, chatService } from "../services/chatService";
import { useAuthStore } from "./authStore";

if (typeof window !== "undefined" && import.meta.env.DEV) {
	import("../utils/debugStorage").then(({ debugChatStorage }) => {
		setTimeout(debugChatStorage, 1000);
	});
}

interface ChatState {
	chats: ChatSession[];
	localChats: ChatSession[];
	currentChatId: string | null;
	loading: boolean;
	error: string | null;
	_hasHydrated: boolean;
	allChats: ChatSession[];
	currentChat: ChatSession | null;

	setCurrentChatId: (chatId: string | null) => void;
	setLoading: (loading: boolean) => void;
	setError: (error: string | null) => void;
	createNewChat: () => Promise<string>;
	deleteChat: (chatId: string) => Promise<void>;
	addMessageToChat: (
		chatId: string,
		message: Omit<ChatMessage, "id" | "created_at" | "message_order">,
	) => Promise<void>;
	updateMessageInChat: (chatId: string, messageId: string, content: string) => void;
	updateChatTitle: (chatId: string, title: string) => Promise<void>;
	refreshChats: () => Promise<void>;
	switchToChat: (chatId: string) => void;

	loadLocalChats: () => void;
	saveLocalChats: (chats: ChatSession[]) => void;
	generateConversationTitle: (message: string) => string;
	initializeStore: () => void;
	getAllChats: () => ChatSession[];

	clearServerChats: () => void;
	clearLocalChats: () => void;
}

export const useChatStore = create<ChatState>()(
	devtools(
		persist(
			immer((set, get) => ({
				chats: [],
				localChats: [],
				currentChatId: null,
				loading: false,
				error: null,
				_hasHydrated: false,

				get allChats() {
					const state = get();
					if (!state || !state._hasHydrated) {
						return [];
					}
					const { user } = useAuthStore.getState();
					const result = user ? state?.chats || [] : state?.localChats || [];
					return result;
				},

				get currentChat() {
					const state = get();
					if (!state || !state._hasHydrated) {
						return null;
					}
					const { user } = useAuthStore.getState();
					const allChats = user ? state?.chats || [] : state?.localChats || [];
					return allChats.find((chat) => chat.id === state?.currentChatId) || null;
				},

				setCurrentChatId: (chatId) =>
					set((state) => {
						state.currentChatId = chatId;
					}),

				setLoading: (loading) =>
					set((state) => {
						state.loading = loading;
					}),

				setError: (error) =>
					set((state) => {
						state.error = error;
					}),

				generateConversationTitle: (message: string): string => {
					const cleaned = message.trim().replace(/\s+/g, " ");
					if (cleaned.length <= 30) {
						return cleaned;
					}

					const truncated = cleaned.substring(0, 30);
					const lastSpace = truncated.lastIndexOf(" ");

					if (lastSpace > 15) {
						return `${truncated.substring(0, lastSpace)}...`;
					}

					return `${truncated}...`;
				},

				initializeStore: () => {
					const state = get();
					if (!state._hasHydrated) {
						set((draft) => {
							draft._hasHydrated = true;

							const { token, user } = useAuthStore.getState();
							if (
								(!token || !user) &&
								draft.currentChatId &&
								!draft.currentChatId.startsWith("local-")
							) {
								draft.currentChatId = null;
							}
						});
					}
				},

				loadLocalChats: () => {},

				saveLocalChats: (chats: ChatSession[]) => {
					set((state) => {
						state.localChats = chats;
					});
				},

				switchToChat: (chatId: string) => {
					set((state) => {
						state.currentChatId = chatId;
					});
				},

				createNewChat: async (): Promise<string> => {
					const { token, user } = useAuthStore.getState();

					if (!token || !user) {
						const newLocalChat: ChatSession = {
							id: `local-${Date.now()}`,
							title: "New Chat",
							created_at: new Date().toISOString(),
							updated_at: new Date().toISOString(),
							messages: [],
						};

						set((state) => {
							state.localChats = [newLocalChat, ...state.localChats];
							state.currentChatId = newLocalChat.id;
						});

						return newLocalChat.id;
					}

					set((state) => {
						state.loading = true;
						state.error = null;
					});

					try {
						const newSession = await chatService.createSession({ title: "New Chat" }, token);

						set((state) => {
							state.chats = [newSession, ...state.chats];
							state.currentChatId = newSession.id;
							state.loading = false;
						});

						return newSession.id;
					} catch (err) {
						const errorMsg = err instanceof Error ? err.message : "Failed to create chat";
						set((state) => {
							state.error = errorMsg;
							state.loading = false;
						});
						throw new Error(errorMsg);
					}
				},

				deleteChat: async (chatId: string): Promise<void> => {
					const { token, user } = useAuthStore.getState();
					const isLocalChat = chatId.startsWith("local-");
					if (!token || !user || isLocalChat) {
						set((state) => {
							state.localChats = state.localChats.filter((chat) => chat.id !== chatId);

							if (state.currentChatId === chatId) {
								state.currentChatId = state.localChats.length > 0 ? state.localChats[0].id : null;
							}
						});
						return;
					}

					set((state) => {
						state.loading = true;
						state.error = null;
					});

					try {
						await chatService.deleteSession(chatId, token);

						set((state) => {
							state.chats = state.chats.filter((chat) => chat.id !== chatId);

							if (state.currentChatId === chatId) {
								const remainingChats = state.chats.filter((chat) => chat.id !== chatId);
								state.currentChatId = remainingChats.length > 0 ? remainingChats[0].id : null;
							}
							state.loading = false;
						});
					} catch (err) {
						const errorMsg = err instanceof Error ? err.message : "Failed to delete chat";
						set((state) => {
							state.error = errorMsg;
							state.loading = false;
						});
						throw new Error(errorMsg);
					}
				},

				addMessageToChat: async (
					chatId: string,
					message: Omit<ChatMessage, "id" | "created_at" | "message_order">,
				): Promise<void> => {
					const { token, user } = useAuthStore.getState();
					const isLocalChat = chatId.startsWith("local-");

					if (!token || !user || isLocalChat) {
						const localMessage: ChatMessage = {
							id: `msg-${Date.now()}`,
							role: message.role,
							content: message.content,
							sources: message.sources,
							metadata: message.metadata,
							isGPTMode: message.isGPTMode,
							created_at: new Date().toISOString(),
							message_order: 0,
						};

						set((state) => {
							let chatIndex = state.localChats.findIndex((chat) => chat.id === chatId);

							if (chatIndex === -1) {
								const newChat: ChatSession = {
									id: chatId,
									title: "New Chat",
									created_at: new Date().toISOString(),
									updated_at: new Date().toISOString(),
									messages: [],
								};

								state.localChats = [newChat, ...state.localChats];

								chatIndex = 0;
							}

							const chat = state.localChats[chatIndex];
							const maxOrder = Math.max(0, ...chat.messages.map((m) => m.message_order));
							localMessage.message_order = maxOrder + 1;

							let newTitle = chat.title;
							if (
								message.role === "user" &&
								chat.messages.length === 0 &&
								chat.title === "New Chat"
							) {
								newTitle = get().generateConversationTitle(message.content);
							}

							state.localChats[chatIndex] = {
								...chat,
								title: newTitle,
								messages: [...chat.messages, localMessage],
								updated_at: new Date().toISOString(),
							};
						});

						return;
					}

					set((state) => {
						state.error = null;
					});

					try {
						const savedMessage = await chatService.addMessage(
							{
								session_id: chatId,
								role: message.role,
								content: message.content,
								sources: message.sources,
								metadata: message.metadata,
								is_gpt_mode: message.isGPTMode,
							},
							token,
						);

						set((state) => {
							const chatIndex = state.chats.findIndex((chat) => chat.id === chatId);
							if (chatIndex === -1) return;

							const chat = state.chats[chatIndex];

							let shouldUpdateTitle = false;
							let newTitle = "";

							if (
								message.role === "user" &&
								chat.messages.length === 0 &&
								chat.title === "New Chat"
							) {
								shouldUpdateTitle = true;
								newTitle = get().generateConversationTitle(message.content);
							}

							state.chats[chatIndex] = {
								...chat,
								title: shouldUpdateTitle ? newTitle : chat.title,
								messages: [...chat.messages, savedMessage],
								updated_at: new Date().toISOString(),
							};
						});

						if (message.role === "user") {
							const currentChat = get().chats.find((chat) => chat.id === chatId);
							if (
								currentChat &&
								currentChat.messages.length === 1 &&
								currentChat.title === "New Chat"
							) {
								try {
									const newTitle = get().generateConversationTitle(message.content);
									await chatService.updateSession(chatId, { title: newTitle }, token);
								} catch (titleError) {
									// Silent fail
								}
							}
						}
					} catch (err) {
						const errorMsg = err instanceof Error ? err.message : "Failed to add message";
						set((state) => {
							state.error = errorMsg;
						});
						throw new Error(errorMsg);
					}
				},

				updateMessageInChat: (chatId: string, messageId: string, content: string) => {
					const { token, user } = useAuthStore.getState();
					const isLocalChat = chatId.startsWith("local-");
					set((state) => {
						if (!token || !user || isLocalChat) {
							const chatIndex = state.localChats.findIndex((chat) => chat.id === chatId);
							if (chatIndex === -1) return;

							const chat = state.localChats[chatIndex];
							const messageIndex = chat.messages.findIndex((msg) => msg.id === messageId);
							if (messageIndex === -1) return;

							state.localChats[chatIndex].messages[messageIndex].content = content;
							state.localChats[chatIndex].updated_at = new Date().toISOString();
						} else {
							const chatIndex = state.chats.findIndex((chat) => chat.id === chatId);
							if (chatIndex === -1) return;

							const chat = state.chats[chatIndex];
							const messageIndex = chat.messages.findIndex((msg) => msg.id === messageId);
							if (messageIndex === -1) return;

							state.chats[chatIndex].messages[messageIndex].content = content;
							state.chats[chatIndex].updated_at = new Date().toISOString();
						}
					});
				},

				updateChatTitle: async (chatId: string, title: string): Promise<void> => {
					const { token, user } = useAuthStore.getState();
					const isLocalChat = chatId.startsWith("local-");
					if (!token || !user || isLocalChat) {
						set((state) => {
							const chatIndex = state.localChats.findIndex((chat) => chat.id === chatId);
							if (chatIndex !== -1) {
								state.localChats[chatIndex].title = title;
								state.localChats[chatIndex].updated_at = new Date().toISOString();
							}
						});
						return;
					}

					set((state) => {
						state.error = null;
					});

					try {
						await chatService.updateSession(chatId, { title }, token);

						set((state) => {
							const chatIndex = state.chats.findIndex((chat) => chat.id === chatId);
							if (chatIndex !== -1) {
								state.chats[chatIndex].title = title;
								state.chats[chatIndex].updated_at = new Date().toISOString();
							}
						});
					} catch (err) {
						const errorMsg = err instanceof Error ? err.message : "Failed to update chat title";
						set((state) => {
							state.error = errorMsg;
						});
						throw new Error(errorMsg);
					}
				},
				refreshChats: async (): Promise<void> => {
					const { token, user } = useAuthStore.getState();
					if (!token || !user) {
						get().loadLocalChats();
						return;
					}

					set((state) => {
						state.loading = true;
						state.error = null;
					});

					try {
						const sessions = await chatService.getAllSessions(token);

						set((state) => {
							state.chats = sessions;
							state.loading = false;

							if (!state.currentChatId && sessions.length > 0) {
								state.currentChatId = sessions[0].id;
							}
						});
					} catch (err) {
						set((state) => {
							state.error = null;
							state.loading = false;
						});
					}
				},

				clearServerChats: () =>
					set((state) => {
						state.chats = [];
						state.currentChatId = null;
					}),

				clearLocalChats: () =>
					set((state) => {
						state.localChats = [];
						state.currentChatId = null;
					}),

				getAllChats: () => {
					const state = get();
					if (!state || !state._hasHydrated) {
						return [];
					}
					const { user } = useAuthStore.getState();
					return user ? state?.chats || [] : state?.localChats || [];
				},
			})),
			{
				name: "chat-storage",
				storage: createJSONStorage(() => localStorage),
				partialize: (state) => ({
					localChats: state.localChats,
					currentChatId: state.currentChatId,
				}),
				onRehydrateStorage: () => (state) => {
					if (typeof window !== "undefined") {
						const oldChatsData = localStorage.getItem("rag-chat-sessions");
						if (oldChatsData && (!state || !state.localChats || state.localChats.length === 0)) {
							try {
								const oldChats: unknown = JSON.parse(oldChatsData);

								if (Array.isArray(oldChats) && oldChats.length > 0) {
									const isOldChat = (
										chat: unknown,
									): chat is {
										id: string;
										title?: string;
										createdAt?: string;
										updatedAt?: string;
										messages?: Array<{
											id: string;
											role: "user" | "assistant";
											content: string;
											sources?: unknown[];
											metadata?: unknown;
											isGPTMode?: boolean;
											created_at?: string;
											message_order?: number;
										}>;
									} => {
										return (
											typeof chat === "object" &&
											chat !== null &&
											"id" in chat &&
											typeof chat.id === "string"
										);
									};

									const migratedChats: ChatSession[] = oldChats
										.filter(isOldChat)
										.map((oldChat) => ({
											id: oldChat.id,
											title: oldChat.title || "Migrated Chat",
											created_at: oldChat.createdAt || new Date().toISOString(),
											updated_at: oldChat.updatedAt || new Date().toISOString(),
											messages: (oldChat.messages || []).map((msg) => ({
												id: msg.id,
												role: msg.role,
												content: msg.content,
												sources: msg.sources,
												metadata: msg.metadata,
												isGPTMode: msg.isGPTMode,
												created_at: msg.created_at || new Date().toISOString(),
												message_order: msg.message_order || 0,
											})),
										}));

									if (state) {
										state.localChats = migratedChats;
										state.currentChatId = migratedChats[0]?.id || null;
									}

									localStorage.removeItem("rag-chat-sessions");
								}
							} catch (error) {
								console.error("❌ Migration failed:", error);
							}
						}
					}

					if (state) {
						state._hasHydrated = true;
					}
				},
			},
		),
		{
			name: "chat-store",
		},
	),
);
