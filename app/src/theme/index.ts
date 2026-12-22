import { useColorScheme } from 'react-native';

import { palettes, type Colors } from './tokens';

export * from './tokens';

/** 기기 설정(라이트/다크)에 맞는 색 토큰 */
export function useColors(): Colors {
  return useColorScheme() === 'dark' ? palettes.dark : palettes.light;
}
