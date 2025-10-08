export function debugChatStorage() {
	if (typeof window === "undefined") {
		return;
	}
	const rawStorage = localStorage.getItem("chat-storage");

	if (rawStorage) {
		try {
			const parsed = JSON.parse(rawStorage);
			if (parsed.state) {
			}
		} catch (e) {
			console.error("Failed to parse chat storage:", e);
		}
	}
}
if (typeof window !== "undefined" && import.meta.env.DEV) {
	debugChatStorage();
}
