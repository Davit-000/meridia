import type {FC} from 'react';
import type {CatalogFilters} from '#/features/catalog/utils/catalog-filters';

import {useNavigate} from '@tanstack/react-router';

import {Button} from '#/components/ui/button';
import {withoutEmpty} from '#/features/catalog/utils/catalog-filters';
import {useVisitorAi} from '#/integrations/ai-connect/use-visitor-ai';
import {useAppForm} from '#/integrations/form';
import {ScriptedOffer} from '#/features/scripted-demo/views/scripted-offer';

type FinderProps = Readonly<{query?: string}>;

/** Keywords need nothing. A description is turned into filters by the visitor's AI. */
export const Finder: FC<FinderProps> = ({query = ''}) => {
  const navigate = useNavigate();
  const {start, stop, status, problem} = useVisitorAi();

  const show = (filters: CatalogFilters) =>
    navigate({to: '/', search: withoutEmpty(filters), hash: 'catalog'});

  const form = useAppForm({
    defaultValues: {description: query},
    onSubmit: ({value}) => show({query: value.description.trim()}),
  });

  const findWithAi = (description: string) =>
    start(async (session, signal) => {
      const {findFilters} =
        await import('#/features/catalog/utils/find-filters');
      await show(await findFilters(session, description, signal));
    });

  return (
    <form
      role="search"
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        void form.handleSubmit();
      }}
      onKeyDown={(event) => {
        const typing = event.target instanceof HTMLTextAreaElement;
        if (!typing || event.key !== 'Enter' || event.shiftKey) return;
        if (event.nativeEvent.isComposing) return;
        event.preventDefault();
        void form.handleSubmit();
      }}
    >
      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label="Name a reading, or describe the job"
            placeholder="Wind on a ridge, under $150, nothing that needs charging"
            rows={2}
            maxLength={400}
          />
        )}
      </form.AppField>
      <div className="flex flex-wrap gap-3">
        <form.Subscribe selector={(state) => state.values.description.trim()}>
          {(description) =>
            status === 'idle' ? (
              <Button
                type="button"
                disabled={!description}
                onClick={() => findWithAi(description)}
              >
                Find with my AI
              </Button>
            ) : (
              <Button type="button" onClick={stop}>
                Stop
              </Button>
            )
          }
        </form.Subscribe>
        <Button type="submit" variant="outline">
          Search keywords
        </Button>
      </div>
      <p role="status" className="empty:hidden">
        {status === 'running' ? 'Your AI is choosing filters' : null}
        {status === 'waiting' ? 'Connect your AI to continue' : null}
      </p>
      {problem ? (
        <p role="alert" className="text-destructive">
          {problem}
        </p>
      ) : null}
      <ScriptedOffer />
    </form>
  );
};
