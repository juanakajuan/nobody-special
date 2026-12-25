import type { CloudflareConfig } from 'cf/config';

/** Where the public game lives. There is no server code: Cloudflare only hands out the built files. */
export default {
  worker: {
    name: 'nobody-special',
    compatibilityDate: '2026-12-17',
    assets: { notFoundHandling: 'none' },
  },
} satisfies CloudflareConfig;
