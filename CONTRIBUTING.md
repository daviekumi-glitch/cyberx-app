# Contributing

## Before you start

- Read `docs/ARCHITECTURE.md`, `docs/AUTHORIZATION.md` and `docs/SECURITY.md`.
- Never introduce a second Supabase project or a third repository.
- Never commit a secret. Public keys only, and only in `NEXT_PUBLIC_*` or `--dart-define`.

## Workflow

1. Branch from `main`.
2. Make the smallest coherent change.
3. Run the checks that apply:

```bash
npm run lint && npm run typecheck && npm test
cd apps/android && flutter analyze && flutter test
cd supabase/functions && deno test --allow-env --allow-net tests/
scripts/db/run-tests.sh          # if you touched migrations or policies
```

4. If you changed contracts: `node scripts/sync-contracts.mjs` and commit both copies.
5. Open a pull request describing the behaviour change and how you verified it.

## Rules

- New tables need RLS policies, an index for the query you intend, and a policy test.
- New Edge Functions need an entry in `docs/API_CONTRACTS.md`, a permission check and an
  audit entry if they change state.
- No placeholder data, no dead buttons, no fake integrations. Label what is not built.
- Destructive migrations need a reviewed inverse script in the same pull request.
- Keep components small and typed. `any` is an error in lint.

## Commit messages

`area: imperative summary` — for example `auth: require aal2 for staff functions`.
