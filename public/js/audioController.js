/**
 * audioController.js — Text-to-speech via the Web Speech API
 *
 * No API key, no network call, works offline.
 *
 * The "audio" layer: app.js calls these functions to speak jokes,
 * preview voices, and change the active voice.
 */

const synth = window.speechSynthesis
const VOICE_LOAD_TIMEOUT_MS = 2000
const PREVIEW_PHRASE = 'Hey there! Ready to hear some jokes?'

let onSpeechStart = () => {}
let onSpeechEnd = () => {}
let selectedVoice = null

// ─────────────────────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────────────────────

function initAudio({ onStart, onEnd } = {}) {
	onSpeechStart = onStart ?? (() => {})
	onSpeechEnd = onEnd ?? (() => {})

	if (!synth) {
		// Speech synthesis not supported — show a clear message and disable controls
		UI.populateVoiceDropdown([], '')
		if (UI.elements.previewVoiceBtn) {
			UI.elements.previewVoiceBtn.disabled = true
			UI.elements.previewVoiceBtn.title = 'Text-to-speech not supported in this browser'
		}
		if (UI.elements.voiceSelect) {
			UI.elements.voiceSelect.disabled = true
		}
		return
	}

	const loadVoices = () => {
		const voices = synth.getVoices()
		if (!voices.length) return

		selectedVoice = pickVoice(voices)
		UI.populateVoiceDropdown(getVoiceOptions(voices), selectedVoice?.name ?? '')
		UI.elements.previewVoiceBtn.disabled = false
	}

	loadVoices()
	synth.addEventListener('voiceschanged', loadVoices)
	// Some browsers never fire "voiceschanged" when the device has no voices.
	// Stop showing "Loading voices..." forever and disable the preview button.
	setTimeout(() => {
		if (synth.getVoices().length) return
		UI.populateVoiceDropdown([], '')
		UI.elements.previewVoiceBtn.disabled = true
	}, VOICE_LOAD_TIMEOUT_MS)
}

// ─────────────────────────────────────────────────────────────────────────────
// Speech
// ─────────────────────────────────────────────────────────────────────────────

function speakJoke(text) {
	speak(text)
}

function previewVoice() {
	speak(PREVIEW_PHRASE)
}

function setVoice(voiceName) {
	if (!synth) return
	const voice = synth.getVoices().find(v => v.name === voiceName)
	if (voice) {
		selectedVoice = voice
		Storage.set(CONFIG.storageKeys.selectedVoice, voiceName)
	}
}

// ─────────────────────────────────────────────────────────────────────────────
// Private helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Speak text with robot animation callbacks */
function speak(text) {
	if (!synth || !text) return
	synth.cancel()

	const utterance = new SpeechSynthesisUtterance(text)
	utterance.rate = 1.05
	utterance.pitch = 1.1
	utterance.voice = selectedVoice
	utterance.onstart = () => onSpeechStart()
	utterance.onend = () => onSpeechEnd()
	utterance.onerror = e => {
		// 'interrupted' and 'canceled' are fired when synth.cancel() was called
		// intentionally (e.g. starting a new joke). Don't stop the robot animation
		// for those — the new utterance's onstart will handle it.
		if (e.error !== 'interrupted' && e.error !== 'canceled') {
			onSpeechEnd()
		}
	}

	synth.speak(utterance)
}

/**
 * Pick the default voice. Respects a saved preference; otherwise uses
 * the first English voice the browser provides.
 */
function pickVoice(voices) {
	const english = voices.filter(v => v.lang.startsWith('en'))
	if (!english.length) return null

	const saved = Storage.get(CONFIG.storageKeys.selectedVoice)
	if (saved) {
		const match = english.find(v => v.name === saved)
		if (match) return match
	}

	return english[0]
}

/**
 * Return all English voices for the dropdown.
 */
function getVoiceOptions(voices) {
	return voices.filter(v => v.lang.startsWith('en')).map(v => v.name)
}

// ─────────────────────────────────────────────────────────────────────────────
// Export
// ─────────────────────────────────────────────────────────────────────────────

const AudioController = {
	init: initAudio,
	speakJoke,
	previewVoice,
	setVoice
}
