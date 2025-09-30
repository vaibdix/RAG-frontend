import { CheckIcon, CopyIcon, DownloadIcon, WrapTextIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";

export interface EnhancedCodeBlockProps {
	preElement: HTMLPreElement;
	language?: string;
	filename?: string;
	showLineNumbers?: boolean;
	maxHeight?: string;
}

export const extractLanguage = (element: HTMLElement): string => {
	const codeElement = element.querySelector("code");
	if (!codeElement) return "plaintext";

	const classNames = codeElement.className || "";
	const match = classNames.match(/language-(\w+)/);
	return match ? match[1] : "plaintext";
};

export const extractCode = (element: HTMLElement): string => {
	const codeElement = element.querySelector("code");
	return codeElement?.textContent || "";
};

export const CodeBlockActions = ({
	code,
	language,
	filename,
	isWrapped,
	onWrapToggle,
}: {
	code: string;
	language: string;
	filename?: string;
	isWrapped: boolean;
	onWrapToggle: () => void;
}) => {
	const [isCopied, setIsCopied] = useState(false);
	const [isDownloaded, setIsDownloaded] = useState(false);

	const handleCopy = async () => {
		try {
			await navigator.clipboard.writeText(code);
			setIsCopied(true);
			setTimeout(() => setIsCopied(false), 2000);
		} catch (err) {
		}
	};

	const handleDownload = () => {
		try {
			const extensions: Record<string, string> = {
				javascript: "js",
				typescript: "ts",
				python: "py",
				java: "java",
				csharp: "cs",
				cpp: "cpp",
				c: "c",
				html: "html",
				css: "css",
				json: "json",
				xml: "xml",
				markdown: "md",
				sql: "sql",
				bash: "sh",
				shell: "sh",
				powershell: "ps1",
				yaml: "yaml",
				rust: "rs",
				go: "go",
				ruby: "rb",
				php: "php",
				swift: "swift",
				kotlin: "kt",
				scala: "scala",
			};

			const extension = extensions[language.toLowerCase()] || "txt";
			const downloadFilename = filename || `code.${extension}`;

			const blob = new Blob([code], { type: "text/plain;charset=utf-8" });
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.download = downloadFilename;
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			URL.revokeObjectURL(url);

			setIsDownloaded(true);
			setTimeout(() => setIsDownloaded(false), 2000);
		} catch (err) {
			// Silent fail
		}
	};

	return (
		<>
			<Button
				onClick={onWrapToggle}
				size="icon"
				variant="ghost"
				className="h-7 w-7"
				title={isWrapped ? "Disable word wrap" : "Enable word wrap"}
			>
				<WrapTextIcon className={cn("h-3.5 w-3.5", isWrapped && "text-primary")} />
			</Button>
			<Button
				onClick={handleCopy}
				size="icon"
				variant="ghost"
				className="h-7 w-7"
				title={isCopied ? "Copied!" : "Copy code"}
			>
				{isCopied ? <CheckIcon className="h-3.5 w-3.5" /> : <CopyIcon className="h-3.5 w-3.5" />}
			</Button>
			<Button
				onClick={handleDownload}
				size="icon"
				variant="ghost"
				className="h-7 w-7"
				title={isDownloaded ? "Downloaded!" : "Download code"}
			>
				{isDownloaded ? (
					<CheckIcon className="h-3.5 w-3.5" />
				) : (
					<DownloadIcon className="h-3.5 w-3.5" />
				)}
			</Button>
		</>
	);
};

export const enhanceCodeBlock = (
	preElement: HTMLPreElement,
	options?: {
		filename?: string;
		maxHeight?: string;
		showHeader?: boolean;
	},
) => {
	const { filename, maxHeight = "500px", showHeader = true } = options || {};

	const language = extractLanguage(preElement);
	const code = extractCode(preElement);
	const wrapper = document.createElement("div");
	wrapper.className = "enhanced-code-block relative rounded-lg border bg-card overflow-hidden my-4";

	if (showHeader) {
		const header = document.createElement("div");
		header.className = "flex items-center justify-between border-b bg-muted/30 px-3 py-2";

		const fileInfo = document.createElement("div");
		fileInfo.className = "flex items-center gap-2 text-sm text-muted-foreground";
		fileInfo.innerHTML = `
      <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4"/>
      </svg>
      <span class="font-medium">${filename || `code.${language}`}</span>
      <span class="text-xs">• ${language}</span>
    `;

		const actions = document.createElement("div");
		actions.className = "flex items-center gap-1";
		actions.id = `actions-${Math.random().toString(36).substr(2, 9)}`;

		header.appendChild(fileInfo);
		header.appendChild(actions);
		wrapper.appendChild(header);
	}

	const contentWrapper = document.createElement("div");
	contentWrapper.className = "relative overflow-auto";
	contentWrapper.style.maxHeight = maxHeight;

	preElement.classList.add("!m-0", "!rounded-none", "!border-0");
	contentWrapper.appendChild(preElement.cloneNode(true));
	wrapper.appendChild(contentWrapper);
	preElement.parentNode?.replaceChild(wrapper, preElement);

	return { wrapper, language, code };
};
