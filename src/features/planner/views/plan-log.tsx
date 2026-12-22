import type {FC} from 'react';
import type {PlanStep} from '#/features/planner/utils/plan-kit';
import type {PlanRun} from '#/features/planner/views/planner-provider';

import {ToolStep} from '#/components/common/tool-step';
import {instrumentBySlug} from '#/features/catalog/data/instruments';
import {TOOL, TOOL_TITLES} from '#/features/shop-tools/schemas/tool-schemas';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';

const names = new Intl.ListFormat('en-GB', {type: 'conjunction'});

/** The instruments a lookup returned, in words. The chart shows the same. */
export const foundIn = ({name, status, found}: PlanStep) => {
  if (status !== 'done') return undefined;
  if (found.length > 0) {
    return `Found ${names.format(found.map(({slug}) => instrumentBySlug(slug)?.name ?? slug))}`;
  }
  return name === TOOL.searchInstruments ? 'Found nothing' : undefined;
};

type PlanLogProps = Readonly<{run: PlanRun}>;

/** Each lookup of a plan with what it returned. */
export const PlanLog: FC<PlanLogProps> = ({run: {steps, answerer}}) =>
  steps.length > 0 ? (
    <div
      role="group"
      aria-label={`${ANSWERER_WORDS[answerer].subject} looked up`}
      className="flex flex-col gap-2.5"
    >
      {steps.map((step) => (
        <ToolStep
          key={step.id}
          title={TOOL_TITLES[step.name] ?? step.name}
          input={step.arguments}
          status={step.status}
          note={foundIn(step)}
        />
      ))}
    </div>
  ) : null;
