import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'edu.iul.vcportal',
  appName: 'AIU VC Meet',
  webDir: 'out',
  // To wrap your live deployed Next.js URL instead of a static export,
  // set CAPACITOR_SERVER_URL or uncomment the server block below:
  ...(process.env.CAPACITOR_SERVER_URL
    ? {
        server: {
          url: process.env.CAPACITOR_SERVER_URL,
          cleartext: false,
        },
      }
    : {}),
  ios: {
    contentInset: 'always',
  },
};

export default config;
