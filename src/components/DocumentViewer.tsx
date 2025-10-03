import { Download, ExternalLink, X } from "lucide-react";
import { useDocumentStore } from "../stores/documentStore";
import { Button } from "./ui/button";

export default function DocumentViewer() {
	const showDocumentViewer = useDocumentStore((state) => state.showDocumentViewer);
	const selectedDocument = useDocumentStore((state) => state.selectedDocument);
	const closeDocumentViewer = useDocumentStore((state) => state.closeDocumentViewer);

	if (!showDocumentViewer || !selectedDocument) {
		return null;
	}

	const handleDownload = () => {
		if (selectedDocument?.s3_url) {
			window.open(selectedDocument.s3_url, "_blank");
		}
	};

	const handleOpenInNewTab = () => {
		if (selectedDocument?.s3_url) {
			window.open(selectedDocument.s3_url, "_blank");
		}
	};

	return (
		<div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
			<div className="bg-background border rounded-lg shadow-lg w-[90vw] h-[90vh] flex flex-col">
				{/* Header */}
				<div className="flex items-center justify-between p-4 border-b">
					<div className="flex-1 min-w-0">
						<h2 className="text-lg font-semibold truncate">{selectedDocument.filename}</h2>
						<p className="text-sm text-muted-foreground">
							Uploaded: {new Date(selectedDocument.upload_timestamp).toLocaleDateString()}
						</p>
					</div>

					<div className="flex items-center gap-2">
						<Button
							variant="outline"
							size="sm"
							onClick={handleDownload}
							className="flex items-center gap-2"
						>
							<Download className="h-4 w-4" />
							Download
						</Button>

						<Button
							variant="outline"
							size="sm"
							onClick={handleOpenInNewTab}
							className="flex items-center gap-2"
						>
							<ExternalLink className="h-4 w-4" />
							Open in New Tab
						</Button>

						<Button variant="outline" size="sm" onClick={closeDocumentViewer}>
							<X className="h-4 w-4" />
						</Button>
					</div>
				</div>

				<div className="flex-1 p-4">
					<iframe
						src={selectedDocument.s3_url}
						className="w-full h-full border rounded"
						title={`PDF Viewer - ${selectedDocument.filename}`}
					/>
				</div>
			</div>
		</div>
	);
}
