import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const androidDir = resolve('android');
const variablesPath = resolve(androidDir, 'variables.gradle');
const appGradlePath = resolve(androidDir, 'app/build.gradle');

const required = [
  'KUROSHELF_KEYSTORE_PATH',
  'KUROSHELF_KEYSTORE_PASSWORD',
  'KUROSHELF_KEY_ALIAS',
  'KUROSHELF_KEY_PASSWORD',
];
for (const key of required) {
  if (!process.env[key]) throw new Error(`Missing required release environment variable: ${key}`);
}

let variables = await readFile(variablesPath, 'utf8');
variables = variables.replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36');
variables = variables.replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36');
if (!/compileSdkVersion\s*=\s*36/.test(variables) || !/targetSdkVersion\s*=\s*36/.test(variables)) {
  throw new Error('Could not set compileSdkVersion and targetSdkVersion to API 36.');
}
await writeFile(variablesPath, variables);

let gradle = await readFile(appGradlePath, 'utf8');
if (!gradle.includes('signingConfigs {')) {
  gradle = gradle.replace(
    /android\s*\{/,
    `android {
    signingConfigs {
        release {
            storeFile file(System.getenv("KUROSHELF_KEYSTORE_PATH"))
            storePassword System.getenv("KUROSHELF_KEYSTORE_PASSWORD")
            keyAlias System.getenv("KUROSHELF_KEY_ALIAS")
            keyPassword System.getenv("KUROSHELF_KEY_PASSWORD")
        }
    }`,
  );
}
if (!/signingConfig\s+signingConfigs\.release/.test(gradle)) {
  gradle = gradle.replace(
    /(buildTypes\s*\{\s*release\s*\{)/,
    '$1\n            signingConfig signingConfigs.release',
  );
}
gradle = gradle.replace(/versionCode\s+\d+/, 'versionCode 2');
gradle = gradle.replace(/versionName\s+["'][^"']+["']/, 'versionName "2.0.0"');

if (!gradle.includes('signingConfig signingConfigs.release')) {
  throw new Error('Could not attach the release signing configuration to the release build type.');
}
if (!/versionCode\s+2/.test(gradle) || !/versionName\s+"2\.0\.0"/.test(gradle)) {
  throw new Error('Could not set the KuroShelf 2.0.0 Android version metadata.');
}
await writeFile(appGradlePath, gradle);
console.log('Configured KuroShelf 2.0.0, Android API 36, and upload-key signing.');
