import { SHIP, STONE } from './trade.js';

const startSeal = '0'.repeat(64);
const sample = [
  [['陶匠老周', SHIP], ['渡口船夫', SHIP]],
  [['货郎阿福', SHIP], ['采药姑娘', SHIP]],
  [['铁匠老赵', STONE], ['陶匠老周', SHIP]],
  [['渡口船夫', SHIP], ['采药姑娘', SHIP]],
  [['货郎阿福', SHIP], ['渡口船夫', SHIP]],
];

async function sealOf(record, previous) {
  const bytes = new TextEncoder().encode(JSON.stringify([record.number, record.moves, previous]));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(digest)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

async function recomputeFrom(entries, from, stop = entries.length) {
  const result = entries.slice();
  for (let index = from; index < stop; index += 1) {
    const previous = result[index - 1]?.seal ?? startSeal;
    const entry = entries[index];
    result[index] = { ...entry, previous, seal: await sealOf(entry, previous) };
  }
  return result;
}

export async function sealDemo() {
  const entries = await recomputeFrom(sample.map((moves, index) => ({ number: index + 1, moves })), 0);
  return { entries, reference: entries.at(-1).seal, step: 0 };
}

export async function advanceSeal(demo) {
  const { entries, step } = demo;
  let revised;
  if (step === 0) {
    revised = entries.slice();
    const [first, second] = entries[1].moves;
    revised[1] = { ...entries[1], moves: [[first[0], STONE], second] };
  } else if (step === 1) {
    revised = await recomputeFrom(entries, 1, 2);
  } else if (step === 2) {
    revised = await recomputeFrom(entries, 2);
  } else {
    return demo;
  }
  return { ...demo, entries: revised, step: step + 1 };
}

export async function inspectSeal(demo) {
  let previousStored = startSeal;
  let previousExpected = startSeal;
  const rows = [];
  for (const entry of demo.entries) {
    const contentMatches = (await sealOf(entry, entry.previous)) === entry.seal;
    const linkMatches = entry.previous === previousStored;
    const expected = await sealOf(entry, previousExpected);
    rows.push({ ...entry, contentMatches, linkMatches, expected, matches: entry.seal === expected });
    previousStored = entry.seal;
    previousExpected = expected;
  }
  return {
    rows,
    coherent: rows.every(row => row.matches && row.contentMatches && row.linkMatches),
    anchored: previousExpected === demo.reference,
  };
}
