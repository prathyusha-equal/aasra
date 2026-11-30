# Architecture

## Layers

```mermaid
flowchart TD
  UI["ui/ (overlay, Aasra button, family app)"] --> A["assistant/ (state machine)"]
  A --> D["domain/ (pure logic)"]
  A -->|OverlayPort| UI
  A -->|PhoneAutomation| AU["automation/ (simulated apps)"]
  A -->|SpeechSynthesizer| S["services/speech"]
  A -->|FamilyStore| ST["services/store"]
  A -->|IntentParser| D
  M["main.ts (composition root)"] --> UI & A & AU & S & ST
```

Dependencies point inwards. `domain/` imports nothing from the browser, so it is fully unit tested. `assistant/` talks to the outside world only through the ports in `assistant/ports.ts`.

## A request, end to end

```mermaid
sequenceDiagram
  actor Amma
  participant B as AssistButton
  participant V as VoiceInputController
  participant A as Assistant
  participant P as PhoneAutomation
  participant O as VoiceOverlay
  Amma->>B: tap or hold
  B->>V: startListening()
  Amma->>V: "Book a Rapido to Apollo Hospital"
  V->>A: handle(text)
  A->>P: quoteRide(destination, signal)
  P-->>O: status("Checking fares…")
  A->>O: card(fare, Yes/No)
  Amma->>A: "Avunu" (yes)
  A->>P: bookRide(...)
  A->>O: caption(driver details)
```

## Key invariants

- **At most one pending question.** `Assistant.pending` is a discriminated union; every flow that needs consent sets it, and only an explicit yes completes it.
- **One phone task at a time.** `runTask` aborts the previous task's `AbortSignal` before starting a new one, so a new request never races an old one.
- **Family sees outcomes only.** `ActivityEvent` never contains message text; the timeline is derived by the pure `buildTimeline` function.
- **Text is never HTML.** All dynamic content goes through `el()`, which inserts text nodes. Only static icon markup uses `innerHTML`.

## Extending

- **New language:** add patterns in `domain/lexicon.ts` and `domain/places.ts`, a `Messages` object in `i18n/messages.ts` (the compiler flags anything missing), and an entry in `config/languages.ts`.
- **LLM understanding:** implement `IntentParser` and wrap it in `FallbackIntentParser` in `main.ts`.
- **Real backend:** implement `FamilyStore` against your backend; nothing else changes.
