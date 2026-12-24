// 릴리스 빌드를 전용 키로 서명한다. 키와 비밀번호는 저장소 밖에 둔다.
// 사용자 홈의 ~/.gradle/gradle.properties에 아래 네 값을 둔다(app/README.md 참고).
//   BODYSHAPER_RELEASE_STORE_FILE=C:/dev/keys/bodyshaper-release.jks
//   BODYSHAPER_RELEASE_STORE_PASSWORD=...
//   BODYSHAPER_RELEASE_KEY_ALIAS=bodyshaper
//   BODYSHAPER_RELEASE_KEY_PASSWORD=...
// 값이 없으면 릴리스 빌드를 멈춘다(템플릿 기본값인 디버그 키로 서명되지 않게).
const { withAppBuildGradle } = require('expo/config-plugins');

const MARKER = '// with-release-signing';

const SIGNING = `
        ${MARKER}
        release {
            if (project.hasProperty('BODYSHAPER_RELEASE_STORE_FILE')) {
                storeFile file(BODYSHAPER_RELEASE_STORE_FILE)
                storePassword BODYSHAPER_RELEASE_STORE_PASSWORD
                keyAlias BODYSHAPER_RELEASE_KEY_ALIAS
                keyPassword BODYSHAPER_RELEASE_KEY_PASSWORD
            }
        }`;

const GUARD = `
${MARKER}
gradle.taskGraph.whenReady { graph ->
    def release = graph.allTasks.any { it.project == project && it.name ==~ /(assemble|bundle|package)Release/ }
    if (release && !project.hasProperty('BODYSHAPER_RELEASE_STORE_FILE')) {
        throw new GradleException('릴리스 서명 키 설정이 없다: ~/.gradle/gradle.properties의 BODYSHAPER_RELEASE_* (app/README.md)')
    }
}
`;

module.exports = function withReleaseSigning(config) {
  return withAppBuildGradle(config, (cfg) => {
    let contents = cfg.modResults.contents;
    if (contents.includes(MARKER)) return cfg;

    if (!/signingConfigs\s*\{/.test(contents)) throw new Error('with-release-signing: signingConfigs를 찾지 못했다');
    contents = contents.replace(/signingConfigs\s*\{/, (m) => m + SIGNING);

    // buildTypes.release 안의 signingConfig만 바꾼다(debug는 디버그 키 그대로)
    const re = /(release\s*\{[^}]*?)signingConfig signingConfigs\.debug/;
    if (!re.test(contents)) throw new Error('with-release-signing: release의 signingConfig를 찾지 못했다');
    contents = contents.replace(re, '$1signingConfig signingConfigs.release');

    cfg.modResults.contents = contents + GUARD;
    return cfg;
  });
};
