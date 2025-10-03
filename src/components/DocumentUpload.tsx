import { AlertCircle, FileText, Upload, X } from "lucide-react";
import { useCallback, useId, useState } from "react";
import { UploadDocumentResponseSchema } from "../schemas";
import { useAuthStore } from "../stores/authStore";
import { apiClient, getErrorMessage } from "../utils/apiClient";
import { AuthModal } from "./auth/AuthModal";

type UploadStage = "idle" | "uploading" | "processing" | "complete" | "error";

interface UploadResult {
	filename: string;
	document_id: string;
	processing_results?: {
		text_length: number;
		chunks_created: number;
		embeddings_generated: number;
		vectors_stored: number;
	};
	document_metadata?: {
		page_count?: number;
		word_count?: number;
	};
	warnings?: string[];
}

interface DocumentUploadProps {
	onUploadStart?: () => void;
	onUploadSuccess?: (data: UploadResult) => void;
	onUploadError?: (error: string) => void;
}

export default function DocumentUpload({
	onUploadStart,
	onUploadSuccess,
	onUploadError,
}: DocumentUploadProps) {
	const [dragActive, setDragActive] = useState(false);
	const [uploadStage, setUploadStage] = useState<UploadStage>("idle");
	const [uploadProgress, setUploadProgress] = useState(0);
	const [uploadResult, setUploadResult] = useState<UploadResult | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [showAuthModal, setShowAuthModal] = useState(false);
	const user = useAuthStore((state) => state.user);
	const fileInputId = useId();

	const handleDrag = useCallback((e: React.DragEvent) => {
		e.preventDefault();
		e.stopPropagation();
		if (e.type === "dragenter" || e.type === "dragover") {
			setDragActive(true);
		} else if (e.type === "dragleave") {
			setDragActive(false);
		}
	}, []);

	const handleFile = useCallback(
		async (file: File) => {
			if (!user) {
				setShowAuthModal(true);
				return;
			}

			const allowedTypes = [
				"application/pdf",
				"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
				"text/plain",
			];

			if (!allowedTypes.includes(file.type)) {
				const errorMsg = "Please upload a PDF, DOCX, or TXT file";
				setError(errorMsg);
				onUploadError?.(errorMsg);
				return;
			}
			const maxSize = 16 * 1024 * 1024; // 16MB
			if (file.size > maxSize) {
				const errorMsg = "File size must be less than 16MB";
				setError(errorMsg);
				onUploadError?.(errorMsg);
				return;
			}
			setUploadStage("uploading");
			setUploadProgress(0);
			setError(null);
			setUploadResult(null);
			onUploadStart?.();

			try {
				const uploadInterval = setInterval(() => {
					setUploadProgress((prev) => {
						if (prev >= 90) {
							clearInterval(uploadInterval);
							return 90;
						}
						return prev + 10;
					});
				}, 100);

				const data = await apiClient.upload("/upload", file, UploadDocumentResponseSchema);
				clearInterval(uploadInterval);

				setUploadProgress(100);
				setUploadStage("processing");

				await new Promise((resolve) => setTimeout(resolve, 500));

				setUploadStage("complete");
				setUploadResult(data as UploadResult);
				onUploadSuccess?.(data as UploadResult);
			} catch (err) {
				const errorMsg = getErrorMessage(err);
				setUploadStage("error");
				setError(errorMsg);
				onUploadError?.(errorMsg);
			}
		},
		[user, onUploadStart, onUploadSuccess, onUploadError],
	);

	const handleDrop = useCallback(
		(e: React.DragEvent) => {
			e.preventDefault();
			e.stopPropagation();
			setDragActive(false);

			if (e.dataTransfer.files?.[0]) {
				handleFile(e.dataTransfer.files[0]);
			}
		},
		[handleFile],
	);

	const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
		if (e.target.files?.[0]) {
			handleFile(e.target.files[0]);
		}
	};

	const clearResults = () => {
		setUploadResult(null);
		setError(null);
		setUploadStage("idle");
		setUploadProgress(0);
	};

	return (
		<div className="w-full">
			<label
				className={`relative border-2 border-dashed rounded-lg p-8 transition-colors cursor-pointer block ${
					dragActive
						? "border-blue-500 bg-blue-50"
						: uploadStage !== "idle"
							? "border-gray-300 bg-gray-50"
							: "border-gray-300 hover:border-gray-400"
				}`}
				onDragEnter={handleDrag}
				onDragLeave={handleDrag}
				onDragOver={handleDrag}
				onDrop={handleDrop}
				htmlFor={fileInputId}
			>
				<input
					type="file"
					id={fileInputId}
					className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
					onChange={handleFileInput}
					accept=".pdf,.docx,.txt"
					disabled={uploadStage !== "idle"}
				/>

				<div className="text-center">
					{uploadStage === "uploading" ? (
						<div className="space-y-3">
							<div className="animate-spin rounded-full h-8 w-8 border-2 border-blue-500 border-t-transparent mx-auto"></div>
							<p className="text-gray-600 font-medium">Uploading document...</p>
							<div className="w-full bg-gray-200 rounded-full h-2.5">
								<div
									className="bg-blue-600 h-2.5 rounded-full transition-all duration-300"
									style={{ width: `${uploadProgress}%` }}
								></div>
							</div>
							<p className="text-sm text-gray-500">{uploadProgress}%</p>
						</div>
					) : uploadStage === "processing" ? (
						<div className="space-y-3">
							<div className="animate-spin rounded-full h-8 w-8 border-2 border-green-500 border-t-transparent mx-auto"></div>
							<p className="text-gray-600 font-medium">Processing document...</p>
							<div className="w-full bg-gray-200 rounded-full h-2.5">
								<div className="bg-green-600 h-2.5 rounded-full animate-pulse w-full"></div>
							</div>
							<p className="text-sm text-gray-500">
								Extracting text, generating embeddings, and storing vectors
							</p>
						</div>
					) : (
						<div className="space-y-2">
							<Upload className="mx-auto h-8 w-8 text-gray-400" />
							<p className="text-gray-600">
								<span className="font-medium">Click to upload</span> or drag and drop
							</p>
							<p className="text-sm text-gray-500">PDF, DOCX, or TXT files up to 16MB</p>
						</div>
					)}
				</div>
			</label>

			{error && (
				<div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
					<div className="flex items-center gap-2">
						<AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0" />
						<div>
							<p className="text-sm font-medium text-red-800">Upload Error</p>
							<p className="text-sm text-red-600">{error}</p>
						</div>
						<button
							type="button"
							onClick={clearResults}
							className="ml-auto text-red-500 hover:text-red-700"
						>
							<X size={16} />
						</button>
					</div>
				</div>
			)}

			{uploadResult && (
				<div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
					<div className="flex items-start gap-3">
						<FileText className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
						<div className="flex-1 space-y-2">
							<div className="flex items-center justify-between">
								<p className="text-sm font-medium text-green-800">Document Uploaded Successfully</p>
								<button
									type="button"
									onClick={clearResults}
									className="text-green-600 hover:text-green-800"
								>
									<X size={16} />
								</button>
							</div>

							<div className="space-y-1 text-sm text-green-700">
								<p>
									<span className="font-medium">Filename:</span> {uploadResult.filename}
								</p>
								<p>
									<span className="font-medium">Document ID:</span> {uploadResult.document_id}
								</p>
							</div>

							{uploadResult.processing_results && (
								<div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs text-green-600 bg-green-100 p-2 rounded">
									<div>
										<span className="font-medium">Text:</span>{" "}
										{uploadResult.processing_results.text_length.toLocaleString()} chars
									</div>
									<div>
										<span className="font-medium">Chunks:</span>{" "}
										{uploadResult.processing_results.chunks_created}
									</div>
									<div>
										<span className="font-medium">Embeddings:</span>{" "}
										{uploadResult.processing_results.embeddings_generated}
									</div>
									<div>
										<span className="font-medium">Vectors:</span>{" "}
										{uploadResult.processing_results.vectors_stored}
									</div>
								</div>
							)}
							{uploadResult.document_metadata && (
								<div className="text-xs text-green-600 space-y-1">
									{uploadResult.document_metadata.page_count && (
										<p>
											<span className="font-medium">Pages:</span>{" "}
											{uploadResult.document_metadata.page_count}
										</p>
									)}
									{uploadResult.document_metadata.word_count && (
										<p>
											<span className="font-medium">Words:</span>{" "}
											{uploadResult.document_metadata.word_count.toLocaleString()}
										</p>
									)}
								</div>
							)}
							{uploadResult.warnings && uploadResult.warnings.length > 0 && (
								<div className="text-xs text-amber-600 bg-amber-50 p-2 rounded">
									<p className="font-medium mb-1">Warnings:</p>
									<ul className="space-y-1">
										{uploadResult.warnings.map((warning: string) => (
											<li key={warning}>• {warning}</li>
										))}
									</ul>
								</div>
							)}
						</div>
					</div>
				</div>
			)}

			<AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
		</div>
	);
}
