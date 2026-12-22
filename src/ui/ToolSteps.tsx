import type { ToolActivity } from '@tensorpass/aiconnect-react';
import { TOOL_LABELS } from '../tools/definitions.ts';
import { toolFailed } from '../tools/parseResults.ts';

function argumentLine(args: Record<string, unknown>): string {
  const entries = Object.entries(args).filter(([, value]) => value !== undefined && value !== '');
  if (entries.length === 0) {
    return '';
  }
  return entries.map(([key, value]) => `${key}: ${String(value)}`).join(' · ');
}

export function ToolSteps({ tools }: { tools: ToolActivity[] }) {
  const visible = tools.filter((activity) => activity.visible !== false);
  if (visible.length === 0) {
    return null;
  }
  return (
    <ol className="tool-steps">
      {visible.map((activity) => {
        const running = activity.result === null;
        const failed = toolFailed(activity.result);
        const label = TOOL_LABELS[activity.call.name] ?? activity.call.name;
        const detail = argumentLine(activity.call.arguments);
        return (
          <li key={activity.call.id} className={running ? 'running' : failed ? 'failed' : 'done'}>
            <span className="tool-state">{running ? 'Running' : failed ? 'Failed' : 'Done'}</span>
            <span className="tool-name">{label}</span>
            {detail ? <span className="tool-args">{detail}</span> : null}
          </li>
        );
      })}
    </ol>
  );
}
