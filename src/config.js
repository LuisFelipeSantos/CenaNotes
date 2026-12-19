// Site de demonstração (GitHub Pages): só arquivos estáticos, sem o servidor local do Gemini.
export const demo = import.meta.env.VITE_DEMO === 'true'
// Versão do package.json, definida em vite.config.js.
export const version = __APP_VERSION__
export const repository = 'https://github.com/LuisFelipeSantos/CenaNotes'
