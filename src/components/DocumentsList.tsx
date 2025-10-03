import { Calendar, Eye, FileText, Search, Trash2, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useAuthStore } from "../stores/authStore";
import { useDocumentStore } from "../stores/documentStore";
import { AuthModal } from "./auth/AuthModal";
import { Button } from "./ui/button";
import { Input } from "./ui/input";

interface Document {
	document_id: string;
	filename: string;
	s3_url: string;
	upload_timestamp: string;
	chunk_count?: number;
}

interface DocumentsListProps {
	isOpen: boolean;
	onClose: () => void;
}

export default function DocumentsList({ isOpen, onClose }: DocumentsListProps) {
	const documents = useDocumentStore((state) => state.documents);
	const isLoading = useDocumentStore((state) => state.isLoading);
	const error = useDocumentStore((state) => state.error);
	const refreshDocuments = useDocumentStore((state) => state.refreshDocuments);
	const deleteDocument = useDocumentStore((state) => state.deleteDocument);
	const openDocumentViewer = useDocumentStore((state) => state.openDocumentViewer);
	const [searchQuery, setSearchQuery] = useState("");
	const [deletingId, setDeletingId] = useState<string | null>(null);
	const [showAuthModal, setShowAuthModal] = useState(false);
	const user = useAuthStore((state) => state.user);

	const filteredDocuments = useMemo(() => {
		if (!searchQuery.trim()) {
			return documents;
		}

		const query = searchQuery.toLowerCase();
		return documents.filter(
			(doc) =>
				doc.filename.toLowerCase().includes(query) || doc.document_id.toLowerCase().includes(query),
		);
	}, [documents, searchQuery]);

	const handleViewDocument = (document: Document) => {
		if (!user) {
			setShowAuthModal(true);
			return;
		}
		openDocumentViewer(document);
	};

	const handleDeleteDocument = async (documentId: string, filename: string) => {
		if (!user) {
			setShowAuthModal(true);
			return;
		}

		if (!confirm(`Are you sure you want to delete "${filename}"? This action cannot be undone.`)) {
			return;
		}

		setDeletingId(documentId);
		try {
			const success = await deleteDocument(documentId);
			if (success) {
			}
		} finally {
			setDeletingId(null);
		}
	};

	if (!isOpen) {
		return null;
	}

	if (!user) {
		return (
			<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
				<div className="bg-background border rounded-lg shadow-lg w-[400px] p-6">
					<div className="flex items-center justify-between mb-4">
						<h2 className="text-xl font-semibold">Authentication Required</h2>
						<Button variant="outline" size="sm" onClick={onClose}>
							<X className="h-4 w-4" />
						</Button>
					</div>
					<p className="text-muted-foreground mb-4">
						Please sign in to view and manage your documents.
					</p>
					<div className="flex gap-2">
						<Button onClick={() => setShowAuthModal(true)} className="flex-1">
							Sign In
						</Button>
						<Button variant="outline" onClick={onClose}>
							Cancel
						</Button>
					</div>
					<AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
				</div>
			</div>
		);
	}

	return (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-40">
			<div className="bg-background border rounded-lg shadow-lg w-[80vw] max-w-4xl h-[80vh] flex flex-col">
				<div className="flex items-center justify-between p-6 border-b">
					<div>
						<h2 className="text-2xl font-semibold">Documents</h2>
						<p className="text-muted-foreground mt-1">
							View and manage your uploaded documents ({documents.length})
						</p>
					</div>

					<div className="flex items-center gap-2">
						<Button variant="outline" size="sm" onClick={refreshDocuments} disabled={isLoading}>
							{isLoading ? "Refreshing..." : "Refresh"}
						</Button>

						<Button variant="outline" size="sm" onClick={onClose}>
							<X className="h-4 w-4" />
						</Button>
					</div>
				</div>

				{/* Search Bar */}
				<div className="p-6 border-b">
					<div className="relative">
						<Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
						<Input
							placeholder="Search documents by filename or ID..."
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							className="pl-9"
						/>
					</div>
				</div>

				{/* Content */}
				<div className="flex-1 overflow-y-auto p-6">
					{error && (
						<div className="bg-destructive/10 text-destructive p-4 rounded-lg mb-4">
							Error loading documents: {error}
						</div>
					)}

					{isLoading ? (
						<div className="flex items-center justify-center py-12">
							<div className="text-center">
								<div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
								<p className="text-muted-foreground">Loading documents...</p>
							</div>
						</div>
					) : filteredDocuments.length === 0 ? (
						<div className="flex items-center justify-center py-12">
							<div className="text-center">
								<FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
								<h3 className="text-lg font-medium mb-2">
									{documents.length === 0 ? "No documents found" : "No matching documents"}
								</h3>
								<p className="text-muted-foreground">
									{documents.length === 0
										? "Upload documents to get started with your RAG system."
										: "Try adjusting your search query to find documents."}
								</p>
							</div>
						</div>
					) : (
						<div className="grid gap-4">
							{filteredDocuments.map((document) => (
								<div
									key={document.document_id}
									className="border rounded-lg p-4 hover:bg-muted/50 transition-colors"
								>
									<div className="flex items-center justify-between">
										<div className="flex items-start gap-3 flex-1 min-w-0">
											<div className="bg-primary/10 p-2 rounded-lg flex-shrink-0">
												<FileText className="h-5 w-5 text-primary" />
											</div>

											<div className="flex-1 min-w-0">
												<h3 className="font-medium truncate mb-1">{document.filename}</h3>

												<div className="flex items-center gap-4 text-sm text-muted-foreground">
													<div className="flex items-center gap-1">
														<Calendar className="h-4 w-4" />
														{new Date(document.upload_timestamp).toLocaleDateString()}
													</div>

													{document.chunk_count && <div>{document.chunk_count} chunks</div>}
												</div>
											</div>
										</div>

										<div className="flex items-center gap-2 flex-shrink-0">
											<Button
												variant="outline"
												size="sm"
												onClick={() => handleViewDocument(document)}
												className="flex items-center gap-2"
											>
												<Eye className="h-4 w-4" />
												View
											</Button>

											<Button
												variant="outline"
												size="sm"
												onClick={() =>
													handleDeleteDocument(document.document_id, document.filename)
												}
												disabled={deletingId === document.document_id}
												className="flex items-center gap-2 text-destructive hover:text-destructive hover:bg-destructive/10"
											>
												<Trash2 className="h-4 w-4" />
												{deletingId === document.document_id ? "Deleting..." : "Delete"}
											</Button>
										</div>
									</div>
								</div>
							))}
						</div>
					)}
				</div>
			</div>
		</div>
	);
}
