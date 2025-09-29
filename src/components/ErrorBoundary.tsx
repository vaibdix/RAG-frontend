import { AlertTriangle, RefreshCw } from "lucide-react";
import React from "react";
import { Button } from "./ui/button";

interface ErrorBoundaryState {
	hasError: boolean;
	error?: Error;
}

interface ErrorBoundaryProps {
	children: React.ReactNode;
	fallback?: React.ComponentType<{ error?: Error; retry?: () => void }>;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
	constructor(props: ErrorBoundaryProps) {
		super(props);
		this.state = { hasError: false };
	}

	static getDerivedStateFromError(error: Error): ErrorBoundaryState {
		return { hasError: true, error };
	}

	componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
	}

	handleRetry = () => {
		this.setState({ hasError: false, error: undefined });
	};

	render() {
		if (this.state.hasError) {
			if (this.props.fallback) {
				const FallbackComponent = this.props.fallback;
				return <FallbackComponent error={this.state.error} retry={this.handleRetry} />;
			}

			return (
				<div className="flex flex-col items-center justify-center min-h-[400px] text-center p-6">
					<AlertTriangle className="h-12 w-12 text-red-500 mb-4" />
					<h2 className="text-lg font-semibold mb-2">Something went wrong</h2>
					<p className="text-muted-foreground mb-4 max-w-md">
						{this.state.error?.message || "An unexpected error occurred. Please try again."}
					</p>
					<Button onClick={this.handleRetry} variant="outline">
						<RefreshCw className="h-4 w-4 mr-2" />
						Try Again
					</Button>
				</div>
			);
		}

		return this.props.children;
	}
}

export function QueryErrorFallback({ error, retry }: { error?: Error; retry?: () => void }) {
	return (
		<div className="flex flex-col items-center justify-center p-6 text-center">
			<AlertTriangle className="h-8 w-8 text-red-500 mb-3" />
			<h3 className="font-medium mb-2">Failed to load data</h3>
			<p className="text-sm text-muted-foreground mb-4">
				{error?.message || "Something went wrong while fetching data."}
			</p>
			{retry && (
				<Button onClick={retry} size="sm" variant="outline">
					<RefreshCw className="h-4 w-4 mr-2" />
					Retry
				</Button>
			)}
		</div>
	);
}
