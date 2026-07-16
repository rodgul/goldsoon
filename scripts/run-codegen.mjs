import { generate } from '../lib/api-spec/node_modules/orval/dist/index.mjs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');
const specDir = path.resolve(root, 'lib/api-spec');
const apiClientReactSrc = path.resolve(root, 'lib/api-client-react/src');
const apiZodSrc = path.resolve(root, 'lib/api-zod/src');

const titleTransformer = (config) => {
  config.info ??= {};
  config.info.title = 'Api';
  return config;
};

await generate({
  'api-client-react': {
    input: {
      target: path.resolve(specDir, 'openapi.yaml'),
      override: { transformer: titleTransformer },
    },
    output: {
      workspace: apiClientReactSrc,
      target: 'generated',
      client: 'react-query',
      mode: 'split',
      baseUrl: '/api',
      clean: true,
      prettier: true,
      override: {
        fetch: { includeHttpResponseReturnType: false },
        mutator: {
          path: path.resolve(apiClientReactSrc, 'custom-fetch.ts'),
          name: 'customFetch',
        },
      },
    },
  },
  zod: {
    input: {
      target: path.resolve(specDir, 'openapi.yaml'),
      override: { transformer: titleTransformer },
    },
    output: {
      workspace: apiZodSrc,
      client: 'zod',
      target: 'generated',
      schemas: { path: 'generated/types', type: 'typescript' },
      mode: 'split',
      clean: true,
      prettier: true,
      override: {
        zod: {
          coerce: {
            query: ['boolean', 'number', 'string'],
            param: ['boolean', 'number', 'string'],
            body: ['bigint', 'date'],
            response: ['bigint', 'date'],
          },
        },
        useDates: true,
        useBigInt: true,
      },
    },
  },
});

console.log('Codegen complete.');
