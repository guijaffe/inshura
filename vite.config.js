import { defineConfig } from 'vite';

const policy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'",
  "img-src 'self'", "media-src 'self'", "connect-src 'self'", "base-uri 'none'", "form-action 'none'",
].join('; ');
const headers = {
  'Content-Security-Policy': policy + "; frame-ancestors 'none'",
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

export default defineConfig({
  base: "./",
  plugins: [{
    name: 'site-metadata-url',
    transformIndexHtml: {
      order: 'pre',
      handler: html => html.replaceAll('%SITE_BASE_URL%', (process.env.SITE_BASE_URL || 'https://inshura.ru').replace(/\/+$/, '')),
    },
  }, {
    name: 'static-security-policy',
    apply: 'build',
    transformIndexHtml() {
      const tags = [{
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: policy },
        injectTo: 'head-prepend',
      }];
      if (process.env.SITE_PREVIEW === '1') {
        tags.push({ tag: 'meta', attrs: { name: 'robots', content: 'noindex' }, injectTo: 'head' });
      }
      return tags;
    },
    generateBundle() {
      // Static hosts supporting _headers apply these rules to all routes.
      const rules = Object.entries(headers).map(([name, value]) => '  ' + name + ': ' + value);
      this.emitFile({ type: 'asset', fileName: '_headers', source: ['/*', ...rules, ''].join('\n') });
    },
  }],
  server: {
    port: 3000,
    host: '127.0.0.1',
    fs: { strict: true, deny: ['.env', '.env.*', '*.{crt,pem,key}', '**/.git/**', '**/.idea/**', '**/bot/**', '**/editing/**', '**/*.sqlite*'] },
  },
  preview: { host: '127.0.0.1', headers },
  build: { cssMinify: true },
});
