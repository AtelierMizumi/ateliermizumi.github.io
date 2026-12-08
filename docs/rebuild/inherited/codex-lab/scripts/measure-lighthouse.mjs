import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { lab, post, serve } from '../tests/browser.mjs';

const cli = process.argv[2];
if (!cli) throw new Error('Pass the path to the Lighthouse 13.6.0 executable.');
const executable = process.env.CHROME_PATH ?? '/usr/bin/google-chrome-stable';
const output = resolve(lab, 'docs/evidence/lighthouse');
await mkdir(output, { recursive: true });
const server = await serve(true);
const measurements = {};
try {
  for (const [name, path] of [['home', ''], ['article', post]]) {
    const reports = [];
    for (let run = 1; run <= 3; run++) {
      const report = resolve(output, `${name}-${run}.json`);
      const lighthouse = spawn(cli, [
        new URL(path, server.base).href, '--quiet', `--chrome-path=${executable}`,
        '--chrome-flags=--headless --no-sandbox --disable-gpu',
        '--only-categories=performance,accessibility', '--output=json', `--output-path=${report}`,
        ...(run === 1 ? ['--save-assets'] : []),
      ], { stdio: 'inherit' });
      const [code] = await once(lighthouse, 'exit');
      if (code !== 0) throw new Error(`Lighthouse ${name}/${run} failed with ${code}`);
      const data = JSON.parse(await readFile(report, 'utf8'));
      if (data.runtimeError) throw new Error(JSON.stringify(data.runtimeError));
      const lcpMs = data.audits['largest-contentful-paint'].numericValue;
      reports.push({
        file: `${name}-${run}.json`, lcpMs, perf: data.categories.performance.score,
        a11y: data.categories.accessibility.score,
        tbtMs: data.audits['total-blocking-time'].numericValue,
      });
      console.log(`${name}/${run} LCP ${Math.round(lcpMs)} ms · accessibility ${data.categories.accessibility.score}`);
      measurements.config = {
        lighthouse: data.lighthouseVersion, browser: data.environment.hostUserAgent,
        method: data.configSettings.throttlingMethod, throttling: data.configSettings.throttling,
        viewport: data.configSettings.screenEmulation,
      };
    }
    measurements[name] = { reports, medianLcpMs: reports.map(report => report.lcpMs).sort((a, b) => a - b)[1] };
  }
  await writeFile(resolve(output, 'summary.json'), JSON.stringify(measurements, null, 2) + '\n');
  if (measurements.article.medianLcpMs >= 2000) throw new Error('Article LCP exceeds 2000 ms.');
} finally {
  await server.close();
}
