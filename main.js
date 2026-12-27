const state = load() || {
  plans: { q1: '', q2: '', q3: '' },
  lifespan: '',
  page: 0,
}

function save() {
  try { localStorage.setItem('ny-card-state', JSON.stringify(state)) } catch { /* private mode */ }
}

function load() {
  try { return JSON.parse(localStorage.getItem('ny-card-state')) } catch { return null }
}

/* ============ Screen switching ============ */
const PAGES = ['screen-welcome', 'screen-tribute', 'screen-plans', 'screen-lifespan', 'screen-finale']

function goTo(page) {
  PAGES.forEach((id, i) => {
    document.getElementById(id).classList.toggle('active', i === page)
  })
  state.page = page
  save()
  window.scrollTo(0, 0)
}

goTo(state.page || 0)

/* ============ Page 1 — Voice wish ============ */
const micBtn = document.getElementById('mic-btn')
const voiceStatus = document.getElementById('voice-status')
const wishResult = document.getElementById('wish-result')
const wishQuote = document.getElementById('wish-quote')
const wishReply = document.getElementById('wish-reply')
const wishForm = document.getElementById('wish-form')
const wishInput = document.getElementById('wish-input')

const COMPLIMENT = 'Wow — that genuinely sounds like a year worth watching. Wishing you every bit of that and more.'

function showWish(text) {
  const clean = text.trim().slice(0, 240)
  if (!clean) return
  wishQuote.textContent = clean
  wishReply.textContent = COMPLIMENT
  wishResult.classList.remove('hidden')
}

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition

if (SpeechRecognition) {
  const recognition = new SpeechRecognition()
  recognition.lang = 'en-IN'
  recognition.interimResults = true
  recognition.maxAlternatives = 1
  let listening = false

  micBtn.addEventListener('click', () => {
    if (listening) { recognition.stop(); return }
    try {
      recognition.start()
    } catch {
      voiceStatus.textContent = 'The mic is busy — try again in a moment.'
    }
  })

  recognition.onstart = () => {
    listening = true
    micBtn.classList.add('listening')
    voiceStatus.textContent = 'Listening... say something pretty.'
  }

  recognition.onresult = (event) => {
    let transcript = ''
    for (const result of event.results) transcript += result[0].transcript
    voiceStatus.textContent = transcript ? `"${transcript}"` : 'Listening...'
    if (event.results[event.results.length - 1].isFinal) showWish(transcript)
  }

  recognition.onerror = (event) => {
    const messages = {
      'not-allowed': 'Microphone access was blocked — you can type your wish instead below.',
      'service-not-allowed': 'Speech recognition is blocked on this device — type your wish instead below.',
      'no-speech': 'We did not catch that — tap the mic and try again.',
    }
    voiceStatus.textContent = messages[event.error] || 'Something interrupted the mic — try again, or type below.'
  }

  recognition.onend = () => {
    listening = false
    micBtn.classList.remove('listening')
    if (!voiceStatus.textContent.startsWith('"')) {
      voiceStatus.textContent = 'Tap the mic and speak your wish'
    }
  }
} else {
  voiceStatus.textContent = 'Voice recognition is not supported here — type your wish below.'
  micBtn.disabled = true
  micBtn.style.opacity = '0.35'
  micBtn.setAttribute('aria-disabled', 'true')
}

wishForm.addEventListener('submit', (e) => {
  e.preventDefault()
  showWish(wishInput.value)
  wishInput.value = ''
})

/* ============ Page 1 — Dino gate ============ */
let dinoTaps = 0
let dinoTimer = null

const dinoBtn = document.getElementById('dino-btn')
const dinoHint = document.getElementById('dino-hint')

dinoBtn.addEventListener('click', () => {
  dinoTaps += 1
  clearTimeout(dinoTimer)
  if (dinoTaps === 1) {
    dinoHint.textContent = 'One more tap...'
    dinoTimer = setTimeout(() => {
      dinoTaps = 0
      dinoHint.textContent = 'Want to see more surprises? Tap the dinosaur'
    }, 2500)
  } else {
    dinoTaps = 0
    goTo(1)
  }
})

/* ============ Page 2 — Yes/No gate ============ */
const btnYes = document.getElementById('btn-yes')
const btnNo = document.getElementById('btn-no')
const gateTease = document.getElementById('gate-tease')

let yesTaps = 0
let noTaps = 0
let teaseTimer = null

function tease(msg) {
  clearTimeout(teaseTimer)
  gateTease.textContent = msg
  teaseTimer = setTimeout(() => { gateTease.textContent = '' }, 4000)
}

function updateGateSizes() {
  const yesScale = 1 + Math.min(noTaps, 6) * 0.13
  const noScale = Math.max(0.25, 1 - Math.min(noTaps, 6) * 0.14)
  const noOpacity = Math.max(0.35, 1 - Math.min(noTaps, 6) * 0.11)

  btnYes.style.transform = `scale(${yesScale})`
  btnYes.style.fontSize = `${17 + Math.min(noTaps, 6) * 2.5}px`
  btnNo.style.transform = `scale(${noScale})`
  btnNo.style.opacity = noOpacity
  btnNo.style.fontSize = `${Math.max(9, 15 - noTaps * 1.4)}px`
  btnNo.style.padding = `${Math.max(6, 14 - noTaps * 2)}px ${Math.max(12, 34 - noTaps * 5)}px`

  if (noTaps >= 3) btnNo.classList.add('btn-ghost')
}

const NO_TEASES = [
  'Hm. Bold of you.',
  'The Yes button grows. It remembers.',
  'The No button is losing an argument with the universe.',
  'At this point, No is just decorative.',
]

btnNo.addEventListener('click', () => {
  noTaps += 1
  updateGateSizes()
  tease(NO_TEASES[Math.min(noTaps - 1, NO_TEASES.length - 1)])
})

btnYes.addEventListener('click', () => {
  yesTaps += 1
  if (yesTaps === 1) {
    tease('Oh no you do not get off that easy — tap No once first. Just once. Watch it shrink. Trust the process.')
    updateGateSizes()
  } else {
    goTo(2)
  }
})

/* ============ Page 3 — Planning questions ============ */
const planCards = Array.from(document.querySelectorAll('.q-card'))
const savePlansBtn = document.getElementById('btn-save-plans')
const summaryCard = document.getElementById('summary-card')
const summaryList = document.getElementById('summary-list')
const toLifespanBtn = document.getElementById('btn-to-lifespan')

const QUESTIONS = {
  q1: 'One skill or habit outside class',
  q2: 'A book, place, or quiet ritual',
  q3: 'A moment from last year to replay',
}

for (const card of planCards) {
  const key = card.dataset.q
  const chips = Array.from(card.querySelectorAll('.chip'))
  const input = card.querySelector('.q-input')

  for (const chip of chips) {
    if (chip.textContent === state.plans[key]) chip.classList.add('selected')
    chip.addEventListener('click', () => {
      chips.forEach((c) => c.classList.remove('selected'))
      chip.classList.add('selected')
      input.value = ''
      state.plans[key] = chip.textContent
      save()
    })
  }

  input.value = state.plans[key] && !chips.some((c) => c.textContent === state.plans[key]) ? state.plans[key] : ''
  input.addEventListener('input', () => {
    chips.forEach((c) => c.classList.remove('selected'))
    state.plans[key] = input.value.trim()
    save()
  })
}

savePlansBtn.addEventListener('click', () => {
  const answered = Object.values(state.plans).some((v) => v && v.trim())
  if (!answered) {
    savePlansBtn.textContent = 'Pick at least one answer first'
    setTimeout(() => { savePlansBtn.textContent = 'Save my answers' }, 2600)
    return
  }
  summaryList.innerHTML = ''
  Object.entries(QUESTIONS).forEach(([key, label], i) => {
    const row = document.createElement('div')
    row.className = 'summary-row'

    const num = document.createElement('span')
    num.className = 'summary-num'
    num.textContent = `0${i + 1}`

    const ans = document.createElement('span')
    ans.className = 'summary-ans'
    const val = (state.plans[key] || '').trim()
    ans.textContent = val ? val : '—'

    row.append(num, ans)
    summaryList.append(row)
  })
  summaryCard.classList.remove('hidden')
  summaryCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
})

toLifespanBtn.addEventListener('click', () => goTo(3))

/* ============ Page 4 — Lifespan & crash gag ============ */
const optionBtns = Array.from(document.querySelectorAll('#lifespan-options .option-btn'))
const toFinaleBtn = document.getElementById('btn-to-finale')
const bsod = document.getElementById('bsod')
const bsodPct = document.getElementById('bsod-pct')

let bsodTimer = null
let bsodInterval = null

function crashGag() {
  let pct = 0
  bsodPct.textContent = '0% complete'
  bsod.classList.remove('hidden')
  bsodInterval = setInterval(() => {
    pct = Math.min(100, pct + Math.ceil(Math.random() * 14))
    bsodPct.textContent = `${pct}% complete`
    if (pct >= 100) {
      clearInterval(bsodInterval)
      bsodTimer = setTimeout(() => {
        bsod.classList.add('hidden')
        toFinaleBtn.classList.remove('hidden')
        toFinaleBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
      }, 700)
    }
  }, 260)
}

optionBtns.forEach((btn) => {
  if (btn.dataset.option === state.lifespan) btn.classList.add('selected')
  btn.addEventListener('click', () => {
    optionBtns.forEach((b) => b.classList.remove('selected'))
    btn.classList.add('selected')
    state.lifespan = btn.dataset.option
    save()
    if (btn.dataset.option === 'crash') {
      crashGag()
    } else {
      clearTimeout(bsodTimer)
      clearInterval(bsodInterval)
      bsod.classList.add('hidden')
      toFinaleBtn.classList.remove('hidden')
    }
  })
})

toFinaleBtn.addEventListener('click', () => goTo(4))

/* ============ Page 5 — Song player ============ */
const audio = document.getElementById('song')
const playBtn = document.getElementById('play-btn')
const iconPlay = document.getElementById('icon-play')
const iconPause = document.getElementById('icon-pause')
const muteBtn = document.getElementById('mute-btn')
const iconSound = document.getElementById('icon-sound')
const iconMuted = document.getElementById('icon-muted')
const progressTrack = document.getElementById('progress-track')
const progressFill = document.getElementById('progress-fill')
const timeCurrent = document.getElementById('time-current')
const timeTotal = document.getElementById('time-total')
const playerMissing = document.getElementById('player-missing')

const SONG_SRC = 'new-year-song.mp3'

function fmt(s) {
  if (!isFinite(s)) return '–:–'
  const m = Math.floor(s / 60)
  const sec = Math.floor(s % 60).toString().padStart(2, '0')
  return `${m}:${sec}`
}

function setPlaying(playing) {
  iconPlay.classList.toggle('hidden', playing)
  iconPause.classList.toggle('hidden', !playing)
  playBtn.setAttribute('aria-label', playing ? 'Pause' : 'Play')
}

fetch(SONG_SRC, { method: 'HEAD' })
  .then((res) => {
    if (!res.ok) throw new Error('missing')
  })
  .catch(() => {
    audio.classList.add('hidden')
    playBtn.disabled = true
    playBtn.style.opacity = '0.35'
    muteBtn.disabled = true
    muteBtn.style.opacity = '0.35'
    playerMissing.classList.remove('hidden')
  })

playBtn.addEventListener('click', () => {
  if (audio.paused) {
    audio.play().catch(() => {
      playerMissing.classList.remove('hidden')
    })
  } else {
    audio.pause()
  }
})

audio.addEventListener('play', () => setPlaying(true))
audio.addEventListener('pause', () => setPlaying(false))

audio.addEventListener('timeupdate', () => {
  if (audio.duration) {
    const pct = (audio.currentTime / audio.duration) * 100
    progressFill.style.width = `${pct}%`
    progressTrack.setAttribute('aria-valuenow', Math.round(pct))
    timeCurrent.textContent = fmt(audio.currentTime)
  }
})

audio.addEventListener('durationchange', () => {
  timeTotal.textContent = fmt(audio.duration)
})

audio.addEventListener('ended', () => {
  progressFill.style.width = '0%'
  timeCurrent.textContent = '0:00'
  setPlaying(false)
})

muteBtn.addEventListener('click', () => {
  audio.muted = !audio.muted
  iconSound.classList.toggle('hidden', audio.muted)
  iconMuted.classList.toggle('hidden', !audio.muted)
  muteBtn.setAttribute('aria-label', audio.muted ? 'Unmute' : 'Mute')
})

function seek(clientX) {
  if (!audio.duration) return
  const rect = progressTrack.getBoundingClientRect()
  const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))
  audio.currentTime = ratio * audio.duration
}

progressTrack.addEventListener('click', (e) => seek(e.clientX))

/* ============ Page 5 — Goodbye syntax cascade ============ */
const goodbyeBtn = document.getElementById('btn-goodbye')
const cascadeLayer = document.getElementById('cascade-layer')

const SYNTAX_TOKENS = [
  '<span class="tok-kw">return</span> 0;',
  '<span class="tok-com">// 2027: zero segfaults</span>',
  '<span class="tok-kw">if</span> (grateful) { <span class="tok-fn">wish</span>(MAAM); }',
  '<span class="tok-fn">git</span> commit -m <span class="tok-str">"new year, same respect"</span>',
  '<span class="tok-fn">malloc</span>(gratitude * 365);',
  '<span class="tok-kw">while</span> (year == 2027) { <span class="tok-fn">learn</span>(); }',
  'try { <span class="tok-fn">teach</span>(); } <span class="tok-kw">finally</span> { <span class="tok-fn">thank</span>(you); }',
  '<span class="tok-com">// TODO: be kinder, sleep earlier</span>',
  '<span class="tok-kw">const</span> respect = <span class="tok-fn">Infinity</span>;',
  'printf(<span class="tok-str">"Happy New Year, Ma\'am\\n"</span>);',
  '<span class="tok-fn">free</span>(old_worries);',
  '<span class="tok-kw">export default</span> <span class="tok-fn">celebrate</span>;',
]

function showCascade() {
  cascadeLayer.innerHTML = ''
  cascadeLayer.classList.remove('hidden')

  const lines = []
  for (let i = 0; i < 26; i += 1) {
    const el = document.createElement('div')
    el.className = 'cascade-line'
    el.innerHTML = SYNTAX_TOKENS[i % SYNTAX_TOKENS.length]
    el.style.left = `${Math.random() * 70}%`
    el.style.top = `-${10 + Math.random() * 20}vh`
    el.style.animationDuration = `${2.2 + Math.random() * 1.8}s`
    el.style.animationDelay = `${Math.random() * 0.9}s`
    cascadeLayer.append(el)
    lines.push(el)
  }

  const fade = document.createElement('div')
  fade.className = 'cascade-fade'
  document.body.append(fade)

  requestAnimationFrame(() => fade.classList.add('show'))

  setTimeout(() => {
    audio.pause()
    setPlaying(false)
    cascadeLayer.classList.add('hidden')
    cascadeLayer.innerHTML = ''
    goTo(0)

    setTimeout(() => {
      fade.classList.remove('show')
      setTimeout(() => fade.remove(), 600)
    }, 250)
  }, 3200)
}

goodbyeBtn.addEventListener('click', showCascade)
