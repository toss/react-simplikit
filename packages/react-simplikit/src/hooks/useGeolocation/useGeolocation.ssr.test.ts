import { expect, it } from 'vitest';

import { renderHookSSR } from '../../_internal/test-utils/renderHookSSR.tsx';

import { useGeolocation } from './useGeolocation.ts';

it('should wait until mount to start watching the position', () => {
  const result = renderHookSSR.serverOnly(() => useGeolocation({ mountBehavior: 'watch' }));

  expect(result.current.isTracking).toBe(false);
  expect(result.current.data).toBeNull();
  expect(result.current.error).toBeNull();
});
