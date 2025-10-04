import { useCallback, useMemo, useState } from "react";

export interface TranscriberData {
	text: string;
}

export interface WhisperTranscriber {
	onInputChange: () => void;
	isProcessing: boolean;
	isModelLoading: boolean;
	modelLoadingProgress: number;
	start: (audioData: AudioBuffer | undefined) => void;
	output?: TranscriberData;
}

function useWorker(messageEventHandler: (event: MessageEvent) => void): Worker | null {
	const [worker] = useState(() => {
		if (typeof window === "undefined") return null;

		const worker = new Worker(new URL("../lib/whisper-worker.js", import.meta.url), {
			type: "module",
		});
		worker.addEventListener("message", messageEventHandler);
		return worker;
	});

	return worker;
}

export function useWhisperTranscriber(): WhisperTranscriber {
	const [output, setOutput] = useState<TranscriberData | undefined>();
	const [isProcessing, setIsProcessing] = useState(false);
	const [isModelLoading, setIsModelLoading] = useState(false);
	const [modelLoadingProgress, setModelLoadingProgress] = useState(0);

	const webWorker = useWorker((event) => {
		const message = event.data;
		switch (message.status) {
			case "progress":
				setModelLoadingProgress(message.progress);
				break;
			case "complete":
				setOutput(message.data);
				setIsProcessing(false);
				break;
			case "initiate":
				setIsModelLoading(true);
				break;
			case "ready":
				setIsModelLoading(false);
				break;
			case "error":
				setIsProcessing(false);
				break;
		}
	});

	const onInputChange = useCallback(() => {
		setOutput(undefined);
	}, []);

	const start = useCallback(
		async (audioData: AudioBuffer | undefined) => {
			if (audioData) {
				setOutput(undefined);
				setIsProcessing(true);

				let audio: Float32Array;
				if (audioData.numberOfChannels === 2) {
					const SCALING_FACTOR = Math.sqrt(2);
					const left = audioData.getChannelData(0);
					const right = audioData.getChannelData(1);
					audio = new Float32Array(left.length);
					for (let i = 0; i < audioData.length; ++i) {
						audio[i] = (SCALING_FACTOR * (left[i] + right[i])) / 2;
					}
				} else {
					audio = audioData.getChannelData(0);
				}

				webWorker?.postMessage({ audio });
			}
		},
		[webWorker],
	);

	return useMemo(
		() => ({
			onInputChange,
			isProcessing,
			isModelLoading,
			modelLoadingProgress,
			start,
			output,
		}),
		[onInputChange, isProcessing, isModelLoading, modelLoadingProgress, start, output],
	);
}
