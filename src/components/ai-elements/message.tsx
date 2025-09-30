import type { UIMessage } from "ai";
import { Check, Copy, RotateCcw, SquarePen } from "lucide-react";
import type { ComponentProps, HTMLAttributes } from "react";
import { useCallback, useState } from "react";
import { cn } from "../../lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { Source, Sources, SourcesContent, SourcesTrigger } from "./sources";

export type DocumentSource = {
	document_id: string;
	filename: string;
	chunk_index: number;
	similarity_score: number;
	text_preview: string;
	s3_url: string;
	upload_timestamp: string;
};

export type MessageProps = HTMLAttributes<HTMLDivElement> & {
	from: UIMessage["role"];
	messageId?: string;
	content?: string;
	onCopy?: (content: string) => void;
	onEdit?: (messageId: string) => void;
	onRegenerate?: (messageId: string) => void;
	sources?: DocumentSource[];
};

export const Message = ({
	className,
	from,
	messageId,
	content,
	onCopy,
	onEdit,
	onRegenerate,
	sources,
	children,
	...props
}: MessageProps) => {
	const [copied, setCopied] = useState(false);

	const handleCopy = useCallback(async () => {
		if (content && navigator.clipboard) {
			try {
				await navigator.clipboard.writeText(content);
				setCopied(true);
				onCopy?.(content);
				setTimeout(() => setCopied(false), 2000);
			} catch (err) {
				// Silent fail
			}
		}
	}, [content, onCopy]);

	return (
		<div
			className={cn(
				"group flex w-full",
				from === "user" ? "is-user justify-end" : "is-assistant justify-start",
				className,
			)}
			{...props}
		>
			<div className={cn("flex flex-col gap-2 max-w-[80%] -p-4")}>
				<div className="flex items-end gap-2">{children}</div>
				{(messageId && content) || sources ? (
					<div
						className={cn(
							"flex items-center gap-3",
							from === "user" ? "justify-end" : "justify-start",
						)}
					>
						{sources && sources.length > 0 && (
							<Sources className="mb-0">
								<SourcesTrigger count={sources.length} />
								{sources.map((source) => (
									<SourcesContent key={`${messageId}-${source.document_id}-${source.chunk_index}`}>
										<Source
											href={source.s3_url || "#"}
											title={`${source.filename} (Chunk ${source.chunk_index}, Score: ${(source.similarity_score * 100).toFixed(1)}%)`}
										/>
									</SourcesContent>
								))}
							</Sources>
						)}
						{messageId && content && (
							<TooltipProvider>
								<div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center gap-1">
									<Tooltip>
										<TooltipTrigger asChild>
											<Button
												variant="ghost"
												size="sm"
												onClick={handleCopy}
												className="h-8 w-8 p-0"
											>
												{copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
											</Button>
										</TooltipTrigger>
										<TooltipContent>{copied ? "Copied!" : "Copy message"}</TooltipContent>
									</Tooltip>

									{from === "user" && onEdit && (
										<Tooltip>
											<TooltipTrigger asChild>
												<Button
													variant="ghost"
													size="sm"
													onClick={() => onEdit(messageId)}
													className="h-8 w-8 p-0"
												>
													<SquarePen className="h-4 w-4" />
												</Button>
											</TooltipTrigger>
											<TooltipContent>Edit message</TooltipContent>
										</Tooltip>
									)}

									{from === "assistant" && onRegenerate && (
										<Tooltip>
											<TooltipTrigger asChild>
												<Button
													variant="ghost"
													size="sm"
													onClick={() => onRegenerate(messageId)}
													className="h-8 w-8 p-0"
												>
													<RotateCcw className="h-3 w-3" />
												</Button>
											</TooltipTrigger>
											<TooltipContent>Regenerate response</TooltipContent>
										</Tooltip>
									)}
								</div>
							</TooltipProvider>
						)}
					</div>
				) : null}
			</div>
		</div>
	);
};

export type MessageContentProps = HTMLAttributes<HTMLDivElement> & {
	timestamp?: string;
	showTimestamp?: boolean;
};

export const MessageContent = ({
	children,
	className,
	timestamp,
	showTimestamp = false,
	...props
}: MessageContentProps) => {
	const formatTimestamp = (timestamp: string) => {
		const date = new Date(timestamp);
		return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
	};

	return (
		<div
			className={cn(
				"flex flex-col gap-2 overflow-hidden rounded-lg px-4 py-3 text-foreground text-sm relative",
				"group-[.is-user]:bg-primary group-[.is-user]:text-primary-foreground",
				"group-[.is-assistant]:bg-secondary group-[.is-assistant]:text-foreground pb-0",
				className,
			)}
			{...props}
		>
			{showTimestamp && timestamp && (
				<div className="absolute -top-6 right-0 text-xs text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity duration-200">
					{formatTimestamp(timestamp)}
				</div>
			)}
			<div className="is-user:dark">{children}</div>
		</div>
	);
};

export type MessageAvatarProps = ComponentProps<typeof Avatar> & {
	src: string;
	name?: string;
};

export const MessageAvatar = ({ src, name, className, ...props }: MessageAvatarProps) => (
	<Avatar className={cn("size-8 ring ring-1 ring-border", className)} {...props}>
		<AvatarImage alt="" className="mt-0 mb-0" src={src} />
		<AvatarFallback>{name?.slice(0, 2) || "ME"}</AvatarFallback>
	</Avatar>
);
