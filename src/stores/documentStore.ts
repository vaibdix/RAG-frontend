import { create } from "zustand";
import { devtools } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { type Document, DocumentsResponseSchema } from "../schemas";
import { apiClient, getErrorMessage } from "../utils/apiClient";

interface DocumentState {
	documents: Document[];
	isLoading: boolean;
	error: string | null;
	showDocumentViewer: boolean;
	selectedDocument: Document | null;
	setDocuments: (documents: Document[]) => void;
	setLoading: (loading: boolean) => void;
	setError: (error: string | null) => void;
	setShowDocumentViewer: (show: boolean) => void;
	setSelectedDocument: (document: Document | null) => void;
	refreshDocuments: () => Promise<void>;
	deleteDocument: (documentId: string) => Promise<boolean>;
	openDocumentViewer: (document: Document) => void;
	closeDocumentViewer: () => void;
}

export const useDocumentStore = create<DocumentState>()(
	devtools(
		immer((set, get) => ({
			documents: [],
			isLoading: false,
			error: null,
			showDocumentViewer: false,
			selectedDocument: null,

			setDocuments: (documents) =>
				set((state) => {
					state.documents = documents;
				}),

			setLoading: (loading) =>
				set((state) => {
					state.isLoading = loading;
				}),

			setError: (error) =>
				set((state) => {
					state.error = error;
				}),

			setShowDocumentViewer: (show) =>
				set((state) => {
					state.showDocumentViewer = show;
				}),

			setSelectedDocument: (document) =>
				set((state) => {
					state.selectedDocument = document;
				}),

			refreshDocuments: async (): Promise<void> => {
				set((state) => {
					state.isLoading = true;
					state.error = null;
				});

				try {
					const apiData = await apiClient.get(
						"/documents",
						false,
						DocumentsResponseSchema,
					);

					if (apiData.documents && Array.isArray(apiData.documents)) {
						const documents: Document[] = apiData.documents.map((doc) => ({
							document_id: doc.document_id || doc.id || "",
							filename: doc.filename,
							s3_url: doc.s3_url || doc.url || "",
							upload_timestamp: doc.upload_timestamp || doc.created_at || new Date().toISOString(),
							chunk_count: doc.chunk_count || doc.chunks || 0,
						}));

						set((state) => {
							state.documents = documents;
							state.isLoading = false;
						});
					} else {
						set((state) => {
							state.documents = [];
							state.isLoading = false;
						});
					}
				} catch (err) {
					set((state) => {
						state.error = getErrorMessage(err);
						state.documents = [];
						state.isLoading = false;
					});
				}
			},

			deleteDocument: async (documentId: string): Promise<boolean> => {
				try {
					await apiClient.delete(`/documents/${documentId}`);

					await get().refreshDocuments();
					return true;
				} catch (error) {
					const errorMessage = getErrorMessage(error);
					set((state) => {
						state.error = errorMessage;
					});
					return false;
				}
			},

			openDocumentViewer: (document: Document) => {
				set((state) => {
					state.selectedDocument = document;
					state.showDocumentViewer = true;
				});
			},

			closeDocumentViewer: () => {
				set((state) => {
					state.showDocumentViewer = false;
					state.selectedDocument = null;
				});
			},
		})),
		{
			name: "document-store",
		},
	),
);
