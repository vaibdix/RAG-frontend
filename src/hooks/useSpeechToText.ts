import { useCallback, useEffect, useRef, useState } from "react";

export interface SpeechToTextResult {
	text: string;
}

export interface UseSpeechToTextReturn {
	isRecording: boolean;
	isProcessing: boolean;
	startRecording: () => Promise<void>;
	stopRecording: () => void;
	clearResult: () => void;
	result?: SpeechToTextResult;
	error?: string;
}

export function useSpeechToText(): UseSpeechToTextReturn {
	const [isRecording, setIsRecording] = useState(false);
	const [isProcessing, setIsProcessing] = useState(false);
	const [result, setResult] = useState<SpeechToTextResult | undefined>();
	const [error, setError] = useState<string | undefined>();
	const mediaRecorderRef = useRef<MediaRecorder | null>(null);
	const audioChunksRef = useRef<Blob[]>([]);
	const streamRef = useRef<MediaStream | null>(null);

	const transcribeAudio = useCallback(async (audioBlob: Blob) => {
		setIsProcessing(true);
		setError(undefined);

		try {
			const formData = new FormData();
			formData.append("file", audioBlob, "audio.webm");

			const response = await fetch("/api/transcribe", {
				method: "POST",
				body: formData,
			});

			if (!response.ok) {
				const errorData = await response.json();
				throw new Error(errorData.error || `Transcription failed: ${response.statusText}`);
			}

			const result = await response.json();
			setResult({ text: result.text || "" });
		} catch (err) {
			setError(err instanceof Error ? err.message : "Failed to transcribe audio");
		} finally {
			setIsProcessing(false);
		}
	}, []);

	const startRecording = useCallback(async () => {
		try {
			setError(undefined);
			setResult(undefined);

			const stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					sampleRate: 16000,
					channelCount: 1,
					echoCancellation: true,
					noiseSuppression: true,
				},
			});

			streamRef.current = stream;
			audioChunksRef.current = [];

			const mediaRecorder = new MediaRecorder(stream, {
				mimeType: MediaRecorder.isTypeSupported("audio/webm") ? "audio/webm" : "audio/mp4",
			});
			mediaRecorderRef.current = mediaRecorder;

			mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					audioChunksRef.current.push(event.data);
				}
			};

			mediaRecorder.onstop = () => {
				const audioBlob = new Blob(audioChunksRef.current, {
					type: mediaRecorder.mimeType,
				});
				transcribeAudio(audioBlob);

				if (streamRef.current) {
					streamRef.current.getTracks().forEach((track) => {
						track.stop();
					});
					streamRef.current = null;
				}
			};

			mediaRecorder.start();
			setIsRecording(true);
		} catch (err) {
			setError("Failed to access microphone");
		}
	}, [transcribeAudio]);

	const stopRecording = useCallback(() => {
		if (mediaRecorderRef.current && isRecording) {
			mediaRecorderRef.current.stop();
			setIsRecording(false);
		}
	}, [isRecording]);

	const clearResult = useCallback(() => {
		setResult(undefined);
		setError(undefined);
	}, []);

	useEffect(() => {
		return () => {
			if (streamRef.current) {
				streamRef.current.getTracks().forEach((track) => {
					track.stop();
				});
			}
		};
	}, []);

	return {
		isRecording,
		isProcessing,
		startRecording,
		stopRecording,
		clearResult,
		result,
		error,
	};
}
