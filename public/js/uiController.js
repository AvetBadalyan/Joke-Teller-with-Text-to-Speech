/**
 * uiController.js — DOM updates
 *
 * The "view" layer: no API calls, no business logic, no state.
 * app.js calls these functions to reflect what happened.
 */

// Category display labels (keys match data-category in HTML)
const CATEGORY_LABELS = {
	Any: '🎲 Random',
	Programming: '💻 Coding',
	Pun: '😂 Wordplay',
	Dark: '🌑 Dark',
	Spooky: '🎃 Halloween',
	Christmas: '🎄 Holiday',
	Misc: '🎭 Other'
}

let elements = {}
let jokeGeneration = 0
let savedJokesCallbacks = { onPlay: () => {}, onRemove: () => {} }
let savedJokesData = []

// ─────────────────────────────────────────────────────────────────────────────
// Init
// ─────────────────────────────────────────────────────────────────────────────

function initUI() {
	elements = {
		jokeCategoryBadge: document.getElementById('jokeCategoryBadge'),
		jokeSetupText: document.getElementById('jokeSetupText'),
		jokePunchlineText: document.getElementById('jokePunchlineText'),
		jokeSingleText: document.getElementById('jokeSingleText'),
		saveJokeBtn: document.getElementById('saveJokeBtn'),
		saveJokeIcon: document.getElementById('saveJokeIcon'),
		shareJokeBtn: document.getElementById('shareJokeBtn'),
		copyJokeBtn: document.getElementById('copyJokeBtn'),
		tellJokeBtn: document.getElementById('tellJokeBtn'),
		themeToggleBtn: document.getElementById('themeToggleBtn'),
		savedJokesToggleBtn: document.getElementById('savedJokesToggleBtn'),
		categoryButtons: document.querySelectorAll('.category-btn'),
		savedJokesSidebar: document.getElementById('savedJokesSidebar'),
		savedJokesList: document.getElementById('savedJokesList'),
		savedJokesCount: document.getElementById('savedJokesCount'),
		savedJokesEmptyMsg: document.getElementById('savedJokesEmptyMsg'),
		closeSidebarBtn: document.getElementById('closeSidebarBtn'),
		sidebarOverlay: document.getElementById('sidebarOverlay'),
		clearSavedJokesBtn: document.getElementById('clearSavedJokesBtn'),
		totalJokesHeardCount: document.getElementById('totalJokesHeardCount'),
		robotWrapper: document.getElementById('robotWrapper'),
		soundWave: document.getElementById('soundWave'),
		voiceSelect: document.getElementById('voiceSelect'),
		previewVoiceBtn: document.getElementById('previewVoiceBtn'),
		voiceHint: document.getElementById('voiceHint'),
		jokeAnnouncement: document.getElementById('jokeAnnouncement'),
		toastContainer: document.getElementById('toastContainer'),
		confirmModal: document.getElementById('confirmModal'),
		confirmModalOverlay: document.getElementById('confirmModalOverlay'),
		confirmModalTitle: document.getElementById('confirmModalTitle'),
		confirmModalMessage: document.getElementById('confirmModalMessage'),
		confirmModalConfirmBtn: document.getElementById('confirmModalConfirmBtn'),
		confirmModalCancelBtn: document.getElementById('confirmModalCancelBtn'),
		// Main page regions — set inert when sidebar or modal captures focus
		appHeader: document.getElementById('appHeader'),
		appMain: document.getElementById('appMain'),
		appFooter: document.getElementById('appFooter')
	}

	initTheme()

	// Delegated click listener for saved jokes list
	elements.savedJokesList.addEventListener('click', e => {
		const btn = e.target.closest('[data-action]')
		if (!btn) return
		const item = btn.closest('.saved-joke-item')
		if (!item) return
		const index = Number(item.dataset.index)
		const action = btn.dataset.action
		if (action === 'play') savedJokesCallbacks.onPlay(savedJokesData[index])
		if (action === 'remove') savedJokesCallbacks.onRemove(index)
	})
}

// ─────────────────────────────────────────────────────────────────────────────
// Joke display
// ─────────────────────────────────────────────────────────────────────────────

/** Render a joke with typewriter animation */
function displayJoke(joke) {
	elements.jokeCategoryBadge.textContent =
		CATEGORY_LABELS[joke.apiCategory] ?? joke.apiCategory

	const gen = ++jokeGeneration

	// Full text for screen readers (no character-by-character)
	elements.jokeAnnouncement.textContent = joke.fullText

	elements.jokeSetupText.textContent = ''
	elements.jokePunchlineText.textContent = ''
	elements.jokeSingleText.textContent = ''

	if (joke.type === 'twopart') {
		elements.jokeSingleText.hidden = true
		elements.jokeSetupText.hidden = false
		elements.jokePunchlineText.hidden = false

		typeText(elements.jokeSetupText, joke.setup, gen, () => {
			setTimeout(
				() => typeText(elements.jokePunchlineText, joke.punchline, gen),
				CONFIG.timing.punchlineDelay
			)
		})
	} else {
		elements.jokeSetupText.hidden = true
		elements.jokePunchlineText.hidden = true
		elements.jokeSingleText.hidden = false

		typeText(elements.jokeSingleText, joke.singleText, gen)
	}

	elements.saveJokeBtn.disabled = false
	elements.shareJokeBtn.disabled = false
	elements.copyJokeBtn.disabled = false
}

// ─────────────────────────────────────────────────────────────────────────────
// Loading state
// ─────────────────────────────────────────────────────────────────────────────

function setLoading(isLoading) {
	elements.tellJokeBtn.disabled = isLoading
	elements.tellJokeBtn.classList.toggle('btn--is-loading', isLoading)
}

// ─────────────────────────────────────────────────────────────────────────────
// Robot + sound wave
// ─────────────────────────────────────────────────────────────────────────────

function setRobotSpeaking(isSpeaking) {
	elements.robotWrapper.classList.toggle('robot--is-speaking', isSpeaking)
	elements.soundWave.classList.toggle('sound-wave--is-active', isSpeaking)
}

// ─────────────────────────────────────────────────────────────────────────────
// Category filter
// ─────────────────────────────────────────────────────────────────────────────

function setActiveCategory(categorySlug) {
	elements.categoryButtons.forEach(btn => {
		const isActive = btn.dataset.category === categorySlug
		btn.classList.toggle('active', isActive)
		btn.setAttribute('aria-pressed', isActive ? 'true' : 'false')
	})
}

// ─────────────────────────────────────────────────────────────────────────────
// Sidebar
// ─────────────────────────────────────────────────────────────────────────────

function openSidebar() {
	elements.savedJokesSidebar.classList.add('is-open')
	elements.sidebarOverlay.classList.add('is-visible')
	elements.savedJokesSidebar.removeAttribute('inert')
	elements.savedJokesSidebar.setAttribute('aria-hidden', 'false')
	elements.savedJokesToggleBtn.setAttribute('aria-expanded', 'true')
	// Make the main content inert so keyboard focus stays inside the sidebar
	elements.appHeader.inert = true
	elements.appMain.inert = true
	elements.appFooter.inert = true
	document.body.style.overflow = 'hidden'
	elements.closeSidebarBtn.focus()
}

function closeSidebar() {
	elements.savedJokesSidebar.classList.remove('is-open')
	elements.sidebarOverlay.classList.remove('is-visible')
	elements.savedJokesSidebar.setAttribute('inert', '')
	elements.savedJokesSidebar.setAttribute('aria-hidden', 'true')
	elements.savedJokesToggleBtn.setAttribute('aria-expanded', 'false')
	// Restore main content interactivity
	elements.appHeader.inert = false
	elements.appMain.inert = false
	elements.appFooter.inert = false
	document.body.style.overflow = ''
	elements.savedJokesToggleBtn.focus()
}

function isSidebarOpen() {
	return elements.savedJokesSidebar.classList.contains('is-open')
}

function isConfirmOpen() {
	return elements.confirmModal.classList.contains('is-open')
}

/** Render the saved jokes list */
function renderSavedJokes(savedJokes, callbacks) {
	savedJokesData = savedJokes
	savedJokesCallbacks = callbacks

	const count = savedJokes.length
	elements.savedJokesCount.textContent = count

	// Update the toggle button's accessible label so screen readers hear the count
	const countLabel =
		count === 0
			? 'Saved jokes, none saved'
			: count === 1
				? 'Saved jokes, 1 saved'
				: `Saved jokes, ${count} saved`
	elements.savedJokesToggleBtn.setAttribute('aria-label', countLabel)

	if (savedJokes.length === 0) {
		elements.savedJokesList.innerHTML = ''
		elements.savedJokesList.appendChild(elements.savedJokesEmptyMsg)
		elements.savedJokesEmptyMsg.hidden = false
		elements.clearSavedJokesBtn.hidden = true
		return
	}

	elements.savedJokesEmptyMsg.hidden = true
	elements.clearSavedJokesBtn.hidden = false

	elements.savedJokesList.innerHTML = savedJokes
		.map(
			(joke, i) => `
        <div class="saved-joke-item" data-index="${i}">
          <span class="saved-joke-item__category">${escapeHtml(
						CATEGORY_LABELS[joke.apiCategory] ?? joke.apiCategory
					)}</span>
          <p class="saved-joke-item__text">${escapeHtml(joke.fullText)}</p>
          <div class="saved-joke-item__actions">
            <button class="btn btn--ghost" data-action="play" title="Read aloud" aria-label="Read joke aloud">🔊</button>
            <button class="btn btn--ghost" data-action="remove" title="Remove" aria-label="Remove joke">🗑️</button>
          </div>
        </div>`
		)
		.join('')
}

function setSaveButtonState(isSaved) {
	elements.saveJokeIcon.textContent = isSaved ? '❤️' : '🤍'
	elements.saveJokeBtn.setAttribute(
		'aria-label',
		isSaved ? 'Remove joke from collection' : 'Save joke to collection'
	)
}

// ─────────────────────────────────────────────────────────────────────────────
// Stats
// ─────────────────────────────────────────────────────────────────────────────

function updateTotalJokesHeard(count) {
	elements.totalJokesHeardCount.textContent = count
}

// ─────────────────────────────────────────────────────────────────────────────
// Voice selector
// ─────────────────────────────────────────────────────────────────────────────

function populateVoiceDropdown(voices, selectedName) {
	const select = elements.voiceSelect
	if (!select) return

	if (voices.length === 0) {
		select.innerHTML = '<option value="">No voices available</option>'
		elements.voiceHint.textContent =
			'No voices found on this device. Jokes will show as text only.'
		return
	}

	select.innerHTML = voices
		.map(name => {
			const escaped = escapeHtml(name)
			return `<option value="${escaped}"${name === selectedName ? ' selected' : ''}>${escaped}</option>`
		})
		.join('')
}

// ─────────────────────────────────────────────────────────────────────────────
// Theme
// ─────────────────────────────────────────────────────────────────────────────

function initTheme() {
	const saved = Storage.get(CONFIG.storageKeys.colorTheme)
	const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
	const theme = saved ?? (prefersDark ? 'dark' : 'light')
	document.documentElement.dataset.theme = theme
	updateThemeToggleState(theme)
}

function toggleTheme() {
	const html = document.documentElement
	const newTheme = html.dataset.theme === 'dark' ? 'light' : 'dark'
	html.dataset.theme = newTheme
	Storage.set(CONFIG.storageKeys.colorTheme, newTheme)
	updateThemeToggleState(newTheme)
	return newTheme
}

/**
 * Keeps the theme-toggle button label in sync: it describes the NEXT action.
 */
function updateThemeToggleState(theme) {
	const btn = elements.themeToggleBtn
	if (!btn) return
	btn.setAttribute(
		'aria-label',
		theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
	)
}

// ─────────────────────────────────────────────────────────────────────────────
// Toast notifications
// ─────────────────────────────────────────────────────────────────────────────

function showToast(message, type = 'info') {
	const icons = { success: '✅', error: '❌', info: 'ℹ️' }

	const toast = document.createElement('div')
	toast.className = `toast toast--${type}`
	toast.innerHTML = `
    <span class="toast__icon">${icons[type] ?? icons.info}</span>
    <span class="toast__message">${escapeHtml(message)}</span>`

	elements.toastContainer.appendChild(toast)

	setTimeout(() => {
		toast.style.opacity = '0'
		toast.style.transform = 'translateX(100%)'
		setTimeout(() => toast.remove(), 300)
	}, CONFIG.timing.toastVisibleDuration)
}

// ─────────────────────────────────────────────────────────────────────────────
// Confirmation modal
// ─────────────────────────────────────────────────────────────────────────────

let confirmModalCleanup = null

/**
 * Themed replacement for the native confirm().
 * Returns a Promise that resolves to true (confirm) or false (cancel).
 *
 * @param {Object} [options]
 * @param {string} [options.title]       Heading text.
 * @param {string} [options.message]     Body text.
 * @param {string} [options.confirmText] Confirm button label.
 * @param {string} [options.cancelText]  Cancel button label.
 */
function confirmDialog({
	title = 'Are you sure?',
	message = '',
	confirmText = 'Confirm',
	cancelText = 'Cancel'
} = {}) {
	const {
		confirmModal,
		confirmModalOverlay,
		confirmModalTitle,
		confirmModalMessage,
		confirmModalConfirmBtn,
		confirmModalCancelBtn
	} = elements

	// Guard against overlapping dialogs
	if (confirmModalCleanup) confirmModalCleanup()

	confirmModalTitle.textContent = title
	confirmModalMessage.textContent = message
	confirmModalConfirmBtn.textContent = confirmText
	confirmModalCancelBtn.textContent = cancelText

	const previouslyFocused = document.activeElement

	confirmModal.classList.add('is-open')
	confirmModal.removeAttribute('inert')
	confirmModal.setAttribute('aria-hidden', 'false')
	document.body.style.overflow = 'hidden'
	confirmModalConfirmBtn.focus()

	return new Promise(resolve => {
		const close = result => {
			confirmModal.classList.remove('is-open')
			confirmModal.setAttribute('inert', '')
			confirmModal.setAttribute('aria-hidden', 'true')
			document.body.style.overflow = ''

			confirmModalConfirmBtn.removeEventListener('click', onConfirm)
			confirmModalCancelBtn.removeEventListener('click', onCancel)
			confirmModalOverlay.removeEventListener('click', onCancel)
			document.removeEventListener('keydown', onKeydown, true)
			confirmModalCleanup = null

			if (previouslyFocused?.focus) previouslyFocused.focus()
			resolve(result)
		}

		const onConfirm = () => close(true)
		const onCancel = () => close(false)
		const onKeydown = e => {
			if (e.key === 'Escape') {
				e.stopPropagation()
				onCancel()
				return
			}
			// Focus trap: cycle Tab/Shift-Tab between the two modal buttons
			if (e.key === 'Tab') {
				const isOnConfirm = document.activeElement === confirmModalConfirmBtn
				const isOnCancel = document.activeElement === confirmModalCancelBtn
				if (e.shiftKey) {
					// Shift-Tab on the first button → jump to the last
					if (isOnCancel) {
						e.preventDefault()
						confirmModalConfirmBtn.focus()
					}
				} else {
					// Tab on the last button → jump to the first
					if (isOnConfirm) {
						e.preventDefault()
						confirmModalCancelBtn.focus()
					}
				}
			}
		}

		confirmModalConfirmBtn.addEventListener('click', onConfirm)
		confirmModalCancelBtn.addEventListener('click', onCancel)
		confirmModalOverlay.addEventListener('click', onCancel)
		// Capture phase so Escape closes the modal before the app's global handler
		document.addEventListener('keydown', onKeydown, true)

		// Exposed so a second confirmDialog() call can force-close this one
		confirmModalCleanup = () => close(false)
	})
}

// ─────────────────────────────────────────────────────────────────────────────
// Private helpers
// ─────────────────────────────────────────────────────────────────────────────

/** Escape HTML to prevent XSS */
function escapeHtml(value) {
	const div = document.createElement('div')
	div.textContent = String(value ?? '')
	return div.innerHTML
}

/** Typewriter effect — stops if a newer joke starts (gen mismatch) */
function typeText(el, text, gen, onDone) {
	// Respect reduced-motion preference: show text instantly with no animation
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
		el.textContent = text
		if (onDone) onDone()
		return
	}

	let i = 0
	el.classList.add('typing-cursor')

	function next() {
		if (gen !== jokeGeneration) {
			el.classList.remove('typing-cursor')
			return
		}
		if (i < text.length) {
			el.textContent += text[i++]
			setTimeout(next, CONFIG.timing.typewriterCharDelay)
		} else {
			el.classList.remove('typing-cursor')
			if (onDone) onDone()
		}
	}

	next()
}

// ─────────────────────────────────────────────────────────────────────────────
// Export
// ─────────────────────────────────────────────────────────────────────────────

const UI = {
	get elements() {
		return elements
	},
	init: initUI,
	displayJoke,
	setLoading,
	setRobotSpeaking,
	setActiveCategory,
	openSidebar,
	closeSidebar,
	isSidebarOpen,
	isConfirmOpen,
	renderSavedJokes,
	setSaveButtonState,
	updateTotalJokesHeard,
	populateVoiceDropdown,
	toggleTheme,
	showToast,
	confirm: confirmDialog
}
