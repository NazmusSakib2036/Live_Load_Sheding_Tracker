import { create } from 'zustand';

const getSystemTheme = () =>
  window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

const applyTheme = (theme) => {
  const resolved = theme === 'system' ? getSystemTheme() : theme;
  document.documentElement.setAttribute('data-theme', resolved);
};

const storedTheme = localStorage.getItem('ls_theme') || 'dark';
applyTheme(storedTheme);

const useStore = create((set, get) => ({
  // Map reports
  reports: [],
  filter: 'all', // 'all' | 'on' | 'off'

  // Stats
  stats: { total: 0, activeOutages: 0, powerOn: 0 },

  // UI state
  language: 'en', // 'en' | 'bn'
  theme: storedTheme, // 'dark' | 'light' | 'system'
  isConnected: false,
  isLive: true,
  showFeed: true,
  feedCount: 0,

  // Report modal
  reportModal: { open: false, lat: null, lng: null, areaName: '' },

  // Feed items
  feedItems: [],

  // Actions
  setReports: (reports) => set({ reports }),

  addReport: (report) => set((state) => {
    const exists = state.reports.find(r => r.id === report.id);
    if (exists) return state;

    const newFeedItem = {
      ...report,
      feedId: `${report.id}-${Date.now()}`
    };

    return {
      reports: [report, ...state.reports].slice(0, 500),
      feedItems: [newFeedItem, ...state.feedItems].slice(0, 50),
      feedCount: state.feedCount + 1
    };
  }),

  removeReport: (id) => set((state) => ({
    reports: state.reports.filter(r => r.id !== id)
  })),

  setStats: (stats) => set({ stats }),

  setFilter: (filter) => set({ filter }),

  setTheme: (theme) => {
    localStorage.setItem('ls_theme', theme);
    applyTheme(theme);
    set({ theme });
  },

  toggleLanguage: () => set((state) => ({
    language: state.language === 'en' ? 'bn' : 'en'
  })),

  setLanguageManually: (lang) => set({ language: lang }),

  setConnected: (isConnected) => set({ isConnected }),

  toggleFeed: () => set((state) => ({
    showFeed: !state.showFeed,
    feedCount: 0
  })),

  openReportModal: (lat, lng, areaName = '') => set({
    reportModal: { open: true, lat, lng, areaName }
  }),

  closeReportModal: () => set({
    reportModal: { open: false, lat: null, lng: null, areaName: '' }
  }),

  getFilteredReports: () => {
    const { reports, filter } = get();
    if (filter === 'all') return reports;
    return reports.filter(r => r.status === filter);
  }
}));

export default useStore;
