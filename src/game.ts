export const categories = [
  { id: 'display', label: 'Display', detail: 'Appearance, scaling, and brightness', icon: 'monitor' },
  { id: 'sound', label: 'Sound', detail: 'Output and notification audio', icon: 'speaker' },
  { id: 'input', label: 'Input', detail: 'Keyboard, shortcuts, and pointer behavior', icon: 'mouse' },
  { id: 'system', label: 'System', detail: 'Device identity, updates, and time', icon: 'chip' },
  { id: 'advanced', label: 'Advanced', detail: 'Diagnostics and system authority', icon: 'sliders' },
] as const

export type Category = typeof categories[number]['id']

export const defaults = {
  appearance: 'Dark', scale: '100%', resolution: '1920 × 1080', contrast: 80,
  autoBrightness: true, brightness: 72, schedule: 'Off', start: '18:00', end: '06:00',
  volume: 65, muted: false, output: 'Built-in Speakers', soundLength: '2 seconds',
  repeatAlerts: false, exclusive: false,
  doubleClick: 'Standard', copy: 'C', paste: 'V', keyRepeat: false,
  naturalScroll: true, reverseScroll: false, layout: 'Standard',
  recommendations: true, deviceName: 'Personal Computer', timeMode: 'Automatic', clock: '12:00',
  confirmChanges: false, autoOrganize: false, rememberDialogs: false, onlineHelp: true, authority: 'System',
}

export const achievements = [
  ['first', 'display', 'Just Looking', 'Change any setting.', 'Changed your first setting.'],
  ['room', 'display', 'Room for One', 'Make the interface as big as possible and give it the fewest pixels to work with.', 'Ran the largest interface at the lowest resolution.'],
  ['preference', 'display', 'Personal Preference', 'Turn off automatic brightness, go below the recommended level, and stand by your choice.', 'Declined the recommended brightness.'],
  ['light', 'display', 'Light Work', 'See how little contrast Light appearance can get away with.', 'Used Light appearance at minimum contrast.'],
  ['tomorrow', 'display', 'Tomorrow Looks Dark', 'Try scheduling Dark appearance from midnight to midnight, then preview the schedule.', 'Previewed a full day of scheduled darkness.'],
  ['silent', 'sound', 'Silent Agreement', 'Listen to a notification with system sounds muted.', 'Tested a muted notification.'],
  ['thought', 'sound', 'Hold That Thought', 'Ask alerts to repeat, then dismiss one before it finishes. The test panel shows when it is playing.', 'Dismissed a repeating alert while it was playing.'],
  ['office', 'sound', 'Head Office', 'Try playing a notification through the speakers in the Other Room.', 'Sent a test notification to the Other Room.'],
  ['notes', 'sound', 'No Notes', 'Set the notification length to nothing, then see how long it takes to play.', 'Tested a zero-length notification.'],
  ['exclusive', 'sound', 'One Thing at a Time', 'With exclusive audio enabled, send two alerts at once.', 'Tested two alerts with exclusive audio enabled.'],
  ['counter', 'input', 'Counteroffer', 'At the slowest double-click speed, send exactly two clicks in the test panel.', 'Sent two clicks using the slowest timing preset.'],
  ['copy', 'input', 'Do You Copy?', 'Give Copy and Paste a key in common, then test the shortcuts.', 'Tested Copy and Paste on the same key.'],
  ['polite', 'input', 'Polite Keyboard', 'Enable key repeat and ask the test key to repeat itself.', 'Repeated a key with key repeat enabled.'],
  ['nearby', 'input', 'Scroll Position Unknown', 'Try enabling both scroll direction options before scrolling the preview.', 'Tested natural scrolling and reversed direction together.'],
  ['detected', 'input', 'Keyboard Detected', 'Try a keyboard test with no layout selected.', 'Tested a keyboard with its layout set to None.'],
  ['later', 'system', 'Later Means Later', 'Defer the update, then preview the time you deferred it to.', 'Previewed the scheduled time of a deferred update.'],
  ['thanks', 'system', 'No, Thanks Again', 'Turn recommendations off and turn down the last recommendation.', 'Declined the recommendation to enable recommendations.'],
  ['rename', 'system', 'Your Computer, Allegedly', 'Apply a new device name and refuse to keep the old one around.', 'Renamed the device and declined the old nickname.'],
  ['time', 'system', 'Local Time', 'Switch to manual time and set the clock to midnight.', 'Manually set the clock to 00:00.'],
  ['default', 'system', 'Default Denied', 'Change a setting, restore defaults, and refuse the final proposal.', 'Restored defaults and kept the factory defaults.'],
  ['circle', 'advanced', 'Circle Back', 'Turn on confirmations, then try turning them back off. Read the last choice carefully.', 'Ended the confirmation about confirmations.'],
  ['relocate', 'advanced', 'Where It Belongs', 'Organize settings automatically and look for the missing button under Recently Moved.', 'Applied changes from the relocated button.'],
  ['restart', 'advanced', 'Clean Restart', 'Ask the computer to remember open dialogs, restart, and tell it you already did that.', 'Dismissed a restart dialog that survived a restart.'],
  ['issues', 'advanced', 'No Outstanding Issues', 'Run diagnostics with Online Help off, then resolve what it finds.', 'Resolved the diagnostic issue caused by disabling Online Help.'],
  ['call', 'advanced', 'Your Call', 'Take authority over preferences and refuse to ask for final approval.', 'Kept final authority over preferences.'],
] as const satisfies readonly (readonly [string, Category, string, string, string])[]

export type AchievementId = typeof achievements[number][0]
export type Settings = typeof defaults
export type SettingKey = keyof Settings

export const advancedThreshold = 8
const storageKey = 'settings-the-game-v1'

export interface Save {
  settings: Settings
  earned: AchievementId[]
  clues: AchievementId[]
  realMute: boolean
  reducedMotion: boolean
  updateDeferred: boolean
}

export function readSave(): Save {
  const fresh: Save = {
    settings: { ...defaults }, earned: [], clues: [],
    realMute: true, reducedMotion: false, updateDeferred: false,
  }

  try {
    const raw = localStorage.getItem(storageKey)
    if (!raw) return fresh
    const saved = JSON.parse(raw) as Partial<Save> | null
    if (!saved) return fresh
    const validIds = new Set<string>(achievements.map(([id]) => id))
    const readIds = (ids: unknown) => Array.isArray(ids)
      ? [...new Set(ids.filter((id): id is AchievementId => typeof id === 'string' && validIds.has(id)))]
      : []
    const compatibleSettings = Object.fromEntries(
      Object.entries(defaults).map(([key, fallback]) => {
        const value = saved.settings?.[key as SettingKey]
        return [key, typeof value === typeof fallback ? value : fallback]
      }),
    ) as Settings
    return {
      settings: compatibleSettings,
      earned: readIds(saved.earned),
      clues: readIds(saved.clues),
      realMute: typeof saved.realMute === 'boolean' ? saved.realMute : fresh.realMute,
      reducedMotion: saved.reducedMotion === true,
      updateDeferred: saved.updateDeferred === true,
    }
  } catch {
    return fresh
  }
}

export function writeSave(save: Save): boolean {
  try {
    localStorage.setItem(storageKey, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}
