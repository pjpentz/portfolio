// The chart builder Patrick made for SimplePractice's practice insights work:
// a report page in edit mode, its chart cards and data table, the Configure
// data wizard and the Configure Chart dialog, with one practice's sample data.
import '@portfolio/demo-engine/look.css';
import './colors.css';
import './builder.css';

export { Chart, formatValue, niceTicks, type ChartKind, type ChartProps, type ChartSeries, type LineStyle, type ValueFormat } from './Chart.tsx';
export { Donut, type DonutProps, type DonutSlice } from './Donut.tsx';
export { ChartDialog, type ChartDialogProps, type ChartType } from './ChartDialog.tsx';
export { BuilderPage, ChartCard, DataTable, Overlay, ReportTitle, type ChartCardProps, type DataTableProps } from './Page.tsx';
export { DataWizard, type DataWizardProps, type WizardStep } from './Wizard.tsx';
export * from './sample.ts';
