/*
 * ─────────────────────────────────────────────────────────────
 *  Everything you'd want to change lives in this one file.
 *  Paths are relative to /public (e.g. 'media/bg.mp4' → public/media/bg.mp4).
 *  Search for "TODO(you)".
 * ─────────────────────────────────────────────────────────────
 */

export type Status = 'online' | 'idle' | 'dnd' | 'offline'
export type IconName = 'github' | 'discord' | 'instagram' | 'telegram' | 'tiktok' | 'x' | 'mail' | 'link' | 'pen' | 'folder' | 'star' | 'wallet'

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

  /**
   * Tip jar: a wallet button on the card that shows your address with a QR code and a copy button.
   * Public address only, never your seed phrase or private key. Empty list = no button.
   * Several coins show as tabs.
   */
  tips: [
    // most used worldwide first
    { coin: 'BTC', address: 'bc1qwf39a5vfgt7l2xkfalukvcqtnpjx5pjytcp775', network: 'bitcoin network' },
    { coin: 'ETH', address: '0x3D692f98Fc205808Ae8d9E90853377fd3F71895E', network: 'ethereum network' },
    { coin: 'USDT', address: '0x3D692f98Fc205808Ae8d9E90853377fd3F71895E', network: 'ERC-20 on ethereum only' },
    { coin: 'SOL', address: 'GaUkuN73ow4CBZHBWCMGxAPuNi1SpCvf7Bytrf2S6izC', network: 'solana network' },
    { coin: 'LTC', address: 'Ld6C7Pb2aSGi3FqF4JT7A6euWSwEcEBFQS', network: 'litecoin network' },
  ] as Wallet[],

  /**
   * Projects, as cards fanned out behind your profile card (first = on top). Up to 5 show. Empty list = none.
   *  - repo: 'owner/name' on GitHub. Shows live stars and when you last pushed. Optional.
   *  - href: where clicking goes. Defaults to the repo page.
   *  - emoji: the little picture on the left.
 *  - note: small label instead of the open button, e.g. for a private repo (then leave out repo/href).
   */
  projects: [
    {
      title: 'this website',
      description: 'a profile card that follows my discord live, shows what im playing on soundcloud, and goes dark at night',
      emoji: '🪪',
      tags: ['react', 'vite', 'lanyard'],
      repo: 'zic1/portfolio',
    },
    {
      title: 'relay',
      description: 'desktop ai coding app that works with any model: claude, gpt, gemini, local ollama. editor, terminals, agents that ask before they touch anything',
      emoji: '🛰️',
      tags: ['rust', 'tauri', 'react'],
      repo: 'zic1/relay',
    },
    {
      title: 'FramR',
      description: 'ai photography assistant for android. pick a photo, get a score with what works and what to fix. live camera guidance next',
      emoji: '📸',
      tags: ['react native', 'expo', 'supabase'],
      note: 'private · wip',
    },
  ] as Project[],
}

export interface Wallet {
  /** Short name shown on the tab, e.g. 'ETH', 'SOL', 'BTC'. */
  coin: string
  address: string
  /** Optional, e.g. 'ethereum, base or arbitrum', shown under the address so people send it on the right chain. */
  network?: string
}

export interface Project {
  title: string
  description: string
  emoji?: string
  tags?: string[]
  repo?: string
  href?: string
  note?: string
}
