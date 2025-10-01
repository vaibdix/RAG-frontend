import { ArrowDownIcon } from "lucide-react";
import type { ComponentProps } from "react";
import { useCallback } from "react";
import { StickToBottom, useStickToBottomContext } from "use-stick-to-bottom";
import { cn } from "../../lib/utils";
import { Button } from "../ui/button";

export type ConversationProps = ComponentProps<typeof StickToBottom>;

export const Conversation = ({ className, ...props }: ConversationProps) => (
	<StickToBottom
		className={cn("relative flex-1 overflow-y-auto", className)}
		initial="smooth"
		resize="smooth"
		role="log"
		aria-live="polite"
		aria-label="Chat conversation"
		{...props}
	/>
);

export type ConversationContentProps = ComponentProps<typeof StickToBottom.Content>;

export const ConversationContent = ({ className, ...props }: ConversationContentProps) => (
	<StickToBottom.Content className={cn("p-4", className)} {...props} />
);

export type ConversationScrollButtonProps = ComponentProps<typeof Button>;

export const ConversationScrollButton = ({
	className,
	...props
}: ConversationScrollButtonProps) => {
	const { isAtBottom, scrollToBottom } = useStickToBottomContext();

	const handleScrollToBottom = useCallback(() => {
		scrollToBottom();
		// Announce to screen readers that the view has been scrolled
		const announcement = document.createElement("div");
		announcement.setAttribute("aria-live", "polite");
		announcement.setAttribute("aria-atomic", "true");
		announcement.className = "sr-only";
		announcement.textContent = "Scrolled to bottom of conversation";
		document.body.appendChild(announcement);
		setTimeout(() => document.body.removeChild(announcement), 1000);
	}, [scrollToBottom]);

	return (
		!isAtBottom && (
			<Button
				className={cn("absolute bottom-4 left-[50%] translate-x-[-50%] rounded-full", className)}
				onClick={handleScrollToBottom}
				size="icon"
				type="button"
				variant="outline"
				aria-label="Scroll to bottom of conversation"
				title="Scroll to bottom"
				{...props}
			>
				<ArrowDownIcon className="size-4" />
				<span className="sr-only">Scroll to bottom of conversation</span>
			</Button>
		)
	);
};
