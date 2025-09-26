import { useEffect, useEffectEvent, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AppSidebar } from "../components/app-sidebar";
import { AuthModal } from "../components/auth/AuthModal";
import ChatInterface from "../components/ChatInterface";
import DocumentsList from "../components/DocumentsList";
import DocumentUpload from "../components/DocumentUpload";
import DocumentViewer from "../components/DocumentViewer";
import { Header } from "../components/header";
import { SidebarInset } from "../components/ui/sidebar";
import { useChatSessions } from "../hooks/useChatQueries";
import { useAuthStore } from "../stores/authStore";
import { useChatStore } from "../stores/chatStore";
import { useDocumentStore } from "../stores/documentStore";

export default function Home() {
	const [showUpload, setShowUpload] = useState(false);
	const [uploadStatus, setUploadStatus] = useState<"idle" | "uploading" | "success" | "error">(
		"idle",
	);
	const [isLoading, setIsLoading] = useState(false);
	const [showDocumentsList, setShowDocumentsList] = useState(false);
	const [showAuthModal, setShowAuthModal] = useState(false);
	const refreshDocuments = useDocumentStore((state) => state.refreshDocuments);
	const user = useAuthStore((state) => state.user);
	const { data: chats = [], isLoading: chatsLoading } = useChatSessions();
	const currentChatId = useChatStore((state) => state.currentChatId);
	const navigate = useNavigate();
	const onNavigateToRecentChat = useEffectEvent(() => {
		if (!chatsLoading && chats.length > 0 && !currentChatId) {
			const mostRecentChat = chats[0]; 
			navigate(`/chat/${mostRecentChat.id}`);
		}
	});

	useEffect(() => {
		onNavigateToRecentChat();
	}, [chats.length, currentChatId, chatsLoading]);

	const handleUploadClick = () => {
		if (!user) {
			setShowAuthModal(true);
			return;
		}
		setShowUpload(!showUpload);
	};

	const handleShowDocuments = () => {
		if (!user) {
			setShowAuthModal(true);
			return;
		}
		setShowDocumentsList(true);
	};

	return (
		<>
			<AppSidebar
				onShowDocuments={handleShowDocuments}
				onUploadClick={handleUploadClick}
				uploadStatus={uploadStatus}
			/>
			<SidebarInset className="flex flex-col h-screen relative">
				{showUpload && user && (
					<div className="border-b p-4 bg-muted">
						<DocumentUpload
							onUploadStart={() => setUploadStatus("uploading")}
							onUploadSuccess={async () => {
								setUploadStatus("success");
								await refreshDocuments();
								setTimeout(() => setUploadStatus("idle"), 3000);
							}}
							onUploadError={() => {
								setUploadStatus("error");
								setTimeout(() => setUploadStatus("idle"), 3000);
							}}
						/>
					</div>
				)}
				<main className="flex-1 min-h-0">
					<ChatInterface
						isLoading={isLoading}
						setIsLoading={setIsLoading}
						onChatCreated={(chatId: string) => {
							navigate(`/chat/${chatId}`);
						}}
					/>
				</main>
				<Header />
			</SidebarInset>

			{user && (
				<>
					<DocumentsList isOpen={showDocumentsList} onClose={() => setShowDocumentsList(false)} />
					<DocumentViewer />
				</>
			)}

			<AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
		</>
	);
}
