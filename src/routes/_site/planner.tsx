import {createFileRoute, redirect} from '@tanstack/react-router';

/** The planner is on the home page now. Old links still lead to it. */
export const Route = createFileRoute('/_site/planner')({
  beforeLoad: () => {
    throw redirect({to: '/', statusCode: 301});
  },
});
