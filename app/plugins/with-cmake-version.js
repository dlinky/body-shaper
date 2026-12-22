// 앱 모듈의 네이티브(C++) 빌드에 쓸 CMake 버전을 지정한다.
//
// 이유: Windows에서 C++ 중간 파일 경로가 260자를 넘는다. SDK 기본 CMake 3.22.1에 든 ninja 1.10은
// 260자를 넘으면 무조건 실패한다. 새 CMake에 든 ninja 1.12 이상은 Windows 긴 경로 설정
// (LongPathsEnabled=1)이 켜져 있으면 긴 경로를 처리한다. 지정한 버전은 Gradle이 처음 빌드할 때 받는다.
const { withAppBuildGradle } = require('expo/config-plugins');

const CMAKE_VERSION = '3.31.6';
const MARKER = '// with-cmake-version';

module.exports = function withCmakeVersion(config) {
  return withAppBuildGradle(config, (cfg) => {
    if (!cfg.modResults.contents.includes(MARKER)) {
      cfg.modResults.contents += `
${MARKER}
android {
    externalNativeBuild {
        cmake {
            version "${CMAKE_VERSION}"
        }
    }
}
`;
    }
    return cfg;
  });
};
