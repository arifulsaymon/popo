// Run once from the project root:  node scripts/patch-app-json.js
const fs = require('fs');
const path = 'app.json';
const j = JSON.parse(fs.readFileSync(path, 'utf8'));
const e = j.expo;
e.name = 'VOIDKIN';
e.slug = 'voidkin';
e.scheme = 'voidkin';
e.orientation = 'portrait';
e.userInterfaceStyle = 'light';
e.android = Object.assign({}, e.android, {
  package: 'app.voidkin.seeker',
  permissions: ['CAMERA'],
});
if (e.experiments) delete e.experiments.typedRoutes;
const need = [
  'expo-router',
  'expo-secure-store',
  ['expo-camera', { cameraPermission: 'VOIDKIN uses the camera to scan token and payment QR codes.' }],
];
e.plugins = e.plugins || [];
const nameOf = (p) => (Array.isArray(p) ? p[0] : p);
for (const p of need) {
  if (!e.plugins.some((x) => nameOf(x) === nameOf(p))) e.plugins.push(p);
}
fs.writeFileSync(path, JSON.stringify(j, null, 2));
console.log('app.json patched');
