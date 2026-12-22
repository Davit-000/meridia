import type {ComponentProps, FC} from 'react';
import type {Components} from 'streamdown';

import {Streamdown} from 'streamdown';
import {useRouter} from '@tanstack/react-router';

import {ExternalLink} from '#/components/common/external-link';
import {Separator} from '#/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table';

type AnswerLinkProps = Readonly<
  ComponentProps<'a'> & {linkAllowed: (href: string) => boolean}
>;

/** Draws a link the guards allow. One of our own pages opens beside the chat. */
const AnswerLink: FC<AnswerLinkProps> = ({
  href = '',
  linkAllowed,
  children,
}) => {
  const router = useRouter();
  if (!linkAllowed(href)) return children;

  const url = new URL(href, window.location.origin);
  const ours = url.origin === window.location.origin;
  return (
    <ExternalLink
      href={href}
      {...(ours
        ? {
            onClick: (event) => {
              if (event.metaKey || event.ctrlKey || event.shiftKey) return;
              event.preventDefault();
              router.history.push(url.pathname + url.search + url.hash);
            },
          }
        : {target: '_blank', rel: 'noreferrer'})}
    >
      {children}
    </ExternalLink>
  );
};

type AnswerTextProps = Readonly<{
  text: string;
  streaming: boolean;
  linkAllowed: (href: string) => boolean;
}>;

/** The answer's Markdown, with our own components. It holds no images or HTML. */
export const AnswerText: FC<AnswerTextProps> = ({
  text,
  streaming,
  linkAllowed,
}) => {
  const components: Components = {
    a: ({href, children}) => (
      <AnswerLink href={href} linkAllowed={linkAllowed}>
        {children}
      </AnswerLink>
    ),
    hr: () => <Separator />,
    img: () => null,
    table: ({children}) => <Table>{children}</Table>,
    thead: ({children}) => <TableHeader>{children}</TableHeader>,
    tbody: ({children}) => <TableBody>{children}</TableBody>,
    tr: ({children}) => <TableRow>{children}</TableRow>,
    th: ({children}) => <TableHead>{children}</TableHead>,
    td: ({children}) => (
      <TableCell className="align-top whitespace-normal">{children}</TableCell>
    ),
  };

  return (
    <Streamdown
      data-slot="answer-text"
      className="text-base [&_:is(ol,ul)]:list-outside [&_:is(ol,ul)]:pl-5"
      components={components}
      controls={false}
      isAnimating={streaming}
      linkSafety={{enabled: false}}
      skipHtml
    >
      {text}
    </Streamdown>
  );
};
