import { Loader2, Mic, Pause, Play, Send, Square, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useWhisperTranscriber } from "../hooks/useWhisperTranscriber";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";
import { Progress } from "./ui/progress";

interface RAGVoiceRecorderProps {
	onTranscriptionSend: (text: string) => void;
	className?: string;
}

export function RAGVoiceRecorder({ onTranscriptionSend, className }: RAGVoiceRecorderProps) {
	const [isRecording, setIsRecording] = useState(false);
	const [isPaused, setIsPaused] = useState(false);
	const [recordingTime, setRecordingTime] = useState(0);
	const [audioUrl, setAudioUrl] = useState<string | null>(null);
	const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
	const [isPlaying, setIsPlaying] = useState(false);

	const mediaRecorderRef = useRef<MediaRecorder | null>(null);
	const audioChunksRef = useRef<Blob[]>([]);
	const streamRef = useRef<MediaStream | null>(null);
	const timerRef = useRef<NodeJS.Timeout | null>(null);
	const audioRef = useRef<HTMLAudioElement | null>(null);

	const transcriber = useWhisperTranscriber();

	const startTimer = useCallback(() => {
		timerRef.current = setInterval(() => {
			setRecordingTime((prev) => prev + 1);
		}, 1000);
	}, []);

	const stopTimer = useCallback(() => {
		if (timerRef.current) {
			clearInterval(timerRef.current);
			timerRef.current = null;
		}
	}, []);

	const startRecording = useCallback(async () => {
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: {
					echoCancellation: true,
					noiseSuppression: true,
					autoGainControl: true,
				},
			});

			streamRef.current = stream;
			const mediaRecorder = new MediaRecorder(stream);
			mediaRecorderRef.current = mediaRecorder;
			audioChunksRef.current = [];

			mediaRecorder.ondataavailable = (event) => {
				if (event.data.size > 0) {
					audioChunksRef.current.push(event.data);
				}
			};

			mediaRecorder.onstop = async () => {
				const audioBlob = new Blob(audioChunksRef.current, {
					type: "audio/wav",
				});
				const url = URL.createObjectURL(audioBlob);
				setAudioUrl(url);
				const arrayBuffer = await audioBlob.arrayBuffer();
				const audioContext = new AudioContext({ sampleRate: 16000 });
				const buffer = await audioContext.decodeAudioData(arrayBuffer);
				setAudioBuffer(buffer);

				for (const track of stream.getTracks()) {
					track.stop();
				}
			};

			mediaRecorder.start();
			setIsRecording(true);
			setIsPaused(false);
			setRecordingTime(0);
			startTimer();
		} catch (error) {
			alert("Could not access microphone. Please check permissions.");
		}
	}, [startTimer]);

	const pauseRecording = useCallback(() => {
		if (mediaRecorderRef.current && isRecording) {
			if (isPaused) {
				mediaRecorderRef.current.resume();
				setIsPaused(false);
				startTimer();
			} else {
				mediaRecorderRef.current.pause();
				setIsPaused(true);
				stopTimer();
			}
		}
	}, [isRecording, isPaused, startTimer, stopTimer]);

	const stopRecording = useCallback(() => {
		if (mediaRecorderRef.current && isRecording) {
			mediaRecorderRef.current.stop();
			setIsRecording(false);
			setIsPaused(false);
			stopTimer();
		}
	}, [isRecording, stopTimer]);

	const playRecording = () => {
		if (audioUrl && audioRef.current) {
			if (isPlaying) {
				audioRef.current.pause();
				setIsPlaying(false);
			} else {
				audioRef.current.play();
				setIsPlaying(true);
			}
		}
	};

	const transcribeAudio = () => {
		if (audioBuffer) {
			transcriber.start(audioBuffer);
		}
	};

	const sendTranscription = () => {
		if (transcriber.output?.text) {
			onTranscriptionSend(transcriber.output.text);
			clearRecording();
		}
	};

	const clearRecording = () => {
		setAudioUrl(null);
		setAudioBuffer(null);
		setRecordingTime(0);
		setIsPlaying(false);
		transcriber.onInputChange();

		if (audioRef.current) {
			audioRef.current.pause();
			audioRef.current.currentTime = 0;
		}
	};

	const formatTime = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, "0")}`;
	};

	useEffect(() => {
		return () => {
			if (timerRef.current) clearInterval(timerRef.current);
			if (streamRef.current) {
				for (const track of streamRef.current.getTracks()) {
					track.stop();
				}
			}
		};
	}, []);

	return (
		<div className={cn("space-y-4 p-4 border rounded-lg", className)}>
			{transcriber.isModelLoading && (
				<div className="space-y-2">
					<div className="flex justify-between text-sm">
						<span>Loading Whisper model...</span>
						<span>{transcriber.modelLoadingProgress.toFixed(0)}%</span>
					</div>
					<Progress value={transcriber.modelLoadingProgress} className="h-2" />
				</div>
			)}

			<div className="flex justify-center items-center gap-3">
				<div className="font-mono text-lg">{formatTime(recordingTime)}</div>
				{isRecording && !isPaused && (
					<div className="h-3 w-3 animate-pulse rounded-full bg-red-500" />
				)}
			</div>

			<div className="flex justify-center gap-2">
				{!isRecording ? (
					<Button onClick={startRecording} size="icon">
						<Mic className="h-4 w-4" />
					</Button>
				) : (
					<>
						<Button onClick={pauseRecording} size="icon" variant="outline">
							{isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
						</Button>
						<Button onClick={stopRecording} size="icon" variant="destructive">
							<Square className="h-4 w-4" />
						</Button>
					</>
				)}
			</div>

			{isRecording && (
				<p className="text-center text-sm text-muted-foreground">
					{isPaused ? "Recording paused" : "Recording..."}
				</p>
			)}

			{audioUrl && !isRecording && (
				<div className="space-y-3">
					<div className="flex justify-center gap-2">
						<Button onClick={playRecording} size="sm" variant="outline">
							{isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
							{isPlaying ? "Pause" : "Play"}
						</Button>

						<Button
							onClick={transcribeAudio}
							size="sm"
							disabled={transcriber.isProcessing || transcriber.isModelLoading}
						>
							{transcriber.isProcessing ? (
								<>
									<Loader2 className="h-4 w-4 animate-spin" />
									Transcribing...
								</>
							) : (
								"Transcribe"
							)}
						</Button>

						<Button onClick={clearRecording} size="sm" variant="ghost">
							<Trash2 className="h-4 w-4" />
						</Button>
					</div>

					<audio
						ref={audioRef}
						src={audioUrl}
						onEnded={() => setIsPlaying(false)}
						className="hidden"
						title="Audio recording playback"
					>
						<track kind="captions" />
					</audio>
				</div>
			)}

			{transcriber.output && (
				<div className="space-y-3 border-t pt-4">
					<div className="text-sm">
						<strong>Transcription:</strong>
						<p className="mt-1 p-2 bg-muted rounded text-sm">{transcriber.output.text}</p>
					</div>

					<Button onClick={sendTranscription} className="w-full">
						<Send className="h-4 w-4" />
						Send to Chat
					</Button>
				</div>
			)}
		</div>
	);
}
