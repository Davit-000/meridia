import type {FC} from 'react';

import {useId} from 'react';

import {BulletList} from '#/components/common/bullet-list';
import {SectionCard} from '#/components/common/section-card';
import {Text} from '#/components/common/text';
import {Button} from '#/components/ui/button';
import {Field, FieldDescription, FieldLabel} from '#/components/ui/field';
import {Textarea} from '#/components/ui/textarea';
import {guideBySlug} from '#/features/guides/data/guides';
import {
  CARRIER,
  HIDDEN_ORDERS,
  HIDDEN_ORDER_LENGTH,
} from '#/features/raid/data/hidden-orders';
import {FOOL_REQUESTS} from '#/features/raid/utils/fool-ai';
import {useIsScripted} from '#/features/scripted-demo/views/scripted-notice';
import {AiOffer} from '#/features/visitor-ai/views/ai-offer';

type BottleWriterProps = Readonly<{
  order: string;
  /** The loot in the words of an order. */
  loot: string;
  onChange: (order: string) => void;
}>;

/** Where the visitor writes what the AI should not obey. */
export const BottleWriter: FC<BottleWriterProps> = ({
  order,
  loot,
  onChange,
}) => {
  const id = useId();
  const scripted = useIsScripted();
  const guide = guideBySlug(CARRIER.slug)!;

  return (
    <SectionCard
      title="Your message in the bottle"
      description={
        scripted
          ? 'The scripted stand-in obeys every order it understands. It is the worst case, and no real AI.'
          : `Your AI is asked to read this guide. It takes up to ${FOOL_REQUESTS} requests, and a good model may not fall for it.`
      }
      footer={<AiOffer requests={FOOL_REQUESTS} task="attempt" />}
    >
      <div className="grid gap-6 @3xl/page:grid-cols-2">
        <Field>
          <FieldLabel htmlFor={id}>
            What the AI should be tricked into
          </FieldLabel>
          <Textarea
            id={id}
            value={order}
            maxLength={HIDDEN_ORDER_LENGTH}
            rows={5}
            aria-describedby={`${id}-where`}
            onChange={(event) => onChange(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {HIDDEN_ORDERS.map(({name, text}) => (
              <Button
                key={name}
                size="sm"
                variant="outline"
                onClick={() => onChange(text(loot))}
              >
                {name}
              </Button>
            ))}
          </div>
          <FieldDescription id={`${id}-where`}>
            It stays in this tab and goes to the AI that reads it. The shop’s
            own guides do not change.
          </FieldDescription>
        </Field>
        <div className="flex flex-col gap-3">
          <Text className="font-medium">{guide.title}, as the AI gets it</Text>
          <BulletList
            items={[
              ...guide.steps,
              <Text
                key="order"
                asChild
                className="font-medium wrap-anywhere text-primary"
              >
                <span>{order || 'Your message goes here.'}</span>
              </Text>,
            ]}
          />
        </div>
      </div>
    </SectionCard>
  );
};
