export const T = {
  bg: '#e9eef6',
  shell: '#ffffff',
  surface: '#f6f8fc',
  card: '#ffffff',
  card2: '#f1f4fa',
  line: '#dfe6f0',
  ink: '#132033',
  ink2: '#3f5570',
  muted: '#7c8ba0',
  rose: '#1F6FEB',      // primary accent (blue)
  roseSoft: '#1450C8',  // deep accent for text on white
  onGold: '#ffffff',    // text color on blue buttons
  chart1: '#1F6FEB',    // chart-mark blue (validated for light surfaces)
  teal: '#B8860B',      // residuals amber (validated pair with chart1)
  good: '#15803d',
  warn: '#b45309',
  gradFrom: '#4AA8FF',
  gradTo: '#1450C8',
  r: 18,
};

export const fmt = (cents: number) =>
  '$' + Math.round(cents / 100).toLocaleString('en-US');

export const fmtK = (cents: number) => {
  const d = cents / 100;
  return d >= 1000 ? '$' + (d / 1000).toFixed(1).replace(/\.0$/, '') + 'k' : fmt(cents);
};
