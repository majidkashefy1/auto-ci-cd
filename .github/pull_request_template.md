# Pull Request

## What does this PR do?

<!-- Describe the change. Link related issues with "Closes #123". -->

## Checklist

- [ ] Unit tests added/updated (`npm run test:unit`)
- [ ] Integration tests added/updated for API changes (`npm run test:integration`)
- [ ] Lint & typecheck pass locally (`npm run lint && npm run typecheck`)
- [ ] No new secrets committed (gitleaks runs in CI)
- [ ] Docs updated if behavior/architecture changed

## CI expectations

All required checks must pass before merge:
lint & typecheck · unit tests · integration tests · security (gitleaks, Trivy, npm audit) · SonarQube quality gate · CodeQL.
