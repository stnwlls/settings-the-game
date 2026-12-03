import './style.css'
import { achievements, advancedThreshold, categories, defaults, readSave, writeSave, type AchievementId, type Category, type SettingKey, type Settings } from './game'
import { icon } from './icons'
import { bindSettingSteppers, button, categoryPreview, displayPreview, escapeHtml, renderControls } from './view'

const save = readSave()
let category: Category = 'display'
let toastTimer: number | undefined
let alertTimer: number | undefined
let alertStatus: 'idle' | 'playing' | 'repeating' = 'idle'
let audio: AudioContext | undefined
let playing: OscillatorNode[] = []

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <header class="game-bar">
    <div class="wordmark"><span class="insignia" aria-hidden="true"><i></i><i></i><i></i></span><span>Settings<b>:</b> The Game</span></div>
    <div class="utilities">
      <div class="storage" id="storage"><i></i><span>Saved on this device</span></div>
      <button class="utility" type="button" id="real-sound" data-action="realSound"></button>
      <button class="utility" type="button" id="motion" data-action="motion"></button>
      <button class="utility" type="button" id="full-screen" data-action="fullscreen" aria-label="Full screen" aria-pressed="false" title="Full screen">${icon('fullscreen', 18)}</button>
    </div>
  </header>
  <main class="workspace">
    <h1>System Settings</h1>
    <nav id="categories" aria-label="Settings categories"></nav>
    <div class="play-area">
      <section class="configuration" aria-labelledby="category-title">
        <div class="category-heading"><span id="category-icon"></span><div><h2 id="category-title"></h2><p id="category-detail"></p></div></div>
        <div id="controls" tabindex="0" role="region" aria-label="Settings controls"></div>
      </section>
      <aside class="right-panel" aria-label="Preview and progress">
        <section class="preview-card">
          <div class="card-heading"><h2>${icon('monitor', 16)}<span id="preview-title">Display preview</span></h2><span class="live"><i></i>Live</span></div>
          <div id="preview"></div>
          <div class="feedback" id="feedback" role="status" hidden></div>
        </section>
        <section class="progress-card" aria-labelledby="progress-title">
          <div class="progress-heading"><span class="progress-icon">${icon('trophy', 23)}</span><h2 id="progress-title">Discovery progress</h2><b id="top-count">0/25</b></div>
          <progress id="progress-meter" max="25" value="0" aria-label="Achievements discovered"></progress>
          <div class="objective"><span class="objective-diamond" aria-hidden="true"></span><p><small id="objective-title">Current objective</small><span id="progress-note"></span></p></div>
        </section>
      </aside>
    </div>
  </main>
  <footer class="window-footer">
    <div class="bindings"><span><kbd>Q</kbd><kbd>E</kbd> Switch tab</span><span><kbd>Tab</kbd> Navigate</span></div>
    <div class="footer-actions"><button type="button" class="journal-button" data-action="collection">${icon('trophy', 16)} Achievements <kbd>J</kbd></button>${button('restore', 'Restore Defaults', 'restore-button', 'reset')}</div>
  </footer>
  <div id="toast" class="toast" role="status" aria-atomic="true"></div>
  <dialog id="message" aria-labelledby="message-title"></dialog>
  <dialog id="collection" class="drawer" aria-labelledby="collection-title"></dialog>`

function element<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.getElementById(id) as T
}

const message = element<HTMLDialogElement>('message')
const collection = element<HTMLDialogElement>('collection')

function persist(): void {
  const available = writeSave(save)
  element('storage').classList.toggle('warning', !available)
  element('storage').lastElementChild!.textContent = available ? 'Saved on this device' : 'Progress saved for this session'
}

function updateNavigation(): void {
  const focused = (document.activeElement as HTMLElement | null)?.dataset.category
  element('categories').innerHTML = categories.map(({ id, label, icon: symbol }) => {
    const locked = id === 'advanced' && save.earned.length < advancedThreshold
    return `<button class="nav-button ${category === id ? 'active' : ''} ${locked ? 'locked' : ''}" type="button" data-category="${id}" ${category === id ? 'aria-current="page"' : ''} ${locked ? 'aria-label="Advanced, locked until 8 discoveries"' : ''}>
      ${icon(symbol, 19)}<span>${label}</span>${locked ? icon('lock', 15) : ''}
    </button>`
  }).join('')
  if (focused) element('categories').querySelector<HTMLElement>(`[data-category="${focused}"]`)?.focus()
}

function updateProgress(): void {
  const count = save.earned.length
  element('top-count').textContent = `${count}/25`
  element<HTMLProgressElement>('progress-meter').value = count
  element('progress-note').textContent = count === 0 ? 'Change any setting.'
    : count === 25 ? 'All changes applied'
    : count < advancedThreshold ? `Find ${advancedThreshold - count} more to unlock Advanced.` : 'Discover every achievement.'
}

function updateUtilities(): void {
  const sound = element('real-sound')
  sound.innerHTML = `${icon(save.realMute ? 'mute' : 'speaker', 18)}<span>Sound ${save.realMute ? 'off' : 'on'}</span>`
  sound.setAttribute('aria-pressed', String(!save.realMute))
  const motion = element('motion')
  motion.innerHTML = `${icon('eye', 18)}<span>Motion</span>`
  sound.title = save.realMute ? 'Turn game sound on' : 'Mute game sound'
  motion.title = 'Reduce motion'
  motion.setAttribute('aria-label', 'Reduce motion')
  motion.setAttribute('aria-pressed', String(save.reducedMotion))
  document.documentElement.classList.toggle('reduce-motion', save.reducedMotion)
}

function refreshPreview(brightness?: number): void {
  const settings = brightness === undefined ? save.settings : { ...save.settings, brightness }
  element('preview').innerHTML = category === 'display' ? displayPreview(settings) : categoryPreview(category, settings)
}

function updateApplyLocation(): void {
  const location = element('apply-location')
  if (!location) return
  location.innerHTML = save.settings.autoOrganize
    ? `<details><summary>Recently Moved</summary><div>${button('applyMoved', 'Apply', 'primary')}</div></details>`
    : `<div class="action-row">${button('apply', 'Apply', 'primary')}</div>`
}

function renderCategory(): void {
  const descriptor = categories.find((item) => item.id === category)!
  element('category-title').textContent = descriptor.label
  element('preview-title').textContent = descriptor.label + ' preview'
  element('category-icon').innerHTML = icon(descriptor.icon, 22)
  element('category-detail').textContent = descriptor.detail
  element('controls').innerHTML = renderControls(category, save.settings)
  updateApplyLocation()
  refreshPreview()
}

function feedback(text = '', complete = false): void {
  const output = element('feedback')
  output.hidden = !text
  output.textContent = text
  if (complete) {
    output.insertAdjacentHTML('beforeend', '<progress max="100" value="100" aria-label="Notification test complete"></progress>')
  }
}

function award(id: AchievementId): void {
  if (save.earned.includes(id)) return
  save.earned.push(id)
  persist()
  updateProgress()
  if (save.earned.length === advancedThreshold) updateNavigation()
  const achievement = achievements.find(([key]) => key === id)!
  const toast = element('toast')
  toast.innerHTML = `<span class="toast-icon">${icon('trophy', 22)}</span><span><small>Achievement discovered</small><b>${achievement[2]}</b></span>`
  toast.classList.add('visible')
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 3500)
  if (save.earned.length === achievements.length) queueMicrotask(openCredits)
}

interface Choice {
  label: string
  choose?: () => void
}

function showDialog(title: string, body: string, choices: Choice[], symbol = 'info', allowRestore = true): void {
  message.innerHTML = `<div class="dialog-icon">${icon(symbol, 23)}</div>
    <h2 id="message-title">${escapeHtml(title)}</h2><p>${escapeHtml(body)}</p>
    <div class="dialog-actions"></div>`
  const actions = message.querySelector('.dialog-actions')!
  choices.forEach(({ label, choose }, index) => {
    const action = document.createElement('button')
    action.type = 'button'
    action.className = `button ${index === choices.length - 1 ? 'primary' : ''}`
    action.textContent = label
    action.onclick = () => {
      message.close()
      choose?.()
    }
    actions.append(action)
  })
  if (allowRestore) {
    actions.insertAdjacentHTML('beforebegin', button('restore', 'Restore Defaults', 'dialog-restore', 'reset'))
  }
  if (!message.open) message.showModal()
  actions.querySelector('button')?.focus()
}

function openCredits(): void {
  if (collection.open) collection.close()
  showDialog('All changes applied.', '25 of 25 achievements discovered.', [{ label: 'Back to Settings' }], 'trophy', false)
  message.querySelector('.dialog-actions')!.insertAdjacentHTML('beforebegin',
    '<div class="credits"><dl><dt>Final authority</dt><dd>You</dd><dt>Unrequested second opinions</dt><dd>The system</dd></dl><p>Thanks for adjusting.</p></div>',
  )
}

function openCollection(): void {
  collection.innerHTML = `<div class="drawer-heading"><div><h2 id="collection-title">Achievements</h2><p>${save.earned.length} of 25 discovered</p></div>
    <button type="button" class="icon-button" data-action="closeCollection" aria-label="Close achievements">${icon('close', 22)}</button></div>
    <div class="drawer-body">${categories.map(({ id, label }) => `<section><h3>${label}</h3>
      ${achievements.filter(([, group]) => group === id).map(([key, , title, clue, detail]) => {
        const earned = save.earned.includes(key)
        const revealed = save.clues.includes(key)
        return `<div class="achievement-entry"><span class="entry-icon ${earned ? 'earned' : ''}">${icon(earned ? 'trophy' : 'lock', 17)}</span>
          <div><b>${earned ? title : key === 'first' ? 'Change any setting' : 'Undiscovered'}</b>
          ${earned || revealed ? `<p>${earned ? detail : clue}</p>` : ''}
          ${!earned && !revealed && key !== 'first' ? `<button class="text-button" type="button" data-clue="${key}" aria-label="Show clue for ${label} achievement ${achievements.filter(([, group]) => group === id).findIndex(([item]) => item === key) + 1}">Show clue</button>` : ''}</div></div>`
      }).join('')}</section>`).join('')}
      ${save.earned.length === achievements.length ? button('credits', 'Replay credits', 'primary', 'trophy') : ''}
    </div>`
  if (!collection.open) collection.showModal()
}

function setSetting<K extends SettingKey>(key: K, value: Settings[K]): boolean {
  if (save.settings[key] === value) return false
  save.settings[key] = value
  persist()
  award('first')
  refreshPreview()
  return true
}

function changeSetting(key: SettingKey, value: Settings[SettingKey]): void {
  const settings = save.settings
  if (settings[key] === value) return
  if (key === 'confirmChanges' && value === false) {
    element<HTMLInputElement>(key).checked = true
    showDialog('Confirm confirmation changes?', 'Please confirm that you want to stop being asked to confirm.', [
      { label: 'Keep confirmations' },
      { label: 'End This Conversation', choose: () => {
        setSetting(key, false)
        element<HTMLInputElement>(key).checked = false
        feedback('The confirmation service has nothing further to confirm.')
        award('circle')
      } },
    ])
    return
  }
  if (category === 'advanced' && settings.confirmChanges) {
    renderCategory()
    element(key).focus()
    showDialog('Confirm this change?', 'The confirmation service would like confirmation.', [
      { label: 'Cancel' },
      { label: 'Confirm', choose: () => {
        applySetting(key, value)
        renderCategory()
        element(key).focus()
      } },
    ])
    return
  }
  applySetting(key, value)
}

function applySetting(key: SettingKey, value: Settings[SettingKey]): void {
  if (!setSetting(key, value)) return
  const settings = save.settings
  if (category === 'display') {
    if (settings.scale === '200%' && settings.resolution === '640 × 480') award('room')
    if (settings.appearance === 'Light' && settings.contrast === 0) award('light')
    if ((key === 'brightness' || key === 'autoBrightness') && !settings.autoBrightness && settings.brightness < 72) {
      showDialog('Use recommended brightness?', 'The system has chosen 72%. It would like to know if its opinion counts.', [
        { label: 'Keep my brightness', choose: () => { feedback('Preference recorded. Opinion retained.'); award('preference') } },
        { label: 'Use 72%', choose: () => { setSetting('brightness', 72); renderCategory() } },
      ], 'sun')
    }
  }

  if (key === 'recommendations' && value === false) {
    showDialog('One last recommendation', 'The system recommends turning recommendations back on.', [
      { label: 'No, thanks', choose: () => { feedback('Recommendations disabled, against recommendation.'); award('thanks') } },
      { label: 'Turn back on', choose: () => { setSetting(key, true); renderCategory() } },
    ])
  }
  if ((key === 'timeMode' || key === 'clock') && settings.timeMode === 'Manual' && settings.clock === '00:00') {
    feedback('Today has just been installed.')
    award('time')
  }
  if (key === 'autoOrganize') {
    updateApplyLocation()
    feedback(value ? 'One control moved. See Recently Moved.' : 'Controls restored to their original locations.')
  }
  if (key === 'authority' && value === 'User') {
    showDialog('Final approval requested', 'You have final authority over preferences. May the system have final approval over that?', [
      { label: 'Reject request', choose: () => { feedback('Authority assigned to User. Request denied.'); award('call') } },
      { label: 'Give system approval', choose: () => { setSetting(key, 'System'); renderCategory() } },
    ])
  }
}

function stopAlert(): void {
  window.clearTimeout(alertTimer)
  alertStatus = 'idle'
  stopSound()
}

function stopSound(): void {
  playing.forEach((oscillator) => {
    try { oscillator.stop() } catch { /* Already stopped. */ }
  })
  playing = []
}

function playTones(seconds: number, simultaneous: boolean): void {
  const settings = save.settings
  if (save.realMute || settings.muted || settings.output === 'Other Room' || seconds === 0) return
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => {})
    const now = audio.currentTime
    const count = settings.repeatAlerts ? seconds : 1
    for (let index = 0; index < count; index++) {
      for (const frequency of simultaneous && !settings.exclusive ? [523, 659] : [523]) {
        const time = now + index * 0.8
        const tone = audio.createOscillator()
        const gain = audio.createGain()
        tone.frequency.value = frequency
        gain.gain.setValueAtTime(0.0001, time)
        gain.gain.linearRampToValueAtTime(0.12 * settings.volume / 100, time + 0.025)
        gain.gain.linearRampToValueAtTime(0.0001, time + 0.25)
        tone.connect(gain).connect(audio.destination)
        tone.onended = () => { tone.disconnect(); gain.disconnect(); playing = playing.filter((item) => item !== tone) }
        playing.push(tone)
        tone.start(time)
        tone.stop(time + 0.25)
      }
    }
  } catch {
    // The preview transcript remains available if audio cannot start.
  }
}

function testSound(simultaneous: boolean): void {
  stopAlert()
  const settings = save.settings
  const seconds = parseInt(settings.soundLength, 10)
  const captions: string[] = []
  if (settings.muted) {
    captions.push('Delivered quietly per our agreement.')
    award('silent')
  }
  if (settings.output === 'Other Room') {
    captions.push('Note from the Other Room “A little louder, please.”')
    award('office')
  }
  if (seconds === 0) {
    captions.push('100% complete. Duration 0 seconds.')
    award('notes')
  } else {
    alertStatus = settings.repeatAlerts ? 'repeating' : 'playing'
    captions.push(`Playing · ${seconds} seconds${settings.repeatAlerts ? ' · repeating' : ''}.`)
    alertTimer = window.setTimeout(() => {
      alertStatus = 'idle'
      if (category === 'sound') feedback([...captions.slice(0, -1), 'Notification test complete.'].join(' '))
    }, seconds * 1000)
  }
  if (simultaneous && settings.exclusive) {
    captions.unshift('Alert 2 filed a reservation for the audio output.')
    award('exclusive')
  }
  playTones(seconds, simultaneous)
  feedback(captions.join(' '), seconds === 0)
}

function restoreDefaults(): void {
  if (message.open) message.close()
  const previous = save.settings
  const previousUpdate = save.updateDeferred
  const changed = (Object.keys(defaults) as SettingKey[]).some((key) => previous[key] !== defaults[key])
  stopAlert()
  save.settings = { ...defaults }
  save.updateDeferred = false
  persist()
  renderCategory()
  feedback('Defaults restored.')
  if (!changed) return
  showDialog('Make those changes the new defaults?', 'Your former preferences would like to be remembered as the way things have always been.', [
    { label: 'Keep factory defaults', choose: () => award('default') },
    { label: 'Reapply my preferences', choose: () => {
      save.settings = previous
      save.updateDeferred = previousUpdate
      persist()
      renderCategory()
      feedback('Custom preferences restored.')
    } },
  ], 'reset', false)
}

const actions: Record<string, () => void> = {
  fullscreen: async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await document.documentElement.requestFullscreen()
    } catch {
      feedback('Full screen is unavailable in this window.')
    }
  },
  collection: openCollection,
  closeCollection: () => collection.close(),
  credits: openCredits,
  realSound: () => {
    save.realMute = !save.realMute
    if (save.realMute) stopSound()
    updateUtilities()
    persist()
  },
  motion: () => { save.reducedMotion = !save.reducedMotion; updateUtilities(); persist() },
  restore: restoreDefaults,
  schedule: () => {
    const { schedule, start, end } = save.settings
    if (schedule === 'Dark' && start === '00:00' && end === '00:00') {
      feedback('Calendar preview · Every day is technically tonight.')
      award('tomorrow')
    } else {
      feedback(schedule === 'Off' ? 'Appearance scheduling is off.' : `Calendar preview · Dark from ${start} to ${end}.`)
    }
  },
  sound: () => testSound(false),
  twoSounds: () => testSound(true),
  dismissSound: () => {
    const repeated = alertStatus === 'repeating'
    stopAlert()
    feedback(repeated ? 'Alert dismissed. Transcript delivered instead · “Ding. Ding. Ding.”' : 'Notification dismissed.')
    if (repeated) award('thought')
  },
  clicks: () => {
    const slow = save.settings.doubleClick === 'Slowest'
    feedback(slow ? 'First click received. Second click arrived as a follow-up email.' : 'Two clicks received.')
    if (slow) award('counter')
  },
  shortcut: () => {
    const conflict = save.settings.copy === save.settings.paste
    feedback(conflict ? 'Approximately copied.' : 'Copy and Paste are mapped to different keys.')
    if (conflict) award('copy')
  },
  repeat: () => {
    const key = element<HTMLInputElement>('test-key').value.trim() || 'A'
    feedback(save.settings.keyRepeat ? [key, key, key, key + ' please', key + ' please'].join(' ') : key + ' · Key repeat is off.')
    if (save.settings.keyRepeat) award('polite')
  },
  scroll: () => {
    const { naturalScroll, reverseScroll } = save.settings
    const conflict = naturalScroll && reverseScroll
    feedback(conflict ? 'Scroll position · Nearby.' : `Scroll position · Moved ${naturalScroll || reverseScroll ? 'down' : 'up'}.`)
    if (conflict) award('nearby')
  },
  keyboard: () => {
    const missing = save.settings.layout === 'None'
    feedback(missing ? 'Handwritten note · “Sorry about the keyboard.”' : 'Keyboard test complete.')
    if (missing) award('detected')
  },
  defer: () => {
    save.updateDeferred = true
    persist()
    feedback('Update deferred until tomorrow at 09:00.')
  },
  update: () => {
    if (!save.updateDeferred) {
      feedback('There is no update scheduled. Defer an update first.')
      return
    }
    feedback('Schedule preview · Tomorrow, 09:00.')
    showDialog('It’s tomorrow already', 'Your deferred update is ready. Would you like to defer it?', [
      { label: 'Close' }, { label: 'Defer again', choose: actions.defer },
    ])
    award('later')
  },
  rename: () => {
    const field = element<HTMLInputElement>('deviceName')
    const name = field.value.trim()
    const oldName = save.settings.deviceName
    if (!name || !setSetting('deviceName', name)) {
      feedback(name ? 'That is already the device name.' : 'Enter a device name to apply it.')
      return
    }
    field.value = name
    showDialog('Keep my old name?', `The computer would like to retain “${oldName}” as a nickname.`, [
      { label: 'No nickname', choose: () => { feedback('Device renamed. Previous identity retired.'); award('rename') } },
      { label: 'Keep nickname', choose: () => feedback(`Nickname accepted · ${oldName}`) },
    ])
  },
  apply: () => feedback('Preferences applied.'),
  applyMoved: () => { feedback('Preferences applied from their new location.'); award('relocate') },
  restart: () => {
    showDialog('Restart this computer?', 'The preferences service will close and reopen.', [
      { label: 'Cancel' },
      { label: 'Restart', choose: () => {
        persist()
        renderCategory()
        feedback('Restart complete.')
        if (save.settings.rememberDialogs) showDialog('Restart this computer?', 'The system remembered this dialog exactly as requested.', [
          { label: 'Close' },
          { label: 'We Already Did This', choose: () => award('restart') },
        ], 'reset')
      } },
    ], 'reset')
  },
  diagnostics: () => {
    if (save.settings.onlineHelp) {
      feedback('Diagnostics complete. No issues found.')
      return
    }
    showDialog('1 issue found', 'Unable to ask for help.', [
      { label: 'Close' },
      { label: 'Mark resolved', choose: () => { feedback('No outstanding issues.'); award('issues') } },
    ])
  },
}

document.addEventListener('click', (event) => {
  const control = (event.target as HTMLElement).closest<HTMLElement>('button[data-category], button[data-action], button[data-clue]')
  if (!control) return
  const { category: next, action, clue } = control.dataset
  if (next) {
    if (next === 'advanced' && save.earned.length < advancedThreshold) {
      showDialog('Advanced is locked', 'Discover 8 achievements to open Advanced settings.', [{ label: 'OK' }], 'lock')
      return
    }
    if (category !== next) {
      stopAlert()
      category = next as Category
      element('controls').scrollTop = 0
      feedback()
      updateNavigation()
      renderCategory()
    }
  } else if (clue) {
    save.clues.push(clue as AchievementId)
    persist()
    const entry = control.closest('.achievement-entry')!
    const hint = document.createElement('p')
    hint.tabIndex = -1
    hint.textContent = achievements.find(([id]) => id === clue)![3]
    control.replaceWith(hint)
    hint.focus()
    hint.addEventListener('blur', () => hint.removeAttribute('tabindex'), { once: true })
    entry.classList.add('clue-revealed')
  } else if (action) {
    actions[action]?.()
  }
})

document.addEventListener('input', (event) => {
  const control = event.target as HTMLInputElement
  if (control.type !== 'range' || !control.dataset.setting) return
  control.style.setProperty('--range', `${control.value}%`)
  const result = control.parentElement?.querySelector('output')
  if (result) result.value = `${control.value}%`
  if (control.id === 'contrast') applySetting('contrast', control.valueAsNumber)
  else if (control.id === 'volume') applySetting('volume', control.valueAsNumber)
  else refreshPreview(control.valueAsNumber)
})

document.addEventListener('change', (event) => {
  const control = event.target as HTMLInputElement | HTMLSelectElement
  const key = control.dataset.setting as SettingKey | undefined
  if (!key) return
  if (control instanceof HTMLInputElement && control.type === 'range') changeSetting(key, control.valueAsNumber)
  else if (control instanceof HTMLInputElement && control.type === 'checkbox') changeSetting(key, control.checked)
  else changeSetting(key, control.value)
})

document.addEventListener('keydown', (event) => {
  if (event.isComposing || event.metaKey || event.ctrlKey || event.altKey || message.open || collection.open) return
  const target = event.target
  const typing = target instanceof HTMLElement && (target.isContentEditable || target.matches('textarea, input[type="text"]'))
  if (!typing && !event.repeat) {
    const key = event.key.toLowerCase()
    if (key === 'q' || key === 'e') {
      event.preventDefault()
      const available = categories.filter((item) => item.id !== 'advanced' || save.earned.length >= advancedThreshold)
      const current = available.findIndex((item) => item.id === category)
      const index = (current + (key === 'e' ? 1 : -1) + available.length) % available.length
      const selector = '[data-category="' + available[index].id + '"]'
      element('categories').querySelector<HTMLButtonElement>(selector)?.click()
      element('categories').querySelector<HTMLButtonElement>(selector)?.focus()
    } else if (key === 'j') {
      event.preventDefault()
      openCollection()
    }
  }
  if (category === 'system' && event.key === 'Enter' && event.target === element('deviceName')) actions.rename()
  if (category === 'input' && event.key === 'Enter' && event.target === element('test-key')) actions.repeat()
})

bindSettingSteppers()
element('full-screen').hidden = !document.fullscreenEnabled
document.addEventListener('fullscreenchange', () => {
  element('full-screen').setAttribute('aria-pressed', String(Boolean(document.fullscreenElement)))
})

updateNavigation()
updateProgress()
updateUtilities()
renderCategory()
persist()
