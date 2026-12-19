/*
 * ─────────────────────────────────────────────────────────────
 *  Everything you'd want to change lives in this one file.
 *  Paths are relative to /public (e.g. 'media/bg.mp4' → public/media/bg.mp4).
 *  Search for "TODO(you)".
 * ─────────────────────────────────────────────────────────────
 */

export type Status = 'online' | 'idle' | 'dnd' | 'offline'
export type IconName = 'github' | 'discord' | 'instagram' | 'telegram' | 'tiktok' | 'x' | 'mail' | 'link' | 'pen'

export interface Social {
  label: string
  href: string
  icon: IconName
}

export const config = {
  /** Text on the splash screen. */
  enterText: 'click to enter',

  /**
   * Full-screen background.
   *  - { type: 'video', src: 'media/bg.mp4' }  looping muted video (mp4/webm)
   *  - { type: 'image', src: 'media/bg.jpg' }
   *  - { type: 'scene' }                       built-in animated manga-style summer field
   */
  wallpaper: { type: 'video', src: 'media/bg.mp4' } as { type: 'scene' } | { type: 'video' | 'image'; src: string },

  /**
   * Guestbook. Paste your Cloudflare worker address here after deploying it (see guestbook/README.md),
   * e.g. 'https://guestbook.yourname.workers.dev'. Empty = no guestbook button on the live site.
   * The dev server uses the local test server (npm run dev in guestbook/) automatically.
   */
  guestbook: {
    url: '',
  },

  /** Your clock. Shown on the card ("1:22 am for me") and used for night mode. */
  time: {
    /** IANA timezone name. Read from this computer's clock. */
    timezone: 'Europe/Stockholm',
    /** true: "1:22 am", false: "01:22" */
    hour12: true,
  },

  /**
   * Night mode: between these hours (your time) the whole page inverts to dark,
   * banner and video included. Photos (avatar, song covers, emoji) stay normal.
   * mode: 'auto' follows your clock, 'always' / 'never' force it.
   * Preview any time by adding ?night or ?day to the address.
   */
  night: {
    mode: 'auto' as 'auto' | 'always' | 'never',
    from: 22, // 10 pm
    to: 6, // 6 am
  },

  /** Visual extras. Both switch themselves off for people who ask their system for reduced motion. */
  effects: {
    /** Rain falling over the background (behind the card). */
    rain: true,
    /** How heavy: 0.5 drizzle, 1 normal, 2 downpour. */
    rainAmount: 1,
    /** Custom cursor with a motion-blur trail (mouse/trackpad only, not touch). */
    cursorBlur: true,
  },

  /**
   * Live Discord sync. When Lanyard tracks this ID, the card mirrors your Discord:
   * display name, username, avatar, avatar frame (decoration), server tag, public badges,
   * online/idle/dnd/offline status, custom status, and what you're playing or listening to.
   * Needs you to be in Lanyard's server: https://discord.gg/lanyard (just join, nothing else).
   * Anything Discord doesn't provide (or everything, before you join) falls back to `profile` below.
   */
  discord: {
    id: '1571294342319054900',
    /** Use your Discord avatar instead of profile.avatar when live. */
    useDiscordAvatar: true,
    /** Show what you're playing / listening to on Discord (games, Spotify). */
    showActivity: false,
    /** Show your Discord custom status (the text + emoji). */
    showCustomStatus: true,
  },

  /** Fallback values (and the parts Discord doesn't expose: bio, banner, tags). */
  profile: {
    displayName: 'zic',
    username: 'zic1',
    /**
     * Shown under the handle. Discord doesn't share your About Me, so set it here,
     * or live from the Tampermonkey menu ("Set site bio"), which wins over this. '' hides it.
     */
    bio: '',
    status: 'online' as Status,
    /** Leave '' to use a generated avatar. TODO(you): e.g. 'media/avatar.png' */
    avatar: 'media/avatar.jpg',
    /** Leave '' for a soft gradient banner. TODO(you): e.g. 'media/banner.gif' */
    banner: 'media/banner.jpg',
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

}
