import { useEffect } from "react";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import { useDocumentStore } from "../stores/documentStore";

export function StoreInitializer() {
	const checkAuth = useAuthStore((state) => state.checkAuth);
	const refreshDocuments = useDocumentStore((state) => state.refreshDocuments);
	const initializeChatStore = useChatStore((state) => state.initializeStore);
	const refreshChats = useChatStore((state) => state.refreshChats);
	const user = useAuthStore((state) => state.user);
	const token = useAuthStore((state) => state.token);

	useEffect(() => {
		initializeChatStore();
		checkAuth();
		refreshDocuments();
	}, [initializeChatStore, checkAuth, refreshDocuments]);

	useEffect(() => {
		if (user && token) {
			refreshChats();
		}
	}, [user, token, refreshChats]);

	return null;
}
