import type { CSSProperties } from 'react';
import {
  Chart,
  ChartCard,
  Donut,
  attendance,
  clientsSeen,
  clinicians,
  income,
  monthLabels,
  number,
  type ChartProps,
  type DonutProps,
} from '@portfolio/ui-chart-builder';
import { CHART_WIDTH, GRID, WORLD } from './script.ts';

const sum = (values: readonly number[]) => values.reduce((total, v) => total + v, 0);
const average = (values: readonly number[]) => sum(values) / values.length;
const rate = attendance.noShow.map((v, i) => v + (attendance.canceled[i] ?? 0) + (attendance.late[i] ?? 0) + (attendance.clinician[i] ?? 0));
const lastIncome = income.cumulative.at(-1) ?? 0;

type View = { title: string; value: string; context?: string; chart: Omit<ChartProps, 'width'> | { donut: Omit<DonutProps, 'width'> } };

/** Patrick's saved views, with their colors, line styles and legend order. */
const VIEWS: readonly View[] = [
  {
    title: 'Clients seen',
    value: number(clientsSeen.new + clientsSeen.returning),
    chart: {
      donut: {
        centerLabel: 'New',
        slices: [
          { name: 'New clients', value: clientsSeen.new, color: 'var(--cb-series)' },
          { name: 'Returning clients', value: clientsSeen.returning, color: 'var(--cb-light-blue)' },
        ],
      },
    },
  },
  {
    title: 'Avg weekly completed appointments',
    value: number(average(clinicians.map(c => c.avg)), 1),
    chart: {
      kind: 'horizontal',
      categories: clinicians.map(c => c.name),
      series: [{ name: 'Avg weekly completed appointments', values: clinicians.map(c => c.avg), color: 'var(--cb-series)' }],
    },
  },
  {
    title: 'Overall cancellation & no show rate',
    value: `${average(rate).toFixed(1)}%`,
    context: `Goal: ≤ ${attendance.goal}%`,
    chart: {
      kind: 'stacked',
      format: 'percentage',
      categories: monthLabels,
      series: [
        { name: 'No show rate', values: attendance.noShow, color: 'var(--cb-salmon)' },
        { name: 'Canceled rate', values: attendance.canceled, color: 'var(--cb-slate)' },
        { name: 'Late canceled rate', values: attendance.late, color: 'var(--cb-lemon)' },
        { name: 'Clinician canceled rate', values: attendance.clinician, color: 'var(--cb-purple)' },
        { name: 'Goal', values: monthLabels.map(() => attendance.goal), color: 'var(--cb-goal-black)', line: true, style: 'dashed' },
      ],
      legend: ['No show rate', 'Late canceled rate', 'Canceled rate', 'Clinician canceled rate', 'Goal'],
      legendLines: 2,
    },
  },
  {
    title: 'Income',
    value: `$${number(lastIncome)}`,
    context: `${((lastIncome / income.monthlyGoal) * 100).toFixed(1)}% of monthly goal $${number(income.monthlyGoal)}`,
    chart: {
      kind: 'line',
      format: 'currency',
      categories: income.weeks,
      series: [
        { name: 'Cumulative income', values: income.cumulative, color: 'var(--cb-series)' },
        { name: 'Goal pace', values: income.pace, color: 'var(--cb-pace)', style: 'dotted' },
        { name: 'Monthly goal', values: income.weeks.map(() => income.monthlyGoal), color: 'var(--cb-goal)', style: 'dashed' },
      ],
    },
  },
];

const CARD: CSSProperties = { borderColor: 'transparent', boxShadow: 'var(--demo-float-shadow)' };

/** Four chart cards the tool made, two by two. */
export function World() {
  return (
    <div className="cbc-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <div className="cbc-grid" style={{ left: GRID.x, top: GRID.y, width: GRID.width, height: GRID.height }}>
        {VIEWS.map(view => (
          <ChartCard key={view.title} title={view.title} value={view.value} context={view.context} style={CARD}>
            {'donut' in view.chart ? <Donut {...view.chart.donut} width={CHART_WIDTH} /> : <Chart {...view.chart} width={CHART_WIDTH} />}
          </ChartCard>
        ))}
      </div>
    </div>
  );
}
