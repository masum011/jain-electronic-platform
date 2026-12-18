import { copyFileSync } from 'node:fs'
for (const app of ['admin', 'web'])
  for (const file of ['JE-logo.svg', 'favicon.svg', 'favicon.ico']) {
    if (app === 'web' && file === 'favicon.ico') continue
    copyFileSync('packages/ui/assets/' + file, 'apps/' + app + '/public/' + file)
  }
copyFileSync('packages/ui/assets/favicon.ico', 'apps/web/src/app/favicon.ico')
