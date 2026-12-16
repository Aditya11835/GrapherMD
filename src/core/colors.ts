// Color helpers for text and highlight colors: reading CSS color values into "#rrggbb", converting
// between hex and hue, saturation, and value for the color picker, and choosing readable ink for a
// colored background.

export interface HsvColor {
  // 0 to 360 degrees.
  hue: number;
  // 0 to 1.
  saturation: number;
  // 0 to 1.
  value: number;
}

const HEX_COLOR = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})\s*(?:[,/]\s*[\d.]+%?\s*)?\)$/i;
const COLOR_KEYWORD = /^[a-z]{3,20}$/i;
// Above this luminance black text has more contrast than white (WCAG contrast ratios cross here).
const DARK_INK_LUMINANCE_THRESHOLD = 0.179;

function toHexByte(channel: number): string {
  return Math.round(Math.max(0, Math.min(255, channel))).toString(16).padStart(2, '0');
}

function rgbToHex(red: number, green: number, blue: number): string {
  return `#${toHexByte(red)}${toHexByte(green)}${toHexByte(blue)}`;
}

function hexChannels(hex: string): [number, number, number] {
  const digits = hex.slice(1);
  return [0, 2, 4].map((offset) => parseInt(digits.slice(offset, offset + 2), 16)) as [number, number, number];
}

// "#abc", "abc", "#aabbcc", and "rgb(...)" become "#aabbcc"; anything else is null.
export function normalizeHexColor(cssColor: string): string | null {
  const trimmedColor = cssColor.trim();
  const hexMatch = HEX_COLOR.exec(trimmedColor);
  if (hexMatch?.[1]) {
    const digits = hexMatch[1].toLowerCase();
    return digits.length === 3 ? `#${[...digits].map((digit) => digit + digit).join('')}` : `#${digits}`;
  }
  const rgbMatch = RGB_COLOR.exec(trimmedColor);
  if (!rgbMatch) return null;
  return rgbToHex(Number(rgbMatch[1]), Number(rgbMatch[2]), Number(rgbMatch[3]));
}

// Hex and rgb() values become "#rrggbb"; named colors such as "crimson" are kept as written.
export function normalizeCssColor(cssColor: string): string | null {
  const hexColor = normalizeHexColor(cssColor);
  if (hexColor) return hexColor;
  const trimmedColor = cssColor.trim().toLowerCase();
  return COLOR_KEYWORD.test(trimmedColor) ? trimmedColor : null;
}

export function hexToHsv(hex: string): HsvColor {
  const [red, green, blue] = hexChannels(hex).map((channel) => channel / 255) as [number, number, number];
  const maxChannel = Math.max(red, green, blue);
  const chroma = maxChannel - Math.min(red, green, blue);
  const saturation = maxChannel === 0 ? 0 : chroma / maxChannel;
  if (chroma === 0) return { hue: 0, saturation, value: maxChannel };
  let hueSector: number;
  if (maxChannel === red) hueSector = ((green - blue) / chroma + 6) % 6;
  else if (maxChannel === green) hueSector = (blue - red) / chroma + 2;
  else hueSector = (red - green) / chroma + 4;
  return { hue: hueSector * 60, saturation, value: maxChannel };
}

export function hsvToHex({ hue, saturation, value }: HsvColor): string {
  const channelAt = (offset: number) => {
    const position = (offset + hue / 60) % 6;
    return value - value * saturation * Math.max(0, Math.min(position, 4 - position, 1));
  };
  return rgbToHex(channelAt(5) * 255, channelAt(3) * 255, channelAt(1) * 255);
}

function relativeLuminance(hex: string): number {
  const [red, green, blue] = hexChannels(hex).map((channel) => {
    const linear = channel / 255;
    return linear <= 0.03928 ? linear / 12.92 : ((linear + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

// Which text color reads best on a background; null for named colors, whose value is not known here.
export function readableInkOn(backgroundColor: string): 'dark' | 'light' | null {
  const hexColor = normalizeHexColor(backgroundColor);
  if (!hexColor) return null;
  return relativeLuminance(hexColor) > DARK_INK_LUMINANCE_THRESHOLD ? 'dark' : 'light';
}
