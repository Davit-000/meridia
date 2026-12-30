import {useEffect, useState} from 'react';
import {useRouterState} from '@tanstack/react-router';
import {useAiConnect} from '@tensorpass/aiconnect-react';

/**
 * Has AI Connect take the waiting question along to another browser. Returns
 * the address that opens this page in Safari with it, for another browser of an
 * iPhone. AI Connect's own window has offered only its app there since 0.1.30,
 * and the app does not get the question.
 */
export const useHandOver = (question: string) => {
  const {client} = useAiConnect();
  // The address bar follows the router's location a moment later, and AI Connect
  // reads the address bar. Once the page is there, both are the same.
  const page = useRouterState({
    select: ({resolvedLocation}) => resolvedLocation?.href,
  });
  const [safariUrl, setSafariUrl] = useState<string | null>(null);

  useEffect(() => {
    client.carryQuestion(question);
    // Read after that, and again on another page: it has both in it.
    const route = client.walletRoute;
    setSafariUrl(
      question && route.kind === 'iphoneBrowser' ? route.safariUrl : null,
    );
  }, [client, question, page]);

  return safariUrl;
};
