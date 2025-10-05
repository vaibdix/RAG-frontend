import { DownloadIcon, FileIcon, FileJsonIcon, FileTextIcon } from "lucide-react";
import { exportChatAsJSON, exportChatAsMarkdown, exportChatAsText } from "../utils/exportChat";
import { Button } from "./ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu";

interface ChatMessage {
	id: string;
	role: "user" | "assistant";
	content: string;
	sources?: unknown[];
	metadata?: unknown;
	isGPTMode?: boolean;
	created_at: string;
	message_order: number;
}

interface ExportChatMenuProps {
	chat: {
		id: string;
		title: string;
		messages: ChatMessage[];
	};
}

export function ExportChatMenu({ chat }: ExportChatMenuProps) {
	if (!chat || !chat.messages?.length) return null;

	return (
		<div className="flex justify-end p-2 border-b">
			<DropdownMenu>
				<DropdownMenuTrigger asChild>
					<Button variant="ghost" size="sm">
						<DownloadIcon className="size-4 mr-2" />
						Export Chat
					</Button>
				</DropdownMenuTrigger>
				<DropdownMenuContent align="end">
					<DropdownMenuItem onClick={() => exportChatAsMarkdown(chat)}>
						<FileTextIcon className="size-4 mr-2" />
						Export as Markdown
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => exportChatAsJSON(chat)}>
						<FileJsonIcon className="size-4 mr-2" />
						Export as JSON
					</DropdownMenuItem>
					<DropdownMenuItem onClick={() => exportChatAsText(chat)}>
						<FileIcon className="size-4 mr-2" />
						Export as Text
					</DropdownMenuItem>
				</DropdownMenuContent>
			</DropdownMenu>
		</div>
	);
}
