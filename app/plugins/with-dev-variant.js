// 개발 빌드(debug)를 릴리스 앱과 따로 설치되게 한다.
// - 패키지: com.example.bodyshaper.dev (applicationIdSuffix)
// - 앱 이름: "BodyShaper Dev" (debug 소스셋의 strings.xml이 main의 app_name을 덮는다)
// 릴리스 빌드는 app.json 그대로(com.example.bodyshaper, "BodyShaper")다. R9 문서 4절.
const fs = require('fs');
const path = require('path');
const { withAppBuildGradle, withDangerousMod } = require('expo/config-plugins');

const SUFFIX = '.dev';
const DEV_NAME = 'BodyShaper Dev';
const MARKER = '// with-dev-variant';

function withSuffix(config) {
  return withAppBuildGradle(config, (cfg) => {
    const contents = cfg.modResults.contents;
    if (contents.includes(MARKER)) return cfg;
    // buildTypes 안의 debug 블록 첫 줄에 넣는다
    const re = /(buildTypes\s*\{\s*debug\s*\{)/;
    if (!re.test(contents)) throw new Error('with-dev-variant: buildTypes.debug 블록을 찾지 못했다');
    cfg.modResults.contents = contents.replace(re, `$1\n            ${MARKER}\n            applicationIdSuffix "${SUFFIX}"`);
    return cfg;
  });
}

function withDevName(config) {
  return withDangerousMod(config, [
    'android',
    async (cfg) => {
      const dir = path.join(cfg.modRequest.platformProjectRoot, 'app', 'src', 'debug', 'res', 'values');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(
        path.join(dir, 'strings.xml'),
        `<resources>\n  <string name="app_name">${DEV_NAME}</string>\n</resources>\n`,
      );
      return cfg;
    },
  ]);
}

module.exports = function withDevVariant(config) {
  return withDevName(withSuffix(config));
};
