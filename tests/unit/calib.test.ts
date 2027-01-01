import { writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { LEVELS } from '../../src/game/levels.ts';
import { createGame, resultOf } from '../../src/game/engine.ts';
import { autoplay } from '../../src/game/bot.ts';
it.skipIf(!process.env.CALIB)('calibration report', () => {
  const rows: string[] = [];
  for (const l of LEVELS) {
    const scores: number[] = [];
    let wins = 0;
    let t = 0;
    for (let k = 0; k < 5; k++) {
      const r = resultOf(autoplay(createGame(l, l.seed + k * 977)));
      if (r.won) { wins++; scores.push(r.score); t += r.timeMs; }
    }
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;
    rows.push(`${l.id}\t${l.objective.type}\twins ${wins}/5\tavg ${avg}\ts2 ${l.stars[0]}\ts3 ${l.stars[1]}\tratio ${(avg / l.stars[1]).toFixed(2)}\tt ${wins ? Math.round(t / wins / 1000) : 0}s`);
  }
  writeFileSync(process.env.CALIB as string, rows.join('\n'));
});
