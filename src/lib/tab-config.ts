export type TabConfigEntry = {
  label: string;
  ios: string;
  android: string;
  web: string;
};

export const TAB_CONFIG: Record<string, TabConfigEntry> = {
  today: {
    label: 'Today',
    ios: 'house.fill',
    android: 'home',
    web: 'home',
  },
  week: {
    label: 'Week',
    ios: 'calendar',
    android: 'calendar_month',
    web: 'calendar_month',
  },
  month: {
    label: 'Month',
    ios: 'chart.bar.fill',
    android: 'bar_chart',
    web: 'bar_chart',
  },
  family: {
    label: 'Family',
    ios: 'person.2.fill',
    android: 'groups',
    web: 'groups',
  },
  pro: {
    label: 'Pro',
    ios: 'sparkles',
    android: 'auto_awesome',
    web: 'auto_awesome',
  },
};
