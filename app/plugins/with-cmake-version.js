// 모든 안드로이드 모듈(앱과 라이브러리)의 네이티브(C++) 빌드에 쓸 CMake 버전을 지정한다.
//
// 이유: Windows에서 C++ 중간 파일 경로가 260자를 넘는다. SDK 기본 CMake 3.22.1에 든 ninja 1.10은
// 260자를 넘으면 무조건 실패한다. 새 CMake에 든 ninja 1.12 이상은 Windows 긴 경로 설정
// (LongPathsEnabled=1)이 켜져 있으면 긴 경로를 처리한다. 설치 방법은 app/README.md 참고.
// 라이브러리(react-native-reanimated 등)도 각자 C++ 빌드를 하므로 루트 build.gradle에서 한꺼번에 지정한다.
const { withProjectBuildGradle } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';
const MARKER = '// with-cmake-version';

module.exports = function withCmakeVersion(config) {
  return withProjectBuildGradle(config, (cfg) => {
    const contents = cfg.modResults.contents;
    if (!contents.includes(MARKER)) {
      const block = `${MARKER}
subprojects {
    ["com.android.application", "com.android.library"].each { id ->
        plugins.withId(id) {
            android.externalNativeBuild.cmake.version = "${CMAKE_VERSION}"
        }
    }
}

`;
      // 루트 플러그인이 :app 등을 먼저 평가하므로 그보다 앞에 넣어야 한다
      const anchor = 'apply plugin: "expo-root-project"';
      if (!contents.includes(anchor)) throw new Error(`with-cmake-version: '${anchor}'를 찾지 못했다`);
      cfg.modResults.contents = contents.replace(anchor, block + anchor);
    }
    return cfg;
  });
};
