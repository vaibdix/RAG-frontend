import { env, pipeline } from "@xenova/transformers";

env.allowLocalModels = false;

class PipelineFactory {
	task = null;
	model = null;
	instance = null;

	async getInstance(progress_callback = null) {
		if (this.instance === null) {
			this.instance = pipeline(this.task, this.model, { progress_callback });
		}
		return this.instance;
	}
}

class AutomaticSpeechRecognitionPipelineFactory extends PipelineFactory {
	task = "automatic-speech-recognition";
	model = "Xenova/whisper-tiny.en";
}

const pipelineInstance = new AutomaticSpeechRecognitionPipelineFactory();

const transcribe = async (audio) => {
	const transcriber = await pipelineInstance.getInstance((data) => self.postMessage(data));

	const options = {
		chunk_length_s: 30,
		stride_length_s: 5,
	};

	const output = await transcriber(audio, options).catch((error) => {
		self.postMessage({
			status: "error",
			task: "automatic-speech-recognition",
			data: error,
		});
		return null;
	});

	return output;
};

self.addEventListener("message", async (event) => {
	const message = event.data;
	const transcript = await transcribe(message.audio);

	if (transcript === null) return;

	self.postMessage({
		status: "complete",
		task: "automatic-speech-recognition",
		data: transcript,
	});
});
