import { describe, expect, it } from 'vitest';
import { compareEnvironments, comparisonCSV, repeatComparison, repeatComparisonCSV } from '../src/core/lab-comparison';

describe('controlled learning experiment', () => {
  const settings = { seed:20261025, generations:30, drought:.75, predation:.2 };
  it('starts with the same population and reproduces both trajectories', () => {
    const a = compareEnvironments(settings), b = compareEnvironments(settings);
    expect(a).toEqual(b); expect(a.rows[0].control).toBe(a.rows[0].treatment);
    expect(a.rows).toHaveLength(31); expect(a.energyResiduals).toEqual({control:0,treatment:0});
    expect(a.rows.at(-1)!.treatment).toBeGreaterThan(a.rows.at(-1)!.control);
  });
  it('produces identical paths when both environments are identical', () => {
    const result = compareEnvironments({...settings,drought:0});
    expect(result.rows.every(row => row.control === row.treatment)).toBe(true);
    const csv = comparisonCSV(result); expect(csv.trim().split('\n')).toHaveLength(32);
    expect(csv).toContain('control_drought,treatment_drought,predation,mutation,population');
    expect(csv.split('\n')[1]).toContain(',20261025,0,0,0.2,0.003,100');
  });
  it('pairs both environments in each repeated run, starting from the recorded seed', () => {
    const source = {...settings, seed:0xffffffff};
    const runs = repeatComparison(source);
    expect(runs).toHaveLength(10);
    expect(runs.map(run => run.seed)).toEqual([0xffffffff,0,1,2,3,4,5,6,7,8]);
    for (const run of runs) {
      const end = compareEnvironments({...source,seed:run.seed}).rows.at(-1)!;
      expect(run.difference).toBe(Math.round((end.treatment-end.control)*100));
    }
    expect(repeatComparison({...settings,drought:0}).every(run=>run.difference===0)).toBe(true);
    expect(() => repeatComparison({...settings,seed:-1})).toThrow();
  });
  it('exports ten paired endpoints with the original parameters and signed percentage points', () => {
    const input = {...settings, seed:0xffffffff, generations:7};
    const runs = repeatComparison(input);
    input.drought = 0;
    const [header, ...records] = repeatComparisonCSV(runs).trim().split('\n');
    expect(header).toBe('seed,generation,control_frequency,treatment_frequency,difference_pp,control_drought,treatment_drought,predation,mutation,population');
    expect(records).toHaveLength(10);
    records.forEach((line, i) => {
      const seed = (0xffffffff+i) >>> 0;
      const end = compareEnvironments({...settings, generations:7, seed}).rows.at(-1)!;
      expect(line.split(',').map(Number)).toEqual([seed,7,end.control,end.treatment,Math.round((end.treatment-end.control)*100),0,.75,.2,.003,100]);
    });
    const identical = repeatComparisonCSV(repeatComparison(input)).trim().split('\n').slice(1);
    expect(identical.every(line => line.split(',')[4] === '0')).toBe(true);
  });
  it('rejects invalid reproducibility parameters', () => {
    for (const change of [{seed:NaN},{seed:-1},{seed:4294967296},{generations:0},{generations:301},{drought:1.1},{predation:Infinity}]) {
      expect(() => compareEnvironments({...settings,...change})).toThrow();
    }
  });
});
