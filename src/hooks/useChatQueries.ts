import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type ChatMessage, type ChatSession, chatService } from "../services/chatService";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";

export const chatKeys = {
	all: ["chats"] as const,
	sessions: () => [...chatKeys.all, "sessions"] as const,
	session: (id: string) => [...chatKeys.sessions(), id] as const,
	messages: (sessionId: string) => [...chatKeys.session(sessionId), "messages"] as const,
};

export function useChatSessions() {
	const { token, user } = useAuthStore();
	const localChats = useChatStore((state) => state.localChats);
	const hasHydrated = useChatStore((state) => state._hasHydrated);

	return useQuery({
		queryKey: chatKeys.sessions(),
		queryFn: async () => {
			if (!token || !user) {
				return [...localChats];
			}
			return await chatService.getAllSessions(token);
		},
		enabled: hasHydrated && (!!token || localChats.length > 0),
		staleTime: 5 * 60 * 1000, 
		retry: false,
		select: (data) => {
			return [...data].sort(
				(a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime(),
			);
		},
	});
}

export function useChatSession(sessionId: string | null) {
	const { token, user } = useAuthStore();
	const _localChats = useChatStore((state) => state.localChats);

	return useQuery({
		queryKey: chatKeys.session(sessionId || ""),
		queryFn: async () => {
			if (!sessionId) return null;

			const isLocalChat = sessionId.startsWith("local-");

			if (!token || !user) {
				const currentLocalChats = useChatStore.getState().localChats;
				const foundChat = currentLocalChats.find((chat) => chat.id === sessionId) || null;
				return foundChat;
			}

			if (isLocalChat) {
				const currentLocalChats = useChatStore.getState().localChats;
				const foundChat = currentLocalChats.find((chat) => chat.id === sessionId) || null;
				return foundChat;
			}

			return await chatService.getSession(sessionId, token);
		},
		enabled: !!sessionId,
		staleTime: 1000,
		gcTime: 5 * 60 * 1000,
		retry: 1,
		retryDelay: 1000,
		refetchOnWindowFocus: false,
	});
}

export function useCreateChatSession() {
	const queryClient = useQueryClient();
	const { token, user } = useAuthStore();
	const { createNewChat } = useChatStore();

	return useMutation({
		mutationFn: async (title?: string) => {
			if (!token || !user) {
				const chatId = await createNewChat();
				await new Promise((resolve) => setTimeout(resolve, 50));
				return chatId;
			}
			const session = await chatService.createSession({ title: title || "New Chat" }, token);
			return session.id;
		},
		onSuccess: (chatId) => {
			queryClient.invalidateQueries({ queryKey: chatKeys.sessions() });

			if (token && user) {
				queryClient.invalidateQueries({ queryKey: chatKeys.session(chatId) });
			}
		},
	});
}

export function useAddMessage() {
	const queryClient = useQueryClient();
	const { token, user } = useAuthStore();
	const { addMessageToChat } = useChatStore();

	return useMutation({
		mutationFn: async ({
			sessionId,
			message,
		}: {
			sessionId: string;
			message: Omit<ChatMessage, "id" | "created_at" | "message_order">;
		}) => {
			const isLocalChat = sessionId.startsWith("local-");

			if (!token || !user || isLocalChat) {
				await addMessageToChat(sessionId, message);
				return;
			}

			return await chatService.addMessage(
				{
					session_id: sessionId,
					role: message.role,
					content: message.content,
					sources: message.sources,
					metadata: message.metadata,
					is_gpt_mode: message.isGPTMode,
				},
				token,
			);
		},
		onMutate: async ({ sessionId, message }) => {
			await queryClient.cancelQueries({
				queryKey: chatKeys.session(sessionId),
			});

			const previousChat = queryClient.getQueryData<ChatSession>(chatKeys.session(sessionId));

			if (previousChat) {
				const optimisticMessage: ChatMessage = {
					id: `temp-${Date.now()}`,
					role: message.role,
					content: message.content,
					sources: message.sources,
					metadata: message.metadata,
					isGPTMode: message.isGPTMode,
					created_at: new Date().toISOString(),
					message_order: previousChat.messages.length,
				};

				queryClient.setQueryData<ChatSession>(chatKeys.session(sessionId), {
					...previousChat,
					messages: [...previousChat.messages, optimisticMessage],
					updated_at: new Date().toISOString(),
				});
			}
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({ queryKey: chatKeys.sessions() });
			queryClient.invalidateQueries({
				queryKey: chatKeys.session(variables.sessionId),
			});
		},
	});
}

export function useUpdateChatTitle() {
	const queryClient = useQueryClient();
	const { token, user } = useAuthStore();
	const { updateChatTitle } = useChatStore();

	return useMutation({
		mutationFn: async ({ sessionId, title }: { sessionId: string; title: string }) => {
			const isLocalChat = sessionId.startsWith("local-");

			if (!token || !user || isLocalChat) {
				await updateChatTitle(sessionId, title);
				return;
			}

			return await chatService.updateSession(sessionId, { title }, token);
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({
				queryKey: chatKeys.sessions(),
				refetchType: "none",
			});

			queryClient.setQueryData(
				chatKeys.session(variables.sessionId),
				(oldData: ChatSession | null | undefined) => {
					if (oldData) {
						return {
							...oldData,
							title: variables.title,
							updated_at: new Date().toISOString(),
						};
					}
					return oldData;
				},
			);
		},
	});
}

export function useDeleteChatSession() {
	const queryClient = useQueryClient();
	const { token, user } = useAuthStore();
	const { deleteChat } = useChatStore();

	return useMutation({
		mutationFn: async (sessionId: string) => {
			const isLocalChat = sessionId.startsWith("local-");

			if (!token || !user || isLocalChat) {
				await deleteChat(sessionId);
				return;
			}

			return await chatService.deleteSession(sessionId, token);
		},
		onSuccess: (_, sessionId) => {
			queryClient.removeQueries({ queryKey: chatKeys.session(sessionId) });
			queryClient.invalidateQueries({ queryKey: chatKeys.sessions() });
		},
	});
}

export function useUpdateMessage() {
	const queryClient = useQueryClient();
	const { token, user } = useAuthStore();
	const { updateMessageInChat } = useChatStore();

	return useMutation({
		mutationFn: async ({
			sessionId,
			messageId,
			content,
		}: {
			sessionId: string;
			messageId: string;
			content: string;
		}) => {
			const isLocalChat = sessionId.startsWith("local-");

			if (!token || !user || isLocalChat) {
				updateMessageInChat(sessionId, messageId, content);
				return;
			}

			updateMessageInChat(sessionId, messageId, content);
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({
				queryKey: chatKeys.session(variables.sessionId),
			});
		},
	});
}

export function useEditMessage() {
	const queryClient = useQueryClient();
	const { token, user } = useAuthStore();
	const { updateMessageInChat } = useChatStore();

	return useMutation({
		mutationFn: async ({
			sessionId,
			messageId,
			content,
		}: {
			sessionId: string;
			messageId: string;
			content: string;
		}) => {
			const isLocalChat = sessionId.startsWith("local-");

			if (!token || !user || isLocalChat) {
				updateMessageInChat(sessionId, messageId, content);
				return;
			}

			updateMessageInChat(sessionId, messageId, content);
		},
		onMutate: async ({ sessionId, messageId, content }) => {
			await queryClient.cancelQueries({
				queryKey: chatKeys.session(sessionId),
			});

			const previousChat = queryClient.getQueryData<ChatSession>(chatKeys.session(sessionId));

			if (previousChat) {
				const updatedMessages = previousChat.messages.map((msg) =>
					msg.id === messageId ? { ...msg, content } : msg,
				);

				queryClient.setQueryData<ChatSession>(chatKeys.session(sessionId), {
					...previousChat,
					messages: updatedMessages,
					updated_at: new Date().toISOString(),
				});
			}
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({
				queryKey: chatKeys.session(variables.sessionId),
			});
		},
	});
}

// Delete message
export function useDeleteMessage() {
	const queryClient = useQueryClient();
	const _useChatStore = () => import("../stores/chatStore").then((m) => m.useChatStore);

	return useMutation({
		mutationFn: async ({ sessionId, messageId }: { sessionId: string; messageId: string }) => {
			return { sessionId, messageId };
		},
		onMutate: async ({ sessionId, messageId }) => {
			await queryClient.cancelQueries({
				queryKey: chatKeys.session(sessionId),
			});

			const previousChat = queryClient.getQueryData<ChatSession>(chatKeys.session(sessionId));

			if (previousChat) {
				const updatedMessages = previousChat.messages.filter((msg) => msg.id !== messageId);

				queryClient.setQueryData<ChatSession>(chatKeys.session(sessionId), {
					...previousChat,
					messages: updatedMessages,
					updated_at: new Date().toISOString(),
				});
			}
		},
		onSuccess: (_, variables) => {
			queryClient.invalidateQueries({
				queryKey: chatKeys.session(variables.sessionId),
			});
		},
	});
}
