import { describe, expect, it } from "vitest";
import { pickVoice } from "../src/services/speech/browserSynthesizer";

const voice = (lang: string, name = lang) => ({ lang, name }) as SpeechSynthesisVoice;

describe("pickVoice", () => {
  const voices = [voice("en-US"), voice("en-IN"), voice("hi-IN"), voice("te_IN", "Telugu")];

  it("prefers an exact match", () => {
    expect(pickVoice(voices, "en-IN")?.lang).toBe("en-IN");
  });

  it("normalises underscores and matches the language", () => {
    expect(pickVoice(voices, "te-IN")?.name).toBe("Telugu");
  });

  it("falls back to any voice of the same language", () => {
    expect(pickVoice([voice("hi-XX")], "hi-IN")?.lang).toBe("hi-XX");
  });

  it("returns null when no voice exists, so the caller can use English", () => {
    expect(pickVoice([voice("en-US")], "te-IN")).toBeNull();
  });
});
