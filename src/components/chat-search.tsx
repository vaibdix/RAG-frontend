import { Bot, Clock, MessageSquare, User } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import {
	CommandDialog,
	CommandEmpty,
	CommandGroup,
	CommandInput,
	CommandItem,
	CommandList,
} from "./ui/command";
import { DialogTitle } from "./ui/dialog";
import { useViewTransitionNavigate } from "./ViewTransitionLink";

interface ChatSearchProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

interface SearchableItem {
	type: "chat" | "message";
	id: string;
	chatId: string;
	title: string;
	content: string;
	preview: string;
	timestamp: string;
	messageId?: string;
	role?: "user" | "assistant";
}

export function ChatSearch({ open, onOpenChange }: ChatSearchProps) {
	const navigate = useViewTransitionNavigate();
	const [searchQuery, setSearchQuery] = useState("");
	const deferredQuery = useDeferredValue(searchQuery);

	const hasHydrated = useChatStore((state) => state._hasHydrated);
	const localChats = useChatStore((state) => state.localChats);
	const serverChats = useChatStore((state) => state.chats);

	const { user } = useAuthStore();

	const chats = hasHydrated ? (user ? serverChats || [] : localChats || []) : [];

	const handleSelect = (item: SearchableItem) => {
		onOpenChange(false);

		if (item.type === "chat") {
			navigate(`/chat/${item.chatId}`);
		} else if (item.type === "message") {
			navigate(`/chat/${item.chatId}#message-${item.messageId}`);

			setTimeout(() => {
				const element = document.getElementById(`message-${item.messageId}`);
				if (element) {
					element.scrollIntoView({ behavior: "smooth", block: "center" });
					element.classList.add("bg-yellow-100", "dark:bg-yellow-900/30");
					setTimeout(() => {
						element.classList.remove("bg-yellow-100", "dark:bg-yellow-900/30");
					}, 2000);
				}
			}, 100);
		}
	};

	const createSearchableItems = useMemo((): SearchableItem[] => {
		if (!hasHydrated || !chats || chats.length === 0) return [];

		const items: SearchableItem[] = [];

		for (const chat of chats) {
			const messages = chat.messages || [];
			const chatPreview =
				messages.length > 0
					? `${messages[messages.length - 1].content.substring(0, 100)}...`
					: "No messages yet";

			items.push({
				type: "chat",
				id: `chat-${chat.id}`,
				chatId: chat.id,
				title: chat.title,
				content: chat.title,
				preview: chatPreview,
				timestamp: chat.updated_at,
			});

			for (const message of messages) {
				if (!message.content) continue;

				const preview =
					message.content.length > 100
						? `${message.content.substring(0, 100)}...`
						: message.content;

				items.push({
					type: "message",
					id: `message-${message.id}`,
					chatId: chat.id,
					messageId: message.id,
					title: chat.title,
					content: message.content,
					preview,
					timestamp: message.created_at,
					role: message.role,
				});
			}
		}

		return items;
	}, [hasHydrated, chats]);

	const filteredItems = useMemo(() => {
		if (!deferredQuery.trim()) return createSearchableItems;

		const query = deferredQuery.toLowerCase();
		return createSearchableItems.filter(
			(item) =>
				item.title.toLowerCase().includes(query) ||
				item.content.toLowerCase().includes(query) ||
				item.preview.toLowerCase().includes(query),
		);
	}, [createSearchableItems, deferredQuery]);

	const formatDate = (dateString: string) => {
		const date = new Date(dateString);
		const now = new Date();
		const diffMs = now.getTime() - date.getTime();
		const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

		if (diffDays === 0) {
			return "Today";
		} else if (diffDays === 1) {
			return "Yesterday";
		} else if (diffDays < 7) {
			return `${diffDays} days ago`;
		} else {
			return date.toLocaleDateString();
		}
	};

	const groupedItems = useMemo(() => {
		const groups = {
			chats: [] as SearchableItem[],
			messages: [] as SearchableItem[],
		};

		for (const item of filteredItems) {
			if (item.type === "chat") {
				groups.chats.push(item);
			} else {
				groups.messages.push(item);
			}
		}

		groups.chats.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
		groups.messages.sort(
			(a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
		);

		return groups;
	}, [filteredItems]);

	return (
		<CommandDialog open={open} onOpenChange={onOpenChange}>
			<DialogTitle className="sr-only">Search Chats and Messages</DialogTitle>
			<CommandInput
				placeholder="Search chats and messages..."
				value={searchQuery}
				onValueChange={setSearchQuery}
			/>
			<CommandList>
				<CommandEmpty>{!hasHydrated ? "Loading..." : "No results found."}</CommandEmpty>

				{hasHydrated && groupedItems.chats.length > 0 && (
					<CommandGroup heading="Chats">
						{groupedItems.chats.slice(0, 5).map((item) => (
							<CommandItem
								key={item.id}
								value={item.id}
								onSelect={() => handleSelect(item)}
								className="flex items-start gap-3 p-3 cursor-pointer"
							>
								<MessageSquare className="h-4 w-4 mt-0.5 shrink-0" />
								<div className="flex-1 min-w-0">
									<div className="font-medium text-sm truncate">{item.title}</div>
									<div className="text-xs text-muted-foreground truncate">{item.preview}</div>
								</div>
								<div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
									<Clock className="h-3 w-3" />
									{formatDate(item.timestamp)}
								</div>
							</CommandItem>
						))}
					</CommandGroup>
				)}

				{hasHydrated && groupedItems.messages.length > 0 && (
					<CommandGroup heading="Messages">
						{groupedItems.messages.slice(0, 10).map((item) => (
							<CommandItem
								key={item.id}
								value={item.id}
								onSelect={() => handleSelect(item)}
								className="flex items-start gap-3 p-3 cursor-pointer"
							>
								{item.role === "user" ? (
									<User className="h-4 w-4 mt-0.5 shrink-0" />
								) : (
									<Bot className="h-4 w-4 mt-0.5 shrink-0" />
								)}
								<div className="flex-1 min-w-0">
									<div className="flex items-center gap-2 mb-1">
										<span className="font-medium text-xs text-muted-foreground">{item.title}</span>
										<span className="text-xs text-muted-foreground">
											{item.role === "user" ? "You" : "Assistant"}
										</span>
									</div>
									<div className="text-sm truncate">{item.preview}</div>
								</div>
								<div className="flex items-center gap-1 text-xs text-muted-foreground shrink-0">
									<Clock className="h-3 w-3" />
									{formatDate(item.timestamp)}
								</div>
							</CommandItem>
						))}
					</CommandGroup>
				)}
			</CommandList>
		</CommandDialog>
	);
}
