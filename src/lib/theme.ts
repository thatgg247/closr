export const T = {
  bg: '#0e0e0d',
  shell: '#131312',
  surface: '#1e1e1c',
  card: '#232320',
  card2: '#2a2a27',
  line: '#33322e',
  ink: '#f6f3ee',
  ink2: '#c0bab0',
  muted: '#847d72',
  rose: '#FFC300',      // primary accent (gold)
  roseSoft: '#FFD60A',  // bright accent for text on dark
  onGold: '#171200',    // text color on gold buttons
  chart1: '#B38A1D',    // chart-mark gold (validated for dark surfaces)
  teal: '#1FA08E',
  good: '#3fae72',
  warn: '#d9a13b',
  gradFrom: '#FFE359',
  gradTo: '#DB9E00',
  r: 18,
};

export const fmt = (cents: number) =>
  '$' + Math.round(cents / 100).toLocaleString('en-US');

export const fmtK = (cents: number) => {
  const d = cents / 100;
  return d >= 1000 ? '$' + (d / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : fmt(cents);
};
