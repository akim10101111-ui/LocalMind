#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const appConfig = JSON.parse(fs.readFileSync(path.join(root, 'app.json'), 'utf8'));
const indexSource = fs.readFileSync(path.join(root, 'index.js'), 'utf8');
const activitySource = fs.readFileSync(
  path.join(root, 'android/app/src/main/java/com/pocketpalai/MainActivity.kt'),
  'utf8',
);

const registeredName = appConfig.name;
const hasAppJsonImport = indexSource.includes("import {name as appName} from './app.json';");
const hasAppRegistration = indexSource.includes('AppRegistry.registerComponent(appName, () => App);');
const hasNativeComponentName = registeredName &&
  activitySource.includes(`override fun getMainComponentName(): String = "${registeredName}"`);

if (!registeredName || !hasAppJsonImport || !hasAppRegistration || !hasNativeComponentName) {
  console.error('App registration check failed.');
  console.error(`app.json name: ${registeredName || '(missing)'}`);
  console.error(`index.js imports app.json name: ${hasAppJsonImport}`);
  console.error(`index.js registers app.json name: ${hasAppRegistration}`);
  console.error(`MainActivity requests the same name: ${Boolean(hasNativeComponentName)}`);
  process.exit(1);
}

console.log(`Android and JavaScript both register "${registeredName}".`);
