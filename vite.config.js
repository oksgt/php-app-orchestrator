import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import electron from 'vite-plugin-electron';
import renderer from 'vite-plugin-electron-renderer';
import { resolve } from 'path';
export default defineConfig({
    root: resolve(__dirname, 'src/renderer'),
    publicDir: resolve(__dirname, 'public'),
    plugins: [
        react(),
        electron([
            {
                entry: resolve(__dirname, 'src/main/index.ts'),
                onstart: function (options) {
                    options.startup();
                },
                vite: {
                    build: {
                        outDir: resolve(__dirname, 'dist-electron/main'),
                        minify: false,
                        rollupOptions: {
                            external: ['electron', 'adm-zip', 'tree-kill', 'ansi-to-html', 'semver']
                        }
                    }
                }
            },
            {
                entry: resolve(__dirname, 'src/preload/index.ts'),
                onstart: function (options) {
                    options.reload();
                },
                vite: {
                    build: {
                        outDir: resolve(__dirname, 'dist-electron/preload'),
                        minify: false,
                        rollupOptions: {
                            external: ['electron']
                        }
                    }
                }
            }
        ]),
        renderer()
    ],
    resolve: {
        alias: {
            '@': resolve(__dirname, 'src/renderer/src')
        }
    },
    build: {
        outDir: resolve(__dirname, 'dist'),
        emptyOutDir: true
    },
    server: {
        port: 5173
    }
});
