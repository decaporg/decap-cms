import { gql } from 'graphql-tag';

export const files = gql`
  query files($repo: ID!, $branch: String!, $path: String!, $recursive: Boolean!, $cursor: String) {
    project(fullPath: $repo) {
      repository {
        tree(ref: $branch, path: $path, recursive: $recursive) {
          blobs(after: $cursor) {
            nodes {
              type
              id: sha
              path
              name
            }
            pageInfo {
              endCursor
              hasNextPage
            }
          }
        }
      }
    }
  }
`;

export function entryPage(paths: string[], includeProfile: boolean) {
  const variables = Object.fromEntries(paths.map((path, index) => [`path${index}`, path]));
  const params = Object.keys(variables).map(name => `$${name}`);
  const commits = params.map(
    (param, index) => `
      tree${index}: tree(ref: $branch, path: ${param}) {
        lastCommit {
          authorName authorEmail authoredDate
          ${includeProfile ? 'author { name username publicEmail }' : ''}
        }
      }`,
  );
  const query = gql`
    query entryPage($repo: ID!, $branch: String!, ${params.map(p => `${p}: String!`).join(', ')}) {
      project(fullPath: $repo) {
        repository {
          blobs(ref: $branch, paths: [${params.join(', ')}]) {
            nodes { path oid rawBlob storedExternally }
          }
          ${commits.join('\n')}
        }
      }
    }
  `;
  return { query, variables };
}
