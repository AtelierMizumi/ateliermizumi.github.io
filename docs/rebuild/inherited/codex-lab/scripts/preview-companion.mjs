import { serve } from '../tests/browser.mjs';

const server = await serve(true);
console.log(`Companion preview · ${server.base}`);
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, async () => {
    await server.close();
    process.exitCode = 0;
  });
}
