import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'pro.fitpulse.offline',
  appName: 'FitPulse Pro',
  webDir: 'dist-mobile',
  android: {
    allowMixedContent: false,
  },
};

export default config;
