// Lets plain Node run the project's TypeScript files directly (Node ≥ 22.18 strips
// types natively). Our shared modules import "./x.js" (the form Vercel needs);
// this hook falls back to "./x.ts" when the .js file doesn't exist.
import { register } from 'node:module';

register(
  'data:text/javascript,' +
    encodeURIComponent(`
export async function resolve(specifier, context, next) {
  try {
    return await next(specifier, context);
  } catch (err) {
    if (specifier.startsWith('.') && specifier.endsWith('.js')) {
      return next(specifier.slice(0, -3) + '.ts', context);
    }
    throw err;
  }
}`),
  import.meta.url,
);
