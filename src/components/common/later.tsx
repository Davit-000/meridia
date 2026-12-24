'use no memo';

import type {FC, ReactNode} from 'react';

import {Suspense, use, useState} from 'react';
import {CatchBoundary} from '@tanstack/react-router';

import {ErrorAlert} from '#/components/common/error-alert';
import {Button} from '#/components/ui/button';

type LaterOptions = Readonly<{
  /** What did not load, at the start of a sentence. */
  name: string;
  /**
   * What stands in its place, around the message when it did not load. Missing
   * for a part that nobody has to wait for.
   */
  place?: (message?: ReactNode) => ReactNode;
}>;

/** A part of the page whose code is not in the first load. */
export type Later<TProps> = FC<TProps> & {
  /**
   * Asks for the code before it is needed, so that nobody waits for it. Ends when
   * the code is there or did not load, and never fails.
   */
  preload: () => Promise<void>;
};

/**
 * Makes a part whose file comes when it is first shown, or when `preload` asks
 * for it. When the file does not arrive, only this part says so and offers to
 * try again. The page around it stays.
 */
export const later = <TProps extends object>(
  load: () => Promise<FC<TProps>>,
  {name, place = (message = null) => message}: LaterOptions,
): Later<TProps> => {
  let Part: FC<TProps> | undefined;
  let loading: Promise<FC<TProps>> | undefined;

  /** The file that is on its way, or a new try when there is none. */
  const ask = () => {
    if (loading) return loading;
    const asked = load();
    loading = asked;
    asked.then(
      (part) => {
        Part = part;
      },
      (error: unknown) => {
        loading = undefined;
        console.warn(`${name} did not load:`, error);
      },
    );
    return asked;
  };

  type LoadedProps = Readonly<{asked?: Promise<FC<TProps>>; props: TProps}>;

  const Loaded: FC<LoadedProps> = ({asked, props}) => {
    // Not from the promise when it is there, since that would take a moment.
    const Shown = Part ?? use(asked ?? ask());
    return <Shown {...props} />;
  };

  const PartLater: FC<TProps> = (props) => {
    const [asked, setAsked] = useState(() => (Part ? undefined : ask()));
    const [triedAgain, setTriedAgain] = useState(false);
    const tryAgain = () => {
      setTriedAgain(true);
      setAsked(ask());
    };

    return (
      <CatchBoundary
        getResetKey={() => asked}
        errorComponent={() =>
          place(
            <NotLoaded
              name={name}
              onTryAgain={triedAgain ? undefined : tryAgain}
            />,
          )
        }
      >
        <Suspense fallback={place()}>
          <Loaded asked={asked} props={props} />
        </Suspense>
      </CatchBoundary>
    );
  };

  return Object.assign(PartLater, {
    preload: async () => {
      // `ask` has logged a failure, and the part itself shows it.
      if (!Part) await ask().catch(() => undefined);
    },
  });
};

type NotLoadedProps = Readonly<{
  name: string;
  /**
   * Missing once that did not help. Some browsers remember that a file failed,
   * and only a new page asks for it again. It ends what this one holds, so the
   * visitor has to choose it.
   */
  onTryAgain?: () => void;
}>;

const NotLoaded: FC<NotLoadedProps> = ({name, onTryAgain}) => (
  <div className="flex flex-col items-start gap-3">
    <ErrorAlert>
      {`${name} did not load. The connection may have broken off.`}
    </ErrorAlert>
    <Button
      variant="outline"
      onClick={onTryAgain ?? (() => window.location.reload())}
    >
      {onTryAgain ? 'Try again' : 'Load the page again'}
    </Button>
  </div>
);
