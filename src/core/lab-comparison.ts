import { EvolutionLab } from './lab';

export type ComparisonSettings = { seed: number; generations: number; drought: number; predation: number };
export function compareEnvironments(settings: ComparisonSettings) {
  const { seed, generations, drought, predation } = settings;
  if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff || !Number.isInteger(generations) || generations < 1 || generations > 300
    || !Number.isFinite(drought) || drought < 0 || drought > 1 || !Number.isFinite(predation) || predation < 0 || predation > 1) throw new Error('对照实验参数超出范围。');
  const control = new EvolutionLab(seed), treatment = new EvolutionLab(seed);
  const rows = [{ generation: 0, control: control.frequency(), treatment: treatment.frequency() }];
  for (let generation = 1; generation <= generations; generation++) {
    control.step(0, predation); treatment.step(drought, predation);
    rows.push({ generation, control: control.frequency(), treatment: treatment.frequency() });
  }
  return { settings: { ...settings }, population: 100, mutation: .003, controlDrought: 0, rows,
    energyResiduals: { control: control.audit(), treatment: treatment.audit() } };
}

export function comparisonCSV(result: ReturnType<typeof compareEnvironments>) {
  const header = 'generation,control_frequency,treatment_frequency,seed,control_drought,treatment_drought,predation,mutation,population';
  return header + '\n' + result.rows.map(row => [row.generation,row.control,row.treatment,result.settings.seed,0,result.settings.drought,result.settings.predation,result.mutation,result.population].join(',')).join('\n') + '\n';
}

/** Include the displayed run, then vary only the seed across nine more paired runs. */
export function repeatComparison(settings: ComparisonSettings) {
  return Array.from({length:10}, (_, index) => {
    const seed = index === 0 ? settings.seed : (settings.seed + index) >>> 0;
    const result = compareEnvironments({...settings, seed});
    const last = result.rows.at(-1)!;
    return {
      seed, ...last, difference: Math.round((last.treatment - last.control) * 100),
      controlDrought: result.controlDrought, drought: result.settings.drought, predation: result.settings.predation,
      mutation: result.mutation, population: result.population,
    };
  });
}

/** Export the recorded endpoints only. Frequencies are fractions, differences are percentage points. */
export function repeatComparisonCSV(runs: ReturnType<typeof repeatComparison>) {
  const header = 'seed,generation,control_frequency,treatment_frequency,difference_pp,control_drought,treatment_drought,predation,mutation,population';
  const rows = runs.map(r => [r.seed, r.generation, r.control, r.treatment, r.difference,
    r.controlDrought, r.drought, r.predation, r.mutation, r.population].join(','));
  return [header, ...rows, ''].join('\n');
}
