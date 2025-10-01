import type { ChatStatus } from "ai";
import {
	AudioWaveformIcon,
	CameraIcon,
	ChevronDownIcon,
	FileIcon,
	Globe,
	ImageIcon,
	LightbulbIcon,
	Loader2Icon,
	Mic,
	Plus,
	ScreenShareIcon,
	SearchIcon,
	SendIcon,
	SquareIcon,
	XIcon,
} from "lucide-react";
import type React from "react";
import type { ComponentProps, HTMLAttributes, KeyboardEventHandler } from "react";
import { Children } from "react";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "../ui/dropdown-menu";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../ui/select";
import { Textarea } from "../ui/textarea";

export type PromptInputProps = HTMLAttributes<HTMLFormElement>;

export const PromptInput = ({ className, ...props }: PromptInputProps) => (
	<form
		className={cn(
			"w-full overflow-hidden rounded-[12px] border border-border bg-background shadow-sm",
			className,
		)}
		{...props}
	/>
);

export type PromptInputTextareaProps = ComponentProps<typeof Textarea> & {
	minHeight?: number;
	maxHeight?: number;
};

export const PromptInputTextarea = ({
	onChange,
	className,
	placeholder = "How can I help?",
	minHeight = 48,
	maxHeight = 164,
	...props
}: PromptInputTextareaProps) => {
	const handleKeyDown: KeyboardEventHandler<HTMLTextAreaElement> = (e) => {
		if (e.key === "Enter") {
			if (e.shiftKey) {
				return;
			}

			e.preventDefault();
			const form = e.currentTarget.form;
			if (form) {
				form.requestSubmit();
			}
		}
	};

	return (
		<Textarea
			className={cn(
				"w-full resize-none rounded-none border-none px-5 py-3 shadow-none outline-none ring-0",
				"field-sizing-content max-h-[6lh] bg-transparent text-foreground placeholder:text-muted-foreground text-base md:text-base",
				"focus-visible:ring-0",
				className,
			)}
			name="message"
			onChange={(e) => {
				onChange?.(e);
			}}
			onKeyDown={handleKeyDown}
			placeholder={placeholder}
			{...props}
		/>
	);
};

export type PromptInputToolbarProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputToolbar = ({ className, ...props }: PromptInputToolbarProps) => (
	<div className={cn("flex items-center justify-between px-5 py-2", className)} {...props} />
);

export type PromptInputToolsProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputTools = ({ className, ...props }: PromptInputToolsProps) => (
	<div className={cn("flex items-center gap-2", className)} {...props} />
);

export type PromptInputButtonProps = ComponentProps<typeof Button>;

export const PromptInputButton = ({
	variant = "ghost",
	className,
	size,
	...props
}: PromptInputButtonProps) => {
	const newSize = (size ?? Children.count(props.children) > 1) ? "default" : "icon";

	return (
		<Button
			className={cn(
				"shrink-0 gap-1.5 ",
				variant === "ghost" && "text-muted-foreground hover:text-foreground hover:bg-accent",
				newSize === "default" && "px-3",
				className,
			)}
			size={newSize}
			type="button"
			variant={variant}
			{...props}
		/>
	);
};

export type PromptInputSubmitProps = ComponentProps<typeof Button> & {
	status?: ChatStatus;
};

export const PromptInputSubmit = ({
	className,
	variant = "default",
	size = "icon",
	status,
	children,
	...props
}: PromptInputSubmitProps) => {
	let Icon = <SendIcon className="size-4" />;

	if (status === "submitted") {
		Icon = <Loader2Icon className="size-4 animate-spin" />;
	} else if (status === "streaming") {
		Icon = <SquareIcon className="size-4" />;
	} else if (status === "error") {
		Icon = <XIcon className="size-4" />;
	}

	return (
		<Button
			className={cn(
				"gap-1.5 h-8 w-8 rounded-full bg-foreground text-background hover:bg-foreground/90 disabled:bg-muted disabled:text-muted-foreground",
				className,
			)}
			size={size}
			type="submit"
			variant={variant}
			{...props}
		>
			{children ?? Icon}
		</Button>
	);
};

export type PromptInputModelSelectProps = ComponentProps<typeof Select>;

export const PromptInputModelSelect = (props: PromptInputModelSelectProps) => <Select {...props} />;

export type PromptInputModelSelectTriggerProps = ComponentProps<typeof SelectTrigger>;

export const PromptInputModelSelectTrigger = ({
	className,
	...props
}: PromptInputModelSelectTriggerProps) => (
	<SelectTrigger
		className={cn(
			"border-none bg-transparent font-medium text-muted-foreground shadow-none transition-colors ",
			'hover:bg-accent hover:text-foreground [&[aria-expanded="true"]]:bg-accent [&[aria-expanded="true"]]:text-foreground',
			"focus:ring-0 focus-visible:ring-0",
			className,
		)}
		{...props}
	/>
);

export type PromptInputModelSelectContentProps = ComponentProps<typeof SelectContent>;

export const PromptInputModelSelectContent = ({
	className,
	...props
}: PromptInputModelSelectContentProps) => <SelectContent className={cn(className)} {...props} />;

export type PromptInputModelSelectItemProps = ComponentProps<typeof SelectItem>;

export const PromptInputModelSelectItem = ({
	className,
	...props
}: PromptInputModelSelectItemProps) => <SelectItem className={cn(className)} {...props} />;

export type PromptInputModelSelectValueProps = ComponentProps<typeof SelectValue>;

export const PromptInputModelSelectValue = ({
	className,
	...props
}: PromptInputModelSelectValueProps) => <SelectValue className={cn(className)} {...props} />;


export type PromptInputPlusButtonProps = ComponentProps<typeof Button>;

export const PromptInputPlusButton = ({ className, ...props }: PromptInputPlusButtonProps) => (
	<Button
		className={cn(
			"h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent",
			"border-0 shadow-none",
			className,
		)}
		size="icon"
		type="button"
		variant="ghost"
		{...props}
	>
		<Plus className="size-4" />
	</Button>
);

export type PromptInputMicButtonProps = ComponentProps<typeof Button>;

export const PromptInputMicButton = ({ className, ...props }: PromptInputMicButtonProps) => (
	<Button
		className={cn("text-muted-foreground hover:text-foreground hover:bg-accent ", className)}
		size="icon"
		type="button"
		variant="ghost"
		{...props}
	>
		<Mic className="size-4" />
	</Button>
);

export type PromptInputSearchButtonProps = ComponentProps<typeof Button>;

export const PromptInputSearchButton = ({ className, ...props }: PromptInputSearchButtonProps) => (
	<Button
		className={cn("text-muted-foreground hover:text-foreground hover:bg-accent gap-1.5", className)}
		size="default"
		type="button"
		variant="ghost"
		{...props}
	>
		<Globe className="size-4" />
		<span>Search</span>
	</Button>
);

export type PromptInputFileDropdownProps = {
	onFileAction?: (
		action: "upload-file" | "upload-photo" | "take-screenshot" | "take-photo",
	) => void;
	className?: string;
};

export const PromptInputFileDropdown = ({
	onFileAction,
	className,
}: PromptInputFileDropdownProps) => (
	<DropdownMenu>
		<DropdownMenuTrigger asChild>
			<Button
				className={cn(
					"h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent",
					className,
				)}
				size="icon"
				type="button"
				variant="ghost"
			>
				<Plus className="size-4" />
			</Button>
		</DropdownMenuTrigger>
		<DropdownMenuContent align="start">
			<DropdownMenuItem onClick={() => onFileAction?.("upload-file")}>
				<FileIcon className="mr-2" size={16} />
				Upload file
			</DropdownMenuItem>
			<DropdownMenuItem onClick={() => onFileAction?.("upload-photo")}>
				<ImageIcon className="mr-2" size={16} />
				Upload photo
			</DropdownMenuItem>
			<DropdownMenuItem onClick={() => onFileAction?.("take-screenshot")}>
				<ScreenShareIcon className="mr-2" size={16} />
				Take screenshot
			</DropdownMenuItem>
			<DropdownMenuItem onClick={() => onFileAction?.("take-photo")}>
				<CameraIcon className="mr-2" size={16} />
				Take photo
			</DropdownMenuItem>
		</DropdownMenuContent>
	</DropdownMenu>
);

export type PromptInputDeepSearchToggleProps = {
	useWebSearch?: boolean;
	onToggle?: (enabled: boolean) => void;
	className?: string;
};

export const PromptInputDeepSearchToggle = ({
	useWebSearch = false,
	onToggle,
	className,
}: PromptInputDeepSearchToggleProps) => (
	<div className={cn("flex items-center rounded-full border", className)}>
		<Button
			className="!rounded-l-full text-foreground"
			onClick={() => onToggle?.(!useWebSearch)}
			variant="ghost"
			type="button"
		>
			<SearchIcon size={16} />
			<span>DeepSearch</span>
		</Button>
		<div className="h-full w-px bg-border" />
		<Button className="rounded-r-full" size="icon" variant="ghost" type="button">
			<ChevronDownIcon size={16} />
		</Button>
	</div>
);

export type PromptInputThinkButtonProps = ComponentProps<typeof Button>;

export const PromptInputThinkButton = ({ className, ...props }: PromptInputThinkButtonProps) => (
	<Button
		className={cn("!rounded-full text-foreground gap-1.5", className)}
		variant="outline"
		type="button"
		{...props}
	>
		<LightbulbIcon size={16} />
		<span>Think</span>
	</Button>
);

export type PromptInputVoiceButtonProps = ComponentProps<typeof Button> & {
	useMicrophone?: boolean;
	onToggle?: (enabled: boolean) => void;
};

export const PromptInputVoiceButton = ({
	className,
	useMicrophone = false,
	onToggle,
	...props
}: PromptInputVoiceButtonProps) => (
	<Button
		className={cn("rounded-full bg-foreground font-medium text-background gap-1.5", className)}
		onClick={() => onToggle?.(!useMicrophone)}
		variant="default"
		type="button"
		{...props}
	>
		<AudioWaveformIcon size={16} />
		<span className="sr-only">Voice</span>
	</Button>
);

export type PromptInputBodyProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputBody = ({ className, ...props }: PromptInputBodyProps) => (
	<div className={cn("flex flex-col", className)} {...props} />
);

interface AttachmentData {
	name?: string;
	[key: string]: unknown;
}

export type PromptInputAttachmentsProps = HTMLAttributes<HTMLDivElement> & {
	children?: (attachment: AttachmentData) => React.ReactNode;
};

export const PromptInputAttachments = ({
	className,
	children,
	...props
}: PromptInputAttachmentsProps) => <div {...props}>{/* Placeholder for attachments */}</div>;

export type PromptInputAttachmentProps = {
	data: AttachmentData;
	className?: string;
};

export const PromptInputAttachment = ({ data, className }: PromptInputAttachmentProps) => (
	<div
		className={cn(
			"flex items-center gap-2 rounded-md border bg-muted px-2 py-1 text-sm",
			className,
		)}
	>
		<FileIcon className="h-4 w-4" />
		<span>{data?.name || "Attachment"}</span>
	</div>
);

export type PromptInputActionMenuProps = HTMLAttributes<HTMLDivElement>;

export const PromptInputActionMenu = ({ children }: PromptInputActionMenuProps) => (
	<DropdownMenu>{children}</DropdownMenu>
);

export type PromptInputActionMenuTriggerProps = ComponentProps<typeof DropdownMenuTrigger>;

export const PromptInputActionMenuTrigger = ({
	className,
	...props
}: PromptInputActionMenuTriggerProps) => (
	<DropdownMenuTrigger asChild>
		<Button
			className={cn(
				"h-8 w-8 text-muted-foreground hover:text-foreground hover:bg-accent",
				className,
			)}
			size="icon"
			type="button"
			variant="ghost"
			{...props}
		>
			<Plus className="size-4" />
		</Button>
	</DropdownMenuTrigger>
);

export type PromptInputActionMenuContentProps = ComponentProps<typeof DropdownMenuContent>;

export const PromptInputActionMenuContent = ({
	className,
	...props
}: PromptInputActionMenuContentProps) => (
	<DropdownMenuContent align="start" className={cn(className)} {...props} />
);

export type PromptInputActionAddAttachmentsProps = {
	onFileAction?: (
		action: "upload-file" | "upload-photo" | "take-screenshot" | "take-photo",
	) => void;
};

export const PromptInputActionAddAttachments = ({
	onFileAction,
}: PromptInputActionAddAttachmentsProps) => (
	<>
		<DropdownMenuItem onClick={() => onFileAction?.("upload-file")}>
			<FileIcon className="mr-2" size={16} />
			Upload file
		</DropdownMenuItem>
		<DropdownMenuItem onClick={() => onFileAction?.("upload-photo")}>
			<ImageIcon className="mr-2" size={16} />
			Upload photo
		</DropdownMenuItem>
		<DropdownMenuItem onClick={() => onFileAction?.("take-screenshot")}>
			<ScreenShareIcon className="mr-2" size={16} />
			Take screenshot
		</DropdownMenuItem>
		<DropdownMenuItem onClick={() => onFileAction?.("take-photo")}>
			<CameraIcon className="mr-2" size={16} />
			Take photo
		</DropdownMenuItem>
	</>
);
