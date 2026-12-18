/*
 * ─────────────────────────────────────────────────────────────
 *  Everything you'd want to change lives in this one file.
 *  Paths are relative to /public (e.g. 'media/bg.mp4' → public/media/bg.mp4).
 *  Search for "TODO(you)".
 * ─────────────────────────────────────────────────────────────
 */

export type Status = 'online' | 'idle' | 'dnd' | 'offline'
export type IconName = 'github' | 'discord' | 'instagram' | 'telegram' | 'tiktok' | 'x' | 'mail' | 'link'

export interface Social {
  label: string
  href: string
  icon: IconName
}

export const config = {
  /** Text on the splash screen. Clicking it unlocks audio (browsers need a click first). */
  enterText: 'click to enter',

  /**
   * Full-screen background.
   *  - { type: 'video', src: 'media/bg.mp4' }  looping muted video (mp4/webm)
   *  - { type: 'image', src: 'media/bg.jpg' }
   *  - { type: 'scene' }                       built-in animated manga-style summer field
   */
  wallpaper: { type: 'video', src: 'media/bg.mp4' } as { type: 'scene' } | { type: 'video' | 'image'; src: string },

  profile: {
    displayName: 'zic',
    username: 'zic1',
    /** Shown under the handle. Keep it to a line. */
    bio: 'building things, breaking things, shipping some of them.',
    status: 'online' as Status,
    /** Leave '' to use a generated avatar. TODO(you): e.g. 'media/avatar.png' */
    avatar: 'media/avatar.jpg',
    /** Leave '' for a soft gradient banner. TODO(you): e.g. 'media/banner.gif' */
    banner: '',
    /** Small tags beside the name (short words or emoji). */
    badges: ['dev', 'sec'],
  },

  /** The "currently" row at the bottom of the card. Set to null to hide it. */
  activity: {
    label: 'currently building',
    title: 'this website',
    detail: 'v2, the card one',
    progress: 80, // 0–100, or null to hide the bar
    href: 'https://github.com/zic1/portfolio',
  } as { label: string; title: string; detail: string; progress: number | null; href?: string } | null,

  /** Icon buttons on the card. Order = order shown. */
  socials: [
    { label: 'GitHub', href: 'https://github.com/zic1', icon: 'github' },
    // TODO(you): replace the placeholders with your real accounts.
    // Discord: Settings → Advanced → Developer Mode on, then right-click yourself → Copy User ID.
    { label: 'Discord', href: 'https://discord.com/users/1571294342319054900', icon: 'discord' },
    // { label: 'Instagram', href: 'https://instagram.com/YOUR_IG', icon: 'instagram' },
    { label: 'Telegram', href: 'https://t.me/mmxmxmxmx', icon: 'telegram' },
    // { label: 'X', href: 'https://x.com/your_handle', icon: 'x' },
    // { label: 'Email', href: 'mailto:you@example.com', icon: 'mail' },
  ] as Social[],

  /**
   * Background music + optional synced lyrics. Leave src '' to hide the player.
   * TODO(you): put a song you have the rights to use in public/music/ and set src.
   * lyrics: an .lrc file ("[mm:ss.xx] line" per line) shown big in the centre, in time.
   */
  music: {
    src: '', // e.g. 'music/song.mp3'
    cover: '', // e.g. 'music/cover.jpg'
    title: '',
    lyrics: '', // e.g. 'music/song.lrc'
    volume: 0.5,
  },
}
