import type { CSSProperties } from 'react';

export type TerminalWindowProps = {
  /** The title bar, as macOS Terminal names it: the folder, then the shell. */
  title: string;
  /** The prompt, before the command, such as the folder and %. */
  prompt: string;
  /** The command typed after the prompt. */
  command: string;
  /** What the command printed, line by line. */
  output: readonly string[];
  /** Placement and size: left, top, width, height. */
  style?: CSSProperties;
};

/**
 * A macOS Terminal window at real size: the title bar with its lights, then
 * the prompt, the command and what it printed, in a monospaced face. It only
 * draws; nothing in it is a cursor target.
 */
export function TerminalWindow({ title, prompt, command, output, style }: TerminalWindowProps) {
  return (
    <div className="kit-window kit-term" style={style}>
      <div className="kit-term-bar">
        <span className="kit-chrome-lights"><i /><i /><i /></span>
        <span className="kit-term-title">{title}</span>
      </div>
      <div className="kit-term-body">
        <div><span className="kit-term-prompt">{prompt}</span> {command}</div>
        {output.map((line, i) => <div key={i}>{line || ' '}</div>)}
      </div>
    </div>
  );
}
