export interface CapacitorAppConfig {
  appId: string;
  appName: string;
  webDir: string;
  server?: {
    url?: string;
    cleartext?: boolean;
  };
  plugins?: Record<string, any>;
}

const config: CapacitorAppConfig = {
  appId: "com.personalrecordstracker.app",
  appName: "2027 Goals Command Center",
  webDir: "out",
  server: {
    url: process.env.NEXT_PUBLIC_APP_URL || "http://10.0.2.2:3030",
    cleartext: true,
  },
  plugins: {
    LocalNotifications: {
      smallIcon: "ic_stat_icon_config_sample",
      iconColor: "#6366f1",
      sound: "alarm_urgent.wav",
    },
  },
};

export default config;
