// Generic rules only: nothing here names a product, route or error sentence.

// Never click a control, or follow a link, whose name matches this.
export const DANGEROUS_NAME =
  /\b(log ?out|sign ?out|delete|remove|archive|deactivate|pay|purchase|buy|checkout|refund|transfer|subscribe|unsubscribe|send|publish|confirm payment|(submit|place) order)\b|google/i;

export const MAX_BUTTONS_PER_PAGE = 10;
export const MAX_FIELDS_PER_PAGE = 20;

// Links to files are downloads, not pages.
export const DOWNLOAD_EXTENSION =
  /\.(pdf|zip|gz|tgz|rar|7z|dmg|exe|msi|pkg|apk|csv|xlsx?|docx?|pptx?|png|jpe?g|gif|webp|svg|mp3|mp4|mov|avi|json|xml|txt)$/i;

export const SKIPPED_PROTOCOLS = ['mailto:', 'tel:', 'javascript:', 'data:', 'blob:', 'ftp:', 'file:'];

// Map containers, hidden before measuring sideways scroll.
export const MAP_SELECTOR =
  'canvas, .leaflet-container, .mapboxgl-map, .maplibregl-map, .gm-style, .ol-viewport';

export const PRIMARY_BUTTON_SELECTOR =
  'button[type="submit"], .btn-primary, .button-primary, button[class*="primary" i], a[class*="primary" i], [role="button"][class*="primary" i]';

export const LOGIN_BUTTON_NAME = /log ?in|sign ?in|continue|submit|next|enter/i;
export const VERIFY_BUTTON_NAME = /verify|confirm|continue|submit|next|log ?in|sign ?in/i;

export const OTP_PAGE_TEXT = /\b(otp|code|verification)\b/i;
export const OTP_FIELD_HINT = /otp|code|verif|one-time|token|pin/i;

export type FieldExpectation = 'invalid' | 'valid';

export interface FieldCase {
  value: string | boolean;
  expect: FieldExpectation;
}

// What the browser tells us about a control before we touch it.
export interface FieldInfo {
  tag: 'input' | 'textarea' | 'select';
  type: string;
  required: boolean;
  minLength: number;
  maxLength: number;
  inputMode: string;
  checked: boolean;
  firstRealOption: string | null;
  hasPlaceholderOption: boolean;
}

export function isOtpStyle(info: FieldInfo): boolean {
  if (info.tag !== 'input' || !['text', 'tel', 'number', 'password'].includes(info.type)) return false;
  return info.inputMode === 'numeric' || (info.maxLength >= 4 && info.maxLength <= 8);
}

// The spec's field table. An empty list means no rule applies (recorded as skip).
export function fieldCases(info: FieldInfo): FieldCase[] {
  if (info.tag === 'select') {
    if (!info.required || !info.hasPlaceholderOption || !info.firstRealOption) return [];
    return [
      { value: '', expect: 'invalid' },
      { value: info.firstRealOption, expect: 'valid' },
    ];
  }
  if (info.type === 'checkbox' || info.type === 'radio') {
    if (!info.required || info.checked) return [];
    return [
      { value: false, expect: 'invalid' },
      { value: true, expect: 'valid' },
    ];
  }
  if (isOtpStyle(info)) {
    const length = info.maxLength >= 4 && info.maxLength <= 8 ? info.maxLength : 6;
    return [
      { value: 'abcdefgh'.slice(0, length), expect: 'invalid' },
      { value: '12345678'.slice(0, length), expect: 'valid' },
    ];
  }
  switch (info.tag === 'textarea' ? 'textarea' : info.type) {
    case 'email':
      return [
        ...(info.required ? [{ value: '', expect: 'invalid' as const }] : []),
        { value: 'abc', expect: 'invalid' },
        { value: 'name@example.com', expect: 'valid' },
      ];
    case 'number':
      return [
        { value: 'abc', expect: 'invalid' },
        { value: '1', expect: 'valid' },
      ];
    case 'tel':
      return [
        { value: 'abc', expect: 'invalid' },
        { value: '0501234567', expect: 'valid' },
      ];
    case 'url':
      return [
        { value: 'abc', expect: 'invalid' },
        { value: 'https://example.com', expect: 'valid' },
      ];
    case 'password':
      if (info.minLength <= 0 && !info.required) return [];
      return [
        { value: '123', expect: 'invalid' },
        { value: '12345678', expect: 'valid' },
      ];
    case 'text':
    case 'textarea':
      if (!info.required) return [];
      return [
        { value: '', expect: 'invalid' },
        { value: 'Test', expect: 'valid' },
      ];
    default:
      return [];
  }
}

// Types the field check looks at; anything else (hidden, file, date, search...) is ignored.
export const CHECKED_INPUT_TYPES = [
  'email',
  'number',
  'tel',
  'password',
  'text',
  'url',
  'checkbox',
  'radio',
];

function segments(pathname: string): string[] {
  return pathname.split('/').filter(Boolean).map((s) => {
    try {
      return decodeURIComponent(s);
    } catch {
      return s; // a stray % is a legal path, just not valid encoding
    }
  });
}

// The module of a page: its first path segment after the prefix every page shares.
// /dashboard/users with prefix ["dashboard"] -> "users"; /dashboard itself -> "dashboard"; / -> "/".
export function moduleOf(pathname: string, prefix: string[] = []): string {
  const segs = segments(pathname);
  const shared = prefix.length > 0 && prefix.every((p, i) => segs[i] === p);
  if (!shared) return segs[0] ?? '/';
  return segs[prefix.length] ?? prefix[prefix.length - 1];
}

// Leading path segments shared by every page, e.g. ["dashboard"] for an admin app under /dashboard/*.
export function commonPrefix(pathnames: string[]): string[] {
  if (pathnames.length < 2) return [];
  const all = pathnames.map(segments);
  const prefix: string[] = [];
  for (let i = 0; all.every((segs) => segs.length > i && segs[i] === all[0][i]); i++) prefix.push(all[0][i]);
  return prefix;
}

// Elements that usually carry a form error message.
export const ERROR_NODE_SELECTOR =
  '[role="alert"], [aria-live="assertive"], .error, .invalid-feedback, .field-error, [class*="error" i], [class*="invalid" i], [id*="error" i]';

// How long a run waits for the operator before giving up.
export const OPERATOR_WAIT_MS = 15 * 60 * 1000;

// "/admin" covers /admin and everything under it, but not /administrators.
export function isExcluded(pathname: string, excluded: string[]): boolean {
  return excluded.some((path) => {
    const base = path.replace(/\/+$/, '');
    return pathname === base || pathname.startsWith(`${base}/`);
  });
}
