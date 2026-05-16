---
name: matchday-promotion-rules
description: Use when changing campaign or promotion eligibility behavior for Matchday Commerce Autopilot.
---

# Matchday Promotion Rules

- Keep promotion logic deterministic and test-first.
- Do not call live sports APIs.
- Store and compare money in minor units.
- Treat match result and final-whistle time as explicit campaign and simulator inputs.
- Cover success, product mismatch, basket too low, result mismatch, and missing final-whistle input in tests.
