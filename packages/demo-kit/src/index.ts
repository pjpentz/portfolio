// UI that belongs to no single product, shared by every scene that shows it:
// the simplified Chrome window, a plain app window, the Claude desktop app,
// a terminal, a spreadsheet and the pages captured in the GummyGrab videos.
import '@portfolio/demo-engine/look.css';
import './chrome.css';
import './v0.css';
import './claude.css';
import './sheet.css';
import './terminal.css';

export { AppWindow } from './AppWindow.tsx';
export { Answer, ClaudeWindow, ToolSteps, UserMessage, type BarChart, type ClaudeProject, type ClaudeWindowProps } from './ClaudeWindow.tsx';
export { ChromeWindow, DownloadBubble, DownloadPulse, ToolbarButton, type ChromeWindowProps, type DownloadItem, type DownloadsButtonState } from './ChromeWindow.tsx';
export { DownloadIcon, LineIcon, MoreIcon } from './icons.tsx';
export { Sheet, type SheetColumn, type SheetProps } from './Sheet.tsx';
export { TerminalWindow, type TerminalWindowProps } from './Terminal.tsx';
export { V0Page } from './V0Page.tsx';
