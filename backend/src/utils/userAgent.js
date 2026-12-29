// Order matters: Edge and Opera also say "Chrome", and Chrome also says "Safari".
const BROWSERS = [
  [/Edg(e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
  [/PostmanRuntime\//, 'Postman'],
];

const SYSTEMS = [
  [/iPhone|iPad/, 'iOS'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/Linux/, 'Linux'],
];

const match = (list, value, fallback) => list.find(([pattern]) => pattern.test(value))?.[1] ?? fallback;

export const parseUserAgent = (ua = '') => ({
  browser: match(BROWSERS, ua, 'Unknown browser'),
  os: match(SYSTEMS, ua, 'unknown device'),
});
