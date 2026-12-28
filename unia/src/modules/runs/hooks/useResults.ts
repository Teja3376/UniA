import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { get } from '@/lib/http-client';
import { isActive } from '@/modules/runs/constants';
import type { CheckKind, CheckResult, CheckStatus, Page, Run } from '@/modules/runs/types';

export const useResults = (run: Run, filter: { status?: CheckStatus; kind?: CheckKind; module?: string; page: number }) =>
  useQuery({
    queryKey: ['results', run.id, filter],
    queryFn: () => get<Page<CheckResult>>(`/runs/${run.id}/results`, filter),
    placeholderData: keepPreviousData,
    refetchInterval: isActive(run.state) ? 4_000 : false,
  });
