import {defineConfig} from '@playwright/test';
export default defineConfig({
  testDir:'./tests',testMatch:'*.spec.ts',workers:1,
  use:{baseURL:'http://127.0.0.1:4173/unity-3d-treasure-hunt-lab/',viewport:{width:1366,height:768},launchOptions:{executablePath:process.env.ISLAND_CHROMIUM,args:['--enable-unsafe-swiftshader']}},
  webServer:{command:'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://127.0.0.1:4173/unity-3d-treasure-hunt-lab/'}
});
