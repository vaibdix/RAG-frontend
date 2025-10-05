import type { ChatSession } from "../services/chatService";

export function exportChatAsJSON(chat: ChatSession) {
	const dataStr = JSON.stringify(chat, null, 2);
	const dataBlob = new Blob([dataStr], { type: "application/json" });
	const url = URL.createObjectURL(dataBlob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `chat-${chat.title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${Date.now()}.json`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export function exportChatAsMarkdown(chat: ChatSession) {
	let markdown = `# ${chat.title}\n\n`;
	markdown += `**Created:** ${new Date(chat.created_at).toLocaleString()}\n`;
	markdown += `**Last Updated:** ${new Date(chat.updated_at).toLocaleString()}\n\n`;
	markdown += `---\n\n`;

	for (const message of chat.messages) {
		const role = message.role === "user" ? "You" : "Assistant";
		markdown += `## ${role}\n\n`;
		markdown += `${message.content}\n\n`;

		if (message.sources && message.sources.length > 0) {
			markdown += `**Sources:**\n\n`;
			for (const source of message.sources) {
				markdown += `- ${source.filename} (Score: ${(source.similarity_score * 100).toFixed(1)}%)\n`;
			}
			markdown += `\n`;
		}

		markdown += `---\n\n`;
	}

	const dataBlob = new Blob([markdown], { type: "text/markdown" });
	const url = URL.createObjectURL(dataBlob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `chat-${chat.title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${Date.now()}.md`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}

export function exportChatAsText(chat: ChatSession) {
	let text = `${chat.title}\n`;
	text += `${"=".repeat(chat.title.length)}\n\n`;
	text += `Created: ${new Date(chat.created_at).toLocaleString()}\n`;
	text += `Last Updated: ${new Date(chat.updated_at).toLocaleString()}\n\n`;
	text += `${"-".repeat(60)}\n\n`;

	for (const message of chat.messages) {
		const role = message.role === "user" ? "You" : "Assistant";
		text += `${role}:\n`;
		text += `${message.content}\n`;

		if (message.sources && message.sources.length > 0) {
			text += `\nSources:\n`;
			for (const source of message.sources) {
				text += `  - ${source.filename} (Score: ${(source.similarity_score * 100).toFixed(1)}%)\n`;
			}
		}

		text += `\n${"-".repeat(60)}\n\n`;
	}

	const dataBlob = new Blob([text], { type: "text/plain" });
	const url = URL.createObjectURL(dataBlob);
	const link = document.createElement("a");
	link.href = url;
	link.download = `chat-${chat.title.replace(/[^a-z0-9]/gi, "-").toLowerCase()}-${Date.now()}.txt`;
	document.body.appendChild(link);
	link.click();
	document.body.removeChild(link);
	URL.revokeObjectURL(url);
}
