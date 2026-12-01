import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/phone.css";
import "./styles/apps.css";
import "./styles/theme.css";
import "./styles/overlay.css";
import "./styles/family.css";
import "./styles/dictation.css";

import { Assistant } from "./assistant/assistant";
import { AutomationRunner } from "./automation/runner";
import { SimulatedPhone } from "./automation/simulatedPhone";
import type { Lang } from "./domain/types";
import { RuleBasedIntentParser } from "./domain/intentParser";
import { MESSAGES } from "./i18n/messages";
import { BrowserSynthesizer } from "./services/speech/browserSynthesizer";
import { WebSpeechRecognizer } from "./services/speech/webSpeechRecognizer";
import { BroadcastFamilyStore } from "./services/store/familyStore";
import { AssistButton } from "./ui/assistButton";
import { bindDemoControls } from "./ui/demoControls";
import { byId } from "./ui/dom";
import { FamilyApp } from "./ui/familyApp";
import { bindHomeScreen, syncAppPadding } from "./ui/homeScreen";
import { VoiceInputController } from "./ui/voiceInput";
import { VoiceOverlay } from "./ui/voiceOverlay";
import { SiriDictation } from "./ui/siriDictation";

/** Composition root: the only place that knows about concrete implementations. */
function bootstrap(): void {
  let lang: Lang = "te";
  const getLang = () => lang;

  const sheet = byId("sheet");
  const appLayer = byId("appview");
  const buttonEl = byId("mic");

  const speaker = new BrowserSynthesizer();
  const recognizer = new WebSpeechRecognizer();
  const store = new BroadcastFamilyStore();

  let assistant: Assistant | null = null;
  let button: AssistButton | null = null;
  let voice: VoiceInputController | null = null;

  const overlay = new VoiceOverlay(sheet, byId("live"), byId("chat"), {
    lang: getLang,
    isBusy: () => Boolean(assistant?.awaitingAnswer || voice?.listening || speaker.speaking),
    onAnswer: (reply) => void assistant?.answer(reply),
    onOpenChange: () => undefined,
    onLayoutChange: () => {
      syncAppPadding(appLayer, sheet);
      button?.setRaised(sheet.classList.contains("open") && !sheet.classList.contains("mini"));
    },
  });

  const phone = new SimulatedPhone(appLayer, new AutomationRunner(appLayer.parentElement ?? appLayer));
  assistant = new Assistant({
    overlay,
    phone,
    speaker,
    store,
    parser: new RuleBasedIntentParser(),
    lang: getLang,
  });
  const a = assistant;

  // When voice can't be used, point her at the typing box. On iPhone its keyboard has a
  // mic key, so she can still speak through the keyboard's own dictation.
  const offerTyping = () => {
    const form = byId("typeForm");
    form.scrollIntoView({ behavior: "smooth", block: "center" });
    form.classList.add("attention");
    setTimeout(() => form.classList.remove("attention"), 4000);
    byId<HTMLInputElement>("typeIn").focus({ preventScroll: true });
  };

  const dictation = new SiriDictation(appLayer.parentElement ?? appLayer, byId("dtext"), byId("dhint"));
  voice = new VoiceInputController(
    recognizer,
    speaker,
    overlay,
    dictation,
    getLang,
    (text) => void a.handle(text),
    () => a.awaitingAnswer,
    offerTyping,
  );
  const v = voice;
  button = new AssistButton(buttonEl, {
    canListen: () => v.available,
    isListening: () => v.listening,
    startListening: () => v.start(),
    stopListening: (cancel) => v.stop(cancel),
    onHoldStart: () => v.markHold(),
    onUnavailable: () => {
      overlay.hint("Voice works in Chrome. For now, type below or use the suggestions.");
      offerTyping();
    },
  });
  voice.attach(button);

  store.subscribe((snapshot) => a.onFamilyUpdate(snapshot));
  new FamilyApp(store);

  bindHomeScreen(() => {
    speaker.cancel();
    a.goHome();
    overlay.close();
  });
  byId("closeSheet").addEventListener("click", () => {
    speaker.cancel();
    overlay.close();
  });
  bindDemoControls({
    say: (text) => void a.handle(text),
    simulateScamSms: () =>
      void a.receiveSms(
        "VK-BNKKYC",
        "Dear customer, your bank KYC has expired. Share the OTP sent to you to avoid account block: http://bit.ly/kyc-upd8",
      ),
    setLanguage: (next) => {
      lang = next;
    },
    reset: () => {
      a.reset();
      overlay.startTurn();
      overlay.caption(MESSAGES[lang].greet);
    },
  });

  byId("status").textContent = recognizer.available
    ? "Runs fully in the browser. Spoken replies use your device’s voices."
    : "Voice input needs Chrome or Edge. Use the suggestions or the demo box below the phone.";
}

bootstrap();
