import { target, useDemo } from '@portfolio/demo-engine/react';
import { AppWindow } from '@portfolio/demo-kit';
import {
  BuilderPage,
  Chart,
  ChartCard,
  ChartDialog,
  DataTable,
  DataWizard,
  Overlay,
  ReportTitle,
  goal,
  monthLabels,
  months,
  number,
  tableColumns,
  tableRows,
  weeklyAverage,
  type ChartSeries,
} from '@portfolio/ui-chart-builder';
import { CHART_WIDTH, DIALOG, REST, WINDOW, WIZARD, WORLD } from './script.ts';
import { builderAt } from './state.ts';

const TITLE = 'Avg weekly completed appointments';
const SERIES: readonly ChartSeries[] = [
  { name: TITLE, values: months.map(m => m.avg), color: 'var(--cb-series)' },
  { name: 'Goal', values: months.map(() => goal), color: 'var(--cb-goal)', line: true, style: 'dashed' },
];
const FULL = { left: 0, top: 0, width: WINDOW.width, height: WINDOW.height };

/** The report page in edit mode, the wizard that fills it, and the dialog that changes its chart. */
export function World() {
  const { t, hovered, cursorAt } = useDemo();
  const s = builderAt(t, cursorAt);
  return (
    <div className="cbv-world" style={{ width: WORLD.width, height: WORLD.height }}>
      <span {...target('rest')} className="cbv-rest" style={{ left: REST.x, top: REST.y }} />
      <AppWindow style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.width, height: WINDOW.height }}>
        <BuilderPage hovered={hovered} style={FULL}>
          <ReportTitle>Appointment volume</ReportTitle>
          <ChartCard
            title={TITLE}
            value={s.data ? number(weeklyAverage, 1) : ''}
            context={s.data ? `Goal: ≥ ${goal}` : ''}
            toolbar={s.toolbar}
            editing
            hovered={hovered}
          >
            <Chart kind={s.kind} categories={monthLabels} series={SERIES} width={CHART_WIDTH} age={s.age} empty={!s.data} />
          </ChartCard>
          <DataTable columns={tableColumns} rows={s.data ? tableRows : []} style={{ marginTop: 16 }} />
        </BuilderPage>
        {s.wizard > 0 && (
          <>
            <Overlay style={{ ...FULL, opacity: s.wizard }} />
            <DataWizard
              step={s.step}
              csv={s.csv}
              focused={s.focused}
              caret={s.caret}
              hovered={hovered}
              style={{ left: WIZARD.x, top: WIZARD.y, width: WIZARD.width, height: WIZARD.height, opacity: s.wizard }}
            />
          </>
        )}
        {s.dialog && (
          <>
            <Overlay style={{ ...FULL, opacity: s.dialog.open }} />
            <ChartDialog
              selected={s.dialog.selected}
              hovered={hovered}
              style={{
                left: DIALOG.x,
                top: DIALOG.y,
                width: DIALOG.width,
                height: DIALOG.height,
                opacity: s.dialog.open,
                transform: `scale(${0.95 + 0.05 * s.dialog.open})`,
              }}
            />
          </>
        )}
      </AppWindow>
    </div>
  );
}
