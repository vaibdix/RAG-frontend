import { CheckIcon, CopyIcon, DownloadIcon, WrapTextIcon } from "lucide-react";
import { useTheme } from "next-themes";
import React, {
	type ComponentProps,
	memo,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark, oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";
import { Streamdown } from "streamdown";
import { cn } from "../../lib/utils";
import type { DocumentSource } from "../ChatInterface";

const EXTENSIONS: Record<string, string> = {
	javascript: "js",
	typescript: "ts",
	jsx: "jsx",
	tsx: "tsx",
	python: "py",
	java: "java",
	csharp: "cs",
	"c#": "cs",
	cpp: "cpp",
	"c++": "cpp",
	c: "c",
	html: "html",
	css: "css",
	scss: "scss",
	sass: "sass",
	less: "less",
	json: "json",
	xml: "xml",
	markdown: "md",
	md: "md",
	sql: "sql",
	bash: "sh",
	shell: "sh",
	powershell: "ps1",
	yaml: "yaml",
	yml: "yml",
	rust: "rs",
	go: "go",
	ruby: "rb",
	php: "php",
	swift: "swift",
	kotlin: "kt",
	scala: "scala",
	dockerfile: "dockerfile",
	docker: "dockerfile",
	makefile: "makefile",
	cmake: "cmake",
	gradle: "gradle",
	maven: "xml",
};

const getFileExtension = (language: string): string => {
	if (!language) return "txt";
	const key = language.toLowerCase();
	return EXTENSIONS[key] || "txt";
};

interface CodeBlockProps {
	node?: Record<string, unknown>;
	inline?: boolean;
	className?: string;
	children: React.ReactNode;
}

const CodeBlockWithLineNumbers = memo(function CodeBlockWithLineNumbers({
	node,
	inline,
	className,
	children,
	...props
}: CodeBlockProps) {
	const { theme, systemTheme } = useTheme();
	const [isCopied, setIsCopied] = useState(false);
	const [isDownloaded, setIsDownloaded] = useState(false);
	const [isWrapped, setIsWrapped] = useState(false);

	const copyTimeoutRef = useRef<number | null>(null);
	const downloadTimeoutRef = useRef<number | null>(null);

	const langMatch = className ? className.match(/language-([^\s]+)/) : null;
	const language = langMatch ? langMatch[1] : "plaintext";
	const codeString = String(children).replace(/\n$/, "");

	const currentTheme = theme === "system" ? systemTheme : theme;
	const syntaxTheme = currentTheme === "dark" ? oneDark : oneLight;

	useEffect(() => {
		return () => {
			if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
			if (downloadTimeoutRef.current) window.clearTimeout(downloadTimeoutRef.current);
		};
	}, []);

	const handleCopy = useCallback(async () => {
		try {
			if (navigator?.clipboard?.writeText) {
				await navigator.clipboard.writeText(codeString);
			} else {
				const textarea = document.createElement("textarea");
				textarea.value = codeString;
				textarea.setAttribute("readonly", "");
				textarea.style.position = "absolute";
				textarea.style.left = "-9999px";
				document.body.appendChild(textarea);
				textarea.select();
				try {
					document.execCommand("copy");
				} finally {
					document.body.removeChild(textarea);
				}
			}
			setIsCopied(true);
			if (copyTimeoutRef.current) window.clearTimeout(copyTimeoutRef.current);
			copyTimeoutRef.current = window.setTimeout(() => setIsCopied(false), 2000);
		} catch (err) {
			console.error("Failed to copy:", err);
		}
	}, [codeString]);

	const handleDownload = useCallback(() => {
		try {
			const blob = new Blob([codeString], { type: "text/plain;charset=utf-8" });
			const url = URL.createObjectURL(blob);
			const link = document.createElement("a");
			link.href = url;
			link.setAttribute("download", `code.${getFileExtension(language)}`);
			link.setAttribute("rel", "noopener");
			link.style.display = "none";
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);
			URL.revokeObjectURL(url);

			setIsDownloaded(true);
			if (downloadTimeoutRef.current) window.clearTimeout(downloadTimeoutRef.current);
			downloadTimeoutRef.current = window.setTimeout(() => setIsDownloaded(false), 2000);
		} catch (err) {
		}
	}, [codeString, language]);

	if (inline) {
		return (
			<code
				className={cn("px-1.5 py-0.5 rounded bg-muted font-mono text-sm", className)}
				{...props}
			>
				{children}
			</code>
		);
	}

	if (langMatch) {
		const numberColor = currentTheme === "dark" ? "#4a5568" : "#9ca3af";

		return (
			<div className="relative group my-4">
				<div className="absolute top-2 right-2 z-10 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
					<button
						type="button"
						onClick={() => setIsWrapped((s) => !s)}
						className="p-1.5 rounded-md bg-background/80 hover:bg-background border backdrop-blur-sm transition-colors"
						aria-pressed={isWrapped}
						aria-label={isWrapped ? "Disable word wrap" : "Enable word wrap"}
						title={isWrapped ? "Disable word wrap" : "Enable word wrap"}
					>
						<WrapTextIcon className={cn("h-4 w-4", isWrapped && "text-primary")} />
					</button>

					<button
						type="button"
						onClick={handleCopy}
						className="p-1.5 rounded-md bg-background/80 hover:bg-background border backdrop-blur-sm transition-colors"
						title={isCopied ? "Copied!" : "Copy code"}
						aria-label={isCopied ? "Copied" : "Copy code"}
					>
						{isCopied ? (
							<CheckIcon className="h-4 w-4 text-green-500" />
						) : (
							<CopyIcon className="h-4 w-4" />
						)}
					</button>

					<button
						type="button"
						onClick={handleDownload}
						className="p-1.5 rounded-md bg-background/80 hover:bg-background border backdrop-blur-sm transition-colors"
						title={isDownloaded ? "Downloaded!" : "Download code"}
						aria-label={isDownloaded ? "Downloaded" : "Download code"}
					>
						{isDownloaded ? (
							<CheckIcon className="h-4 w-4 text-green-500" />
						) : (
							<DownloadIcon className="h-4 w-4" />
						)}
					</button>
				</div>

				<SyntaxHighlighter
					style={syntaxTheme}
					language={language}
					PreTag="div"
					showLineNumbers={true}
					wrapLines={isWrapped}
					wrapLongLines={isWrapped}
					lineNumberStyle={{
						minWidth: "3em",
						paddingRight: "1em",
						paddingLeft: "0.5em",
						textAlign: "right",
						color: numberColor,
						userSelect: "none",
						display: "inline-block",
						fontVariantNumeric: "tabular-nums",
					}}
					customStyle={{
						margin: 0,
						borderRadius: "0.5rem",
						fontSize: "0.875rem",
						border: "1px solid var(--border)",
						background: "transparent",
						fontFamily:
							"var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
						lineHeight: 1.6,
					}}
					codeTagProps={{
						style: {
							fontFamily:
								"var(--font-jetbrains-mono), ui-monospace, SFMono-Regular, Menlo, monospace",
							background: "transparent",
							lineHeight: 1.6,
						},
					}}
					{...props}
				>
					{codeString}
				</SyntaxHighlighter>
			</div>
		);
	}

	return (
		<code className={cn("block p-4 rounded-lg bg-muted font-mono text-sm", className)} {...props}>
			{children}
		</code>
	);
});

CodeBlockWithLineNumbers.displayName = "CodeBlockWithLineNumbers";

type ResponseProps = ComponentProps<"div"> & {
	children: string;
	isStreaming?: boolean;
	sources?: DocumentSource[];
};

export const Response = memo(
	({ className, children, isStreaming = false, sources, ...props }: ResponseProps) => {
		const { theme, systemTheme } = useTheme();
		const containerRef = useRef<HTMLDivElement | null>(null);

		const currentTheme = theme === "system" ? systemTheme : theme;
		const shikiTheme: [string, string] =
			currentTheme === "dark" ? ["one-dark-pro", "one-dark-pro"] : ["github-light", "github-light"];

		const components = useMemo(
			() => ({
				code: CodeBlockWithLineNumbers,
				pre: ({ children }: { children: React.ReactNode }) => <>{children}</>,
			}),
			[],
		);

		return (
			<div
				ref={containerRef}
				className={cn(
					"prose prose-sm max-w-none dark:prose-invert relative",
					"prose-pre:bg-transparent prose-pre:p-0",
					"prose-code:before:content-none prose-code:after:content-none",
					"prose-h1:text-2xl prose-h1:font-bold prose-h1:mt-8 prose-h1:mb-6 prose-h1:text-foreground",
					"prose-h2:text-xl prose-h2:font-semibold prose-h2:mt-6 prose-h2:mb-4 prose-h2:text-foreground",
					"prose-h3:text-lg prose-h3:font-semibold prose-h3:mt-5 prose-h3:mb-3 prose-h3:text-foreground",
					"prose-h4:text-base prose-h4:font-medium prose-h4:mt-4 prose-h4:mb-3 prose-h4:text-foreground",
					"prose-li:my-4 prose-li:leading-relaxed",
					"prose-ol:my-6 prose-ol:space-y-6",
					"prose-ul:my-4 prose-ul:space-y-2",
					"prose-ol:pl-6 prose-ul:pl-6",
					"prose-ol>li:marker:font-bold prose-ol>li:marker:text-foreground",
					"prose-ul>li:marker:text-muted-foreground",
					"prose-p:my-4 prose-p:leading-relaxed prose-p:text-foreground/90",
					"[&_li>p]:my-2 [&_li>p]:leading-relaxed",
					"[&_li>p:first-child]:mt-0",
					"[&_ol_ol]:mt-3 [&_ol_ol]:mb-1 [&_ol_ol]:space-y-2",
					"[&_ol_ul]:mt-3 [&_ol_ul]:mb-1 [&_ul_ul]:space-y-1",
					"[&_ul_ol]:mt-3 [&_ul_ol]:mb-1",
					"[&_ul_ul]:mt-2 [&_ul_ul]:mb-1",
					"prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded prose-code:bg-muted/60 prose-code:text-foreground prose-code:font-semibold prose-code:text-[0.9em]",
					"prose-strong:font-bold prose-strong:text-foreground",
					"prose-blockquote:border-l-4 prose-blockquote:border-primary/30 prose-blockquote:pl-4 prose-blockquote:italic prose-blockquote:text-muted-foreground",
					isStreaming && "animate-in fade-in duration-300",
					className,
				)}
				style={{
					minHeight: isStreaming ? "1.5rem" : undefined,
					transition: "min-height 0.2s ease-out",
				}}
				{...props}
			>
				<Streamdown
					parseIncompleteMarkdown={true}
					components={components}
					className="[&_a]:!text-blue-500 [&_a]:!underline [&_a:hover]:!text-blue-400"
					shikiTheme={shikiTheme}
				>
					{children}
				</Streamdown>

				{isStreaming && children && (
					<span className="inline-block w-0.5 h-4 bg-current ml-1 animate-pulse" />
				)}

				{!isStreaming && sources && sources.length > 0 && (
					<div className="mt-4 pt-2 border-t">
						<h4 className="text-sm font-semibold mb-3 text-muted-foreground">
							Sources ({sources.length})
						</h4>
						<div className="space-y-2">
							{sources.map((source, index) => (
								<div
									key={`${source.document_id}-${index}`}
									className="flex items-start gap-2 text-sm"
								>
									<span className="text-muted-foreground">[{index + 1}]</span>
									<div className="flex-1">
										<a
											href={source.s3_url || "#"}
											target="_blank"
											rel="noopener noreferrer"
											className="text-primary hover:underline font-medium"
										>
											{source.filename}
										</a>
										<span className="text-muted-foreground ml-2">
											(Chunk {source.chunk_index}, {(source.similarity_score * 100).toFixed(1)}%
											match)
										</span>
										{source.text_preview && (
											<p className="text-muted-foreground mt-1 line-clamp-2">
												{source.text_preview}
											</p>
										)}
									</div>
								</div>
							))}
						</div>
					</div>
				)}
			</div>
		);
	},
	(prevProps, nextProps) =>
		prevProps.children === nextProps.children &&
		prevProps.isStreaming === nextProps.isStreaming &&
		prevProps.sources === nextProps.sources,
);

Response.displayName = "Response";
