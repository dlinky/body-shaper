/**
 * 디자인 토큰. 화면과 컴포넌트는 색, 글자, 간격을 여기 값으로만 쓴다.
 */

const light = {
  background: '#F4F5F7',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEEF1',
  border: '#E1E4E8',
  text: '#15171A',
  textSecondary: '#5E6570',
  textTertiary: '#8B929C',
  accent: '#2F6BFF',
  accentSoft: '#E3EBFF',
  onAccent: '#FFFFFF',
  success: '#1F9D55',
  warning: '#D97A00',
  danger: '#D93A3A',
  /** 입력하지 않은 칸 표시 (연한 빨강) */
  empty: '#FDECEC',
};

const dark: typeof light = {
  background: '#0F1114',
  surface: '#181B20',
  surfaceAlt: '#22262C',
  border: '#2C3138',
  text: '#F2F4F7',
  textSecondary: '#A4ABB5',
  textTertiary: '#6F7782',
  accent: '#5B8CFF',
  accentSoft: '#1D2A4A',
  onAccent: '#FFFFFF',
  success: '#3CC47C',
  warning: '#F2A33A',
  danger: '#F26464',
  empty: '#3A2022',
};

export const palettes = { light, dark };
export type Colors = typeof light;
export type ColorName = keyof Colors;

export const fontFamily = 'Pretendard';

/** 글자 크기와 굵기. display는 체중, 횟수, 타이머 같은 핵심 숫자용이다. */
export const typography = {
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  label: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  title: { fontSize: 20, lineHeight: 28, fontWeight: '700' },
  headline: { fontSize: 28, lineHeight: 36, fontWeight: '700' },
  display: { fontSize: 44, lineHeight: 52, fontWeight: '700' },
} as const;
export type TypographyVariant = keyof typeof typography;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** 운동 중에도 누르기 쉬운 최소 터치 크기 */
export const minTouch = 48;
