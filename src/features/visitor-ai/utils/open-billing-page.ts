import type {PlanAccess} from '@tensorpass/aiconnect';

/**
 * Opens TensorPass's own page for paying, in a tab of its own. The tab opens
 * empty with the press, or the browser would block it, and gets no hold of ours.
 * Where it is blocked all the same, this page goes there.
 */
export const openBillingPage = async (access: PlanAccess, plan: string) => {
  const tab = window.open('', '_blank');
  if (tab) tab.opener = null;
  try {
    const {href, protocol} = new URL(await access.billingPage(plan));
    if (protocol !== 'https:') throw new Error('This is no page to pay on.');
    if (tab) tab.location.href = href;
    else window.location.assign(href);
  } catch (error) {
    tab?.close();
    throw error;
  }
};
