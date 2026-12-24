import type {FC, KeyboardEvent} from 'react';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {useEffectEvent, useLayoutEffect, useRef} from 'react';
import {SearchIcon, SparklesIcon, SquareIcon} from 'lucide-react';
import {useNavigate} from '@tanstack/react-router';

import {AiTaskStatus} from '#/components/common/ai-task-status';
import {InputGroupButton} from '#/components/ui/input-group';
import {withoutEmpty} from '#/features/catalog/utils/catalog-filters';
import {EXAMPLE_SEARCH} from '#/features/catalog/data/example-search';
import {useAnswerer} from '#/features/visitor-ai/hooks/use-answerer';
import {ANSWERER_WORDS} from '#/features/visitor-ai/utils/answerer';
import {LeftTask} from '#/features/visitor-ai/views/left-task';
import {PlanOffer} from '#/features/visitor-ai/views/plan-offer';
import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';
import {useAppForm} from '#/integrations/form';

type FinderFormProps = Readonly<{query?: string}>;

/** Keywords need nothing. A description is turned into filters by the visitor's AI. */
export const FinderForm: FC<FinderFormProps> = ({query = ''}) => {
  const navigate = useNavigate();
  const answerer = useAnswerer();
  const {start, stop, drop, status, problem, refusal, left} = useVisitorAi({
    name: 'search',
  });

  const show = (filters: CatalogFilters) =>
    navigate({
      to: '/catalog',
      search: withoutEmpty(filters),
      resetScroll: false,
    });

  const form = useAppForm({
    defaultValues: {description: query},
    onSubmit: ({value}) => {
      // An answer that comes later would replace this search.
      drop();
      return show({query: value.description.trim()});
    },
  });
  // Another form in its place would take the focus from the button or the field
  // that asked for the search. So this one starts afresh with each other query,
  // also after a step back.
  const shown = useRef(query);
  const startAfresh = useEffectEvent(() => {
    if (shown.current === query) return;
    shown.current = query;
    drop();
    form.reset({description: query});
  });
  useLayoutEffect(() => startAfresh(), [query]);

  const findWithAi = () =>
    start(async (session, signal) => {
      const {findFilters} =
        await import('#/features/catalog/utils/find-filters');
      const {description} = form.state.values;
      const filters = await findFilters(session, description.trim(), signal);
      signal.throwIfAborted();
      await show(filters);
    }, form.state.values.description);

  const submitOnEnter = (event: KeyboardEvent) => {
    const writing = event.shiftKey || event.nativeEvent.isComposing;
    if (event.key !== 'Enter' || writing) return;
    event.preventDefault();
    void form.handleSubmit();
  };

  const aiButton =
    status === 'idle' ? (
      <form.Subscribe selector={({values}) => !values.description.trim()}>
        {(empty) => (
          <InputGroupButton
            variant="default"
            size="sm"
            disabled={empty}
            onClick={findWithAi}
          >
            <SparklesIcon data-icon="inline-start" />
            Find with AI
          </InputGroupButton>
        )}
      </form.Subscribe>
    ) : (
      <InputGroupButton variant="default" size="sm" onClick={stop}>
        <SquareIcon data-icon="inline-start" />
        Stop
      </InputGroupButton>
    );

  return (
    <form
      role="search"
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label="Name a reading, or describe the job"
            placeholder={EXAMPLE_SEARCH}
            maxLength={400}
            onKeyDown={submitOnEnter}
            actions={
              <>
                {aiButton}
                <InputGroupButton type="submit" variant="outline" size="sm">
                  <SearchIcon data-icon="inline-start" />
                  Search keywords
                </InputGroupButton>
              </>
            }
          />
        )}
      </form.AppField>
      <AiTaskStatus
        status={status}
        running={`${ANSWERER_WORDS[answerer ?? 'own'].subject} is choosing filters`}
        problem={problem}
      />
      <PlanOffer refusal={refusal} />
      <LeftTask
        left={left}
        onGoOn={({detail = ''}) => {
          form.setFieldValue('description', detail);
          findWithAi();
        }}
      >
        You wanted a search before you signed in.
      </LeftTask>
    </form>
  );
};
