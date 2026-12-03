import { registerHooks } from 'node:module';

// Node 22.15+ supplies type stripping and synchronous module hooks. Application
// imports intentionally omit extensions for Vite, so resolve only local .ts files.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try { return nextResolve(specifier, context); }
    catch (error) {
      if ((specifier.startsWith('./') || specifier.startsWith('../')) && !/\.[a-z]+$/i.test(specifier)) {
        try { return nextResolve(`${specifier}.ts`, context); } catch { /* preserve original error */ }
      }
      throw error;
    }
  },
});
