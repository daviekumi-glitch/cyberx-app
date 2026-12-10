# Parked GitHub Actions workflows

These workflows are complete but cannot be pushed to `.github/workflows/` yet: the
GitHub connection used to create this repository has the `repo` scope but not the
`workflow` scope, and GitHub refuses workflow files from such a token.

## Activate them

Either grant the connection the `workflow` scope and re-run the push, or move the files
with a token that has it:

```bash
mkdir -p .github/workflows
git mv ci/github-workflows/*.yml .github/workflows/
git commit -m "ci: enable GitHub Actions workflows"
git push
```

Once moved, the workflows run on the next push:

| File | Purpose |
| --- | --- |
| `web-ci.yml` | install, contracts check, lint, typecheck, test, production build |
| `android-ci.yml` | format check, analyze, tests, debug APK build |
| `backend-ci.yml` | migrations + 48 RLS assertions on Postgres 15 with pgvector, Deno function tests |
| `security.yml` | dependency audit, secret scan, client-bundle service-role check |
| `deploy.yml` | manual, environment-gated staging/production deploy |

The same limitation applies to `cyberx-admin/.github/workflows/`; its workflows are
parked in `cyberx-admin/ci/github-workflows/`.
