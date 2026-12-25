import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = dirname(fileURLToPath(import.meta.url));
const serviceWorkerPath = resolve(root, "src/service-worker.js");
const studentNavigation = readFileSync(resolve(root, "partials/student-navigation.html"), "utf8").trim();
const precachedPublicFiles = [
  "favicon/site.webmanifest",
  "favicon/favicon.ico",
  "favicon/favicon-16x16.png",
  "favicon/favicon-32x32.png",
  "favicon/apple-touch-icon.png",
  "favicon/app-icon-180.png",
  "favicon/app-icon-192.png",
  "favicon/app-icon-512.png",
  "fonts/Inter-VariableFont_opsz,wght.ttf",
  "fonts/Inter-Italic-VariableFont_opsz,wght.ttf",
  "offline.html",
];

function findHtmlFiles(directory) {
  const files = [];

  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if ([".git", "dist", "node_modules", "partials", "NexStudy-main"].includes(entry.name)) {
      continue;
    }

    const path = resolve(directory, entry.name);
    if (path === resolve(root, "src/assets")) continue;
    if (entry.isDirectory()) files.push(...findHtmlFiles(path));
    else if (entry.isFile() && entry.name.endsWith(".html")) files.push(path);
  }

  return files;
}

function studentAppPwa() {
  return {
    name: "student-app-pwa",
    transformIndexHtml(html) {
      const themeBootstrap = `(function () {
  const stored = localStorage.getItem("clareon-theme");
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const useSystemTheme = !stored || stored === "system";
  const theme = stored === "light" || (useSystemTheme && !prefersDark) ? "light" : "dark";
  const root = document.documentElement;
  root.classList.toggle("light-mode", theme === "light");
  root.style.colorScheme = theme;
  root.setAttribute("data-theme", theme);
  document.querySelector('meta[name="theme-color"]')?.setAttribute(
    "content",
    theme === "light" ? "#f5f7ff" : "#071c3a"
  );
})();`;
      const bodyThemeBootstrap =
        'document.body.classList.toggle("light-mode", document.documentElement.dataset.theme === "light");';
      const pwaMetadata = [
        '<link rel="manifest" href="/favicon/site.webmanifest">',
        '<link rel="icon" type="image/x-icon" href="/favicon/favicon.ico">',
        '<link rel="icon" type="image/png" sizes="16x16" href="/favicon/favicon-16x16.png">',
        '<link rel="icon" type="image/png" sizes="32x32" href="/favicon/favicon-32x32.png">',
        '<link rel="icon" type="image/png" sizes="192x192" href="/favicon/app-icon-192.png">',
        '<link rel="apple-touch-icon" sizes="180x180" href="/favicon/apple-touch-icon.png">',
        '<meta name="mobile-web-app-capable" content="yes">',
        '<meta name="apple-mobile-web-app-capable" content="yes">',
        '<meta name="application-name" content="KYU Student">',
        '<meta name="apple-mobile-web-app-title" content="KYU Student">',
        '<meta name="apple-mobile-web-app-status-bar-style" content="default">',
      ].join("\n  ");

      return html
        .replace(
          /(<head(?:\s[^>]*)?>)/i,
          '$1\n  <link rel="preload" href="/fonts/Inter-VariableFont_opsz,wght.ttf" as="font" type="font/ttf" crossorigin>\n' +
            '  <style>html,body{font-family:Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}</style>\n' +
            '  <meta name="theme-color" content="#071c3a">\n  <script>' +
            `${themeBootstrap}</script>`,
        )
        .replace(/(<body(?:\s[^>]*)?>)/i, `$1\n  <script>${bodyThemeBootstrap}</script>`)
        .replace(
          /(<div\b(?=[^>]*\bdata-student-navigation\b)[^>]*>)\s*(<\/div>)/g,
          (_, openingTag, closingTag) => `${openingTag}\n    ${studentNavigation}\n  ${closingTag}`,
        )
        .replace("</head>", `  ${pwaMetadata}\n</head>`);
    },
    generateBundle(_, bundle) {
      const bundledFiles = Object.keys(bundle).filter((file) =>
        /\.(?:html|js|css|svg|png|jpe?g|webp|ico|json|webmanifest|woff2?|ttf)$/i.test(file),
      );
      const htmlFiles = Object.keys(input)
        .map((file) => `${file}.html`)
        .filter((file) => file !== "404.html");
      const precacheUrls = [
        ...bundledFiles.map((file) => `./${file}`),
        ...htmlFiles.map((file) => `./${file}`),
        ...precachedPublicFiles.map((file) => `./${file}`),
      ];
      const routes = Object.fromEntries(
        htmlFiles.map((file) => [
          file === "index.html" ? "./" : `./${file.replace(/index\.html$/, "")}`,
          `./${file}`,
        ]),
      );
      const cacheHash = createHash("sha256").update(precacheUrls.join("\n"));
      for (const file of bundledFiles) {
        const output = bundle[file];
        cacheHash.update(file);
        cacheHash.update(output.type === "chunk" ? output.code : output.source);
      }
      for (const file of precachedPublicFiles) {
        cacheHash.update(readFileSync(resolve(root, "src/assets", file)));
      }
      cacheHash.update(readFileSync(serviceWorkerPath));
      const cacheVersion = cacheHash.digest("hex").slice(0, 10);
      const serviceWorker = readFileSync(serviceWorkerPath, "utf8")
        .replace("__CACHE_NAME__", JSON.stringify(`student-app-${cacheVersion}`))
        .replace("__PRECACHE_URLS__", JSON.stringify(precacheUrls))
        .replace("__APP_ROUTES__", JSON.stringify(routes));

      this.emitFile({
        type: "asset",
        fileName: "service-worker.js",
        source: serviceWorker,
      });
    },
  };
}

const input = Object.fromEntries(
  findHtmlFiles(root).map((file) => [
    relative(root, file).split(sep).join("/").replace(/\.html$/, ""),
    file,
  ]),
);

export default defineConfig({
  root,
  base: "./",
  server: {
    host: "127.0.0.1",
    port: 5177,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:3101", changeOrigin: true },
    },
  },
  publicDir: resolve(root, "src/assets"),
  plugins: [studentAppPwa()],
  build: {
    outDir: resolve(root, "dist"),
    emptyOutDir: true,
    rollupOptions: { input },
  },
  css: {
    preprocessorOptions: {
      scss: {
        silenceDeprecations: [
          "import",
          "legacy-js-api",
          "global-builtin",
          "color-functions",
          "strict-unary",
        ],
      },
    },
  },
});
