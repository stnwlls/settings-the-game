import { categories, type Category, type SettingKey, type Settings } from './game'
import { icon } from './icons'

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char] ?? char
  ))
}

export function button(action: string, text: string, style = '', symbol = ''): string {
  return `<button type="button" class="button ${style}" data-action="${action}">${symbol ? icon(symbol, 17) : ''}${text}</button>`
}

function row(key: SettingKey, label: string, detail: string, control: string): string {
  return `<div class="setting-row"><div class="setting-copy"><label for="${key}">${label}</label><p id="${key}-detail">${detail}</p></div>${control}</div>`
}

function select(settings: Settings, key: SettingKey, label: string, detail: string, choices: string[]): string {
  const step = (previous: boolean) => `<button type="button" class="step-button step-${previous ? 'prev' : 'next'}"
    data-step="${previous ? -1 : 1}" aria-controls="${key}" aria-label="${previous ? 'Previous' : 'Next'} value for ${label.toLowerCase()}">${icon('chevron', 14)}</button>`
  return row(key, label, detail, `<div class="select-wrap">${step(true)}<select id="${key}" data-setting="${key}" aria-describedby="${key}-detail">
    ${choices.map((choice) => `<option${settings[key] === choice ? ' selected' : ''}>${choice}</option>`).join('')}
  </select>${step(false)}</div>`)
}

export function bindSettingSteppers(): void {
  const controls = document.getElementById('controls')!
  controls.addEventListener('click', (event) => {
    const button = event.target instanceof Element && event.target.closest<HTMLButtonElement>('button[data-step]')
    if (!button) return
    const select = button.parentElement!.querySelector('select')!
    stepSelect(select, Number(button.dataset.step))
  })
  controls.addEventListener('keydown', (event) => {
    if (!(event.target instanceof HTMLSelectElement) || event.altKey || event.ctrlKey || event.metaKey) return
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    stepSelect(event.target, event.key === 'ArrowLeft' ? -1 : 1)
  })
}

function stepSelect(select: HTMLSelectElement, direction: number): void {
  const count = select.options.length
  select.selectedIndex = (select.selectedIndex + direction + count) % count
  select.dispatchEvent(new Event('input', { bubbles: true }))
  select.dispatchEvent(new Event('change', { bubbles: true }))
}

function toggle(settings: Settings, key: SettingKey, label: string, detail: string): string {
  return row(key, label, detail, `<input class="switch" type="checkbox" role="switch" id="${key}" data-setting="${key}" aria-describedby="${key}-detail"${settings[key] ? ' checked' : ''}>`)
}

function slider(settings: Settings, key: SettingKey, label: string, detail: string): string {
  return row(key, label, detail, `<div class="range">
    <input id="${key}" type="range" min="0" max="100" value="${settings[key]}" data-setting="${key}" style="--range: ${settings[key]}%" aria-describedby="${key}-detail">
    <output for="${key}">${settings[key]}%</output>
  </div>`)
}

function section(name: string, controls: string): string {
  return `<section class="setting-group"><h2>${name}</h2><div class="setting-list">${controls}</div></section>`
}

function actions(...buttons: string[]): string {
  return `<div class="action-row">${buttons.join('')}</div>`
}

const hours = Array.from({ length: 24 }, (_, hour) => `${String(hour).padStart(2, '0')}:00`)

export function renderControls(category: Category, settings: Settings): string {
  switch (category) {
    case 'display':
      return section('Appearance',
        select(settings, 'appearance', 'Appearance', 'Choose a theme for the system preview.', ['Dark', 'Light']) +
        select(settings, 'scale', 'Interface scale', 'Change the size of text and controls.', ['100%', '125%', '150%', '200%']) +
        select(settings, 'resolution', 'Preview resolution', 'Set the virtual display resolution.', ['640 × 480', '1280 × 720', '1920 × 1080']) +
        slider(settings, 'contrast', 'Contrast', 'Adjust the contrast of the preview.'),
      ) + section('Brightness',
        toggle(settings, 'autoBrightness', 'Automatic brightness', 'Let the system choose a brightness level.') +
        slider(settings, 'brightness', 'Brightness level', 'Recommended level is 72%.'),
      ) + section('Appearance schedule',
        select(settings, 'schedule', 'Schedule', 'Switch appearance on a schedule.', ['Off', 'Dark']) +
        select(settings, 'start', 'Start time', 'When the schedule starts.', hours) +
        select(settings, 'end', 'End time', 'When the schedule ends.', hours) +
        actions(button('schedule', 'Preview schedule')),
      )
    case 'sound':
      return section('Output',
        select(settings, 'output', 'Output device', 'Choose where the simulated computer sends sound.', ['Built-in Speakers', 'Other Room']) +
        slider(settings, 'volume', 'Output volume', 'Set the level of the simulated speaker.') +
        toggle(settings, 'muted', 'Mute system sounds', 'Silence sounds from the simulated computer.'),
      ) + section('Notifications',
        select(settings, 'soundLength', 'Notification length', 'Set how long the test alert plays.', ['0 seconds', '2 seconds', '5 seconds']) +
        toggle(settings, 'repeatAlerts', 'Repeat alerts', 'Repeat the notification tone while it plays.') +
        toggle(settings, 'exclusive', 'Exclusive audio', 'Give one alert sole access to the audio output.') +
        actions(button('sound', 'Play notification', 'primary', 'speaker'), button('twoSounds', 'Play two together'), button('dismissSound', 'Dismiss alert')),
      )
    case 'input':
      return section('Pointer',
        select(settings, 'doubleClick', 'Double-click speed', 'Set the interval for a simulated double-click.', ['Slowest', 'Standard', 'Fast']) +
        actions(button('clicks', 'Send Two Clicks')) +
        toggle(settings, 'naturalScroll', 'Natural scrolling', 'Move content with the simulated scroll gesture.') +
        toggle(settings, 'reverseScroll', 'Reverse direction', 'Invert the simulated scrolling direction.') +
        actions(button('scroll', 'Scroll test')),
      ) + section('Keyboard',
        select(settings, 'layout', 'Keyboard layout', 'Choose the layout used by the test panel.', ['Standard', 'Alternate', 'None']) +
        toggle(settings, 'keyRepeat', 'Key repeat', 'Repeat a character while a test key is held.') +
        `<div class="action-row"><label class="test-key-label" for="test-key">Test key</label><input type="text" id="test-key" value="A" maxlength="1" autocomplete="off">${button('repeat', 'Repeat test key')}${button('keyboard', 'Test keyboard')}</div>`,
      ) + section('Shortcuts',
        select(settings, 'copy', 'Copy key', 'Choose a key for simulated copying.', ['C', 'V', 'X']) +
        select(settings, 'paste', 'Paste key', 'Choose a key for simulated pasting.', ['C', 'V', 'X']) +
        actions(button('shortcut', 'Test shortcuts')),
      )
    case 'system':
      return section('Device',
        row('deviceName', 'Device name', 'Give this simulated computer a name.', `<input type="text" id="deviceName" maxlength="36" value="${escapeHtml(settings.deviceName)}" aria-describedby="deviceName-detail">`) +
        actions(button('rename', 'Apply device name')) +
        toggle(settings, 'recommendations', 'Recommendations', 'Allow the system to suggest changes.'),
      ) + section('Updates',
        actions(button('defer', 'Defer update'), button('update', 'Preview schedule')),
      ) + section('Date & time',
        select(settings, 'timeMode', 'Date and time', 'Choose how the simulated clock is set.', ['Automatic', 'Manual']) +
        select(settings, 'clock', 'Test clock', 'Choose a time for the simulated clock.', hours),
      )
    case 'advanced':
      return section('Preferences',
        toggle(settings, 'confirmChanges', 'Confirm all changes', 'Ask for confirmation before applying Advanced preferences.') +
        toggle(settings, 'autoOrganize', 'Automatic organization', 'Let the system organize the controls.') +
        select(settings, 'authority', 'Preference authority', 'Choose who gets the final say on your preferences.', ['System', 'User']) +
        `<div id="apply-location"></div>`,
      ) + section('Maintenance',
        toggle(settings, 'rememberDialogs', 'Remember open dialogs', 'Restore open dialogs after a simulated restart.') +
        toggle(settings, 'onlineHelp', 'Online Help', 'Allow simulated diagnostics to consult help.') +
        actions(button('restart', 'Restart computer', '', 'reset'), button('diagnostics', 'Run diagnostics')),
      )
  }
}

export function displayPreview(settings: Settings): string {
  const light = settings.appearance === 'Light'
  const cramped = settings.scale === '200%' && settings.resolution === '640 × 480'
  const lowContrast = light && settings.contrast === 0
  const brightness = settings.autoBrightness ? 72 : settings.brightness
  const sceneBrightness = ((light ? 0.6 : 0.28) + brightness / 100).toFixed(2)
  const sceneContrast = (0.36 + settings.contrast * 0.008).toFixed(2)
  const zoom = settings.resolution === '640 × 480' ? 1.6 : settings.resolution === '1280 × 720' ? 1.2 : 1
  const hudScale = Number.parseInt(settings.scale, 10) / 100
  const message = cramped ? 'MORE' : lowContrast ? 'Trust us, it’s there.' : ''
  return `<div class="desktop-preview calibration-preview" style="--scene-brightness: ${sceneBrightness}; --scene-contrast: ${sceneContrast}; --scene-zoom: ${zoom}; --hud-scale: ${hudScale}">
    <div class="calibration-scene" role="img" aria-label="Alpine landscape display calibration scene"></div>
    <div class="calibration-frame" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    ${message ? `<strong class="calibration-message">${message}</strong>` : '<i class="calibration-reticle" aria-hidden="true"></i>'}
  </div>
  <div class="preview-meta"><span>${escapeHtml(settings.resolution)}</span><span>${escapeHtml(settings.scale)} scale</span></div>`
}

export function categoryPreview(category: Exclude<Category, 'display'>, settings: Settings): string {
  const descriptor = categories.find((item) => item.id === category)!
  const content = {
    sound: [settings.output, settings.muted ? 'System sounds muted' : `${settings.volume}% output volume`],
    input: ['Input ready', `${settings.layout} keyboard layout`],
    system: [escapeHtml(settings.deviceName), settings.timeMode === 'Manual' ? `${settings.clock} · Manual clock` : 'Automatic clock'],
    advanced: ['Preferences service', `Authority · ${settings.authority}`],
  }[category]
  return `<div class="service-preview ${category}"><span class="service-icon">${icon(descriptor.icon, 27)}</span>
    <b>${content[0]}</b><span>${content[1]}</span></div>`
}
