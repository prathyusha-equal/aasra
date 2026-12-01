<img src="public/aasra-logo.png" alt="Aasra logo" width="88">

# Aasra

**A voice app that gives older people and people with disabilities the freedom to use their phones on their own, hands-free.** Family members can link Aasra on their phones to keep track and help when needed, with the user's consent.

Built for _India Runs on Voice_ (Scaler × Wispr Flow), Theme 5: Everyday access.

**▶ Try it live: https://prathyusha-equal.github.io/aasra/** (no install, no sign-in)

### Where voice works

| Device / browser            | Voice input                                                                                 |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| Chrome or Edge on a desktop | ✅ Allow the microphone when asked                                                          |
| Chrome on Android           | ✅ Allow the microphone when asked                                                          |
| iPhone / iPad (any browser) | ⚠️ Turn on Dictation (Settings → General → Keyboard). If it still fails, use the typing box |
| Safari on Mac, Firefox      | ⚠️ Limited or none. Aasra says so and points to the typing box                              |

Every flow also works without a microphone: tap a suggestion chip or type in the box below the phone. On iPhone, the keyboard's own mic key works in that box.

### What is real and what is simulated

- **Real:** speech recognition and spoken replies (the browser's Web Speech API), intent understanding in Telugu, Hindi and English, the yes-before-action rule, scam-signal checks, and the live family sync between two tabs. YouTube and WhatsApp can be opened for real from the result card.
- **Simulated:** the Rapido, WhatsApp, Phone and Messages screens are mock-ups that show what the Android app would tap through. No ride is booked and no message is sent.
- **Not yet built:** the items under [Production path](#production-path-android).

## Quick start

**With Docker (one command):**

```bash
docker compose up --build
```

Then open **http://localhost:3000**. No secret keys or `.env` file are needed.

**Without Docker:**

```bash
npm install
npm run dev        # http://localhost:5173
```

Open it in Chrome or Edge for voice input. Without a microphone, use the suggestion chips or the demo box below the phone.

| Command                                                  | What it does                                   |
| -------------------------------------------------------- | ---------------------------------------------- |
| `npm run dev`                                            | Start the dev server with hot reload           |
| `npm test`                                               | Run unit tests (Vitest, jsdom)                 |
| `npm run check`                                          | Typecheck, lint and test, as CI does           |
| `npm run build`                                          | Typecheck and build static files into `dist/`  |
| `docker build -t aasra . && docker run -p 8080:80 aasra` | Typecheck, lint, test, build and serve (nginx) |

## What the prototype shows

Two linked phones on one page: **Amma's phone** (the user) and **Raghu's phone** (her son's family app).

- **The Aasra button** floats over the home screen and every app. Tap to talk and tap again to send, hold to talk and release to send, or drag it anywhere.
- **Aasra does the task visibly.** It opens Rapido, YouTube, WhatsApp, Phone or Messages and taps through each step.
- **Nothing happens without her yes.** Bookings, messages and calls all wait for confirmation, by voice or with large buttons.
- **Health questions never get a dose.** Aasra offers to call her doctor instead.
- **Scam SMS** are checked and flagged, and family is alerted.
- **Family helps remotely.** Raghu sends reminders and cab requests; her phone asks her first; he sees outcomes, never her messages.
- **Consent is hers.** "Remove Raghu's access" unlinks the family app instantly.

Open the app in two tabs and the phones stay in sync (via `BroadcastChannel`), like two real devices.

## Architecture

```
src/
├── main.ts         Composition root: the only place that knows concrete classes
├── config/         Demo profile, places, fares, languages
├── i18n/           Typed messages in Telugu, Hindi and English
├── domain/         Pure logic: intent parsing, replies, scam detection, timeline
├── assistant/      The conversation state machine and the ports it depends on
├── automation/     Cancellable step runner and simulated app screens
├── services/       Speech (Web Speech API) and family state (store with tab sync)
├── ui/             Overlay, Aasra button, home screen, family app, demo controls
└── styles/         CSS split by concern, with light and dark tokens
```

The `Assistant` depends only on interfaces (`OverlayPort`, `PhoneAutomation`, `SpeechSynthesizer`, `FamilyStore`, `IntentParser`). In the web prototype these are backed by simulated screens and browser speech; in the Android app they'd be backed by the accessibility service, on-device speech and a real-time backend, without changing the assistant.

See [docs/architecture.md](docs/architecture.md) for diagrams and [docs/adr](docs/adr) for key decisions.

## Production path (Android)

- **Accessibility service** reads the screen and taps, types and scrolls inside any app.
- **On-device wake word** ("Hi Aasra") in a foreground service, plus the floating button.
- **Indian-language speech recognition** across 22 languages, and an LLM behind `IntentParser` for mixed-language requests and multi-step planning, with the rule-based parser as fallback.
- **Notification listener** for on-device scam checks of SMS and WhatsApp previews.
- **Push messaging** behind `FamilyStore`, with every family action confirmed on the user's phone.

## License

MIT
