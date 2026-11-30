# ADR 0002: Ports and adapters around the assistant

**Status:** accepted

## Context

The web prototype simulates apps and uses browser speech; the Android product will use the accessibility service, on-device speech and a real backend.

## Decision

The `Assistant` depends only on interfaces: `OverlayPort`, `PhoneAutomation`, `SpeechSynthesizer`, `FamilyStore` and `IntentParser`. Concrete classes are created only in `main.ts`.

## Consequences

The assistant's safety rules are unit tested with fakes, and moving to Android replaces adapters without touching conversation logic.
