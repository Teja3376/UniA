import { Suspense } from 'react';

import NewRunPage from '@/modules/runs/pages/new-run-page';

// Suspense: the page reads ?url= from the query string.
export default function Page() {
  return (
    <Suspense>
      <NewRunPage />
    </Suspense>
  );
}
