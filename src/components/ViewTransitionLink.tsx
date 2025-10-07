import type { ReactNode } from "react";
import { Link, type LinkProps, useNavigate } from "react-router-dom";
import { useViewTransition } from "../hooks/useViewTransition";

interface ViewTransitionLinkProps extends Omit<LinkProps, "onClick"> {
	children: ReactNode;
	onClick?: (e: React.MouseEvent<HTMLAnchorElement>) => void;
}

export function ViewTransitionLink({ to, children, onClick, ...props }: ViewTransitionLinkProps) {
	const navigate = useNavigate();
	const withTransition = useViewTransition();

	const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
		onClick?.(e);
		e.preventDefault();
		withTransition(() => {
			navigate(to as string);
		});
	};

	return (
		<Link to={to} onClick={handleClick} {...props}>
			{children}
		</Link>
	);
}

export function useViewTransitionNavigate() {
	const navigate = useNavigate();
	const withTransition = useViewTransition();

	return (to: string | number, options?: { replace?: boolean; state?: unknown }) => {
		withTransition(() => {
			if (typeof to === "number") {
				navigate(to);
			} else {
				navigate(to, options);
			}
		});
	};
}
