import { useCallback } from "react";

export function useViewTransition() {
	return useCallback((updateCallback: () => void | Promise<void>) => {
		const doc = document as Document & {
			startViewTransition: (callback: () => void | Promise<void>) => void;
		};

		doc.startViewTransition(async () => {
			await updateCallback();
		});
	}, []);
}
