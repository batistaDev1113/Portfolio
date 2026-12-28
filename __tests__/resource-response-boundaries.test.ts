/** @jest-environment node */

import { describe, expect, test } from '@jest/globals';
import { GET as getLlmsTxt } from '../app/llms.txt/route';
import { GET as getMarkdownHome } from '../app/index.md/route';
import { GET as getOpenApi } from '../app/openapi.json/route';
import { GET as getApiCatalog } from '../app/.well-known/api-catalog/route';
import { GET as getAuthorizationServerMetadata } from '../app/.well-known/oauth-authorization-server/route';
import { GET as getProtectedResourceMetadata } from '../app/.well-known/oauth-protected-resource/route';
import { GET as getOpenGraphImage } from '../app/og-preview/route';

const machineResources = [
  { pathname: '/llms.txt', get: getLlmsTxt },
  { pathname: '/index.md', get: getMarkdownHome },
  { pathname: '/openapi.json', get: getOpenApi },
  { pathname: '/.well-known/api-catalog', get: getApiCatalog },
  {
    pathname: '/.well-known/oauth-authorization-server',
    get: getAuthorizationServerMetadata,
  },
  {
    pathname: '/.well-known/oauth-protected-resource',
    get: getProtectedResourceMetadata,
  },
];

describe('machine-readable search boundaries', () => {
  test.each(machineResources)(
    '$pathname remains accessible but declares noindex',
    async ({ get }) => {
      const response = get();

      expect(response.status).toBe(200);
      expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
    }
  );
});

describe('Open Graph image search boundary', () => {
  test('remains an accessible image but declares noindex', async () => {
    const response = await getOpenGraphImage();

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('image/png');
    expect(response.headers.get('X-Robots-Tag')).toBe('noindex');
  });
});
