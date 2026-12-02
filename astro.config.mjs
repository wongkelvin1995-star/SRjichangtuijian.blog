import { defineConfig } from 'astro/config';

// 规范主机名：https://srjichangtuijian.blog（不带 www）。若改用 www，需同步修改 src/lib/site.ts 与 public/robots.txt。
export default defineConfig({
  site: 'https://srjichangtuijian.blog',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  devToolbar: { enabled: false },
});
