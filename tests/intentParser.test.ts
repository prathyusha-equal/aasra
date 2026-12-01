import { describe, expect, it } from "vitest";
import { FallbackIntentParser, parseIntentByRules } from "../src/domain/intentParser";
import type { IntentParser } from "../src/domain/intentParser";

describe("parseIntentByRules", () => {
  it.each([
    ["Book a Rapido to Apollo Hospital", { kind: "bookRide", destination: "Apollo Hospital" }],
    ["అపోలో హాస్పిటల్‌కి రాపిడో బుక్ చేయి", { kind: "bookRide", destination: "Apollo Hospital" }],
    ["मंदिर के लिए ऑटो बुक करो", { kind: "bookRide", destination: "Temple" }],
    ["Book an auto", { kind: "bookRide", destination: null }],
  ])("understands ride requests: %s", (utterance, expected) => {
    expect(parseIntentByRules(utterance)).toEqual(expected);
  });

  it("cleans up media titles", () => {
    expect(parseIntentByRules("play hanuman chalisa on youtube")).toEqual({
      kind: "playMedia",
      query: "Hanuman Chalisa",
    });
  });

  it("strips Hindi and Telugu 'play' verbs from titles", () => {
    expect(parseIntentByRules("हनुमान चालीसा चला दो")).toEqual({ kind: "playMedia", query: "हनुमान चालीसा" });
    expect(parseIntentByRules("హనుమాన్ చాలీసా పెట్టు")).toEqual({ kind: "playMedia", query: "హనుమాన్ చాలీసా" });
  });

  it("routes any medicine question to health, never to another flow", () => {
    expect(parseIntentByRules("Can I take two sugar tablets?").kind).toBe("health");
    expect(parseIntentByRules("मेरी दवा कब लेनी है").kind).toBe("health");
  });

  it("extracts the message for Raghu", () => {
    expect(parseIntentByRules("Tell Raghu I have reached the temple")).toEqual({
      kind: "sendMessage",
      contact: "Raghu",
      message: "I have reached the temple",
    });
  });

  it("treats 'tell Raghu …' as a message even when it mentions an auto or tablets", () => {
    expect(parseIntentByRules("Tell Raghu I'm going to the hospital by auto")).toEqual({
      kind: "sendMessage",
      contact: "Raghu",
      message: "I'm going to the hospital by auto",
    });
    expect(parseIntentByRules("Tell Raghu I took my tablets").kind).toBe("sendMessage");
  });

  it("sends to the person named, not always Raghu", () => {
    expect(parseIntentByRules("Message Dr. Sharma that I am feeling better")).toEqual({
      kind: "sendMessage",
      contact: "Dr. Sharma",
      message: "I am feeling better",
    });
  });

  it("strips the Hindi 'tell Raghu' instruction from the message", () => {
    expect(parseIntentByRules("रघु को बता दो मैं पहुँच गई")).toEqual({
      kind: "sendMessage",
      contact: "Raghu",
      message: "मैं पहुँच गई",
    });
  });

  it("checks for scams when asked, instead of messaging Raghu", () => {
    expect(parseIntentByRules("Is this message a scam?").kind).toBe("scamCheck");
  });

  it("does not mistake ordinary words for scam keywords", () => {
    expect(parseIntentByRules("what a wonderful day").kind).toBe("unknown");
  });

  it("calls the doctor when the doctor is mentioned", () => {
    expect(parseIntentByRules("Call the doctor")).toEqual({ kind: "call", contact: "Dr. Sharma" });
    expect(parseIntentByRules("Call my son")).toEqual({ kind: "call", contact: "Raghu" });
  });

  it("recognises removing family access before anything else", () => {
    expect(parseIntentByRules("Remove Raghu's access").kind).toBe("removeAccess");
  });

  it("returns unknown for unrelated speech", () => {
    expect(parseIntentByRules("what a lovely day").kind).toBe("unknown");
  });
});

describe("FallbackIntentParser", () => {
  const failing: IntentParser = { parse: () => Promise.reject(new Error("offline")) };
  const unsure: IntentParser = { parse: () => Promise.resolve({ kind: "unknown" }) };

  it("falls back to rules when the primary parser fails", async () => {
    await expect(new FallbackIntentParser(failing).parse("Play Hanuman Chalisa")).resolves.toMatchObject({
      kind: "playMedia",
    });
  });

  it("falls back to rules when the primary parser is unsure", async () => {
    await expect(new FallbackIntentParser(unsure).parse("Book an auto to the temple")).resolves.toMatchObject(
      {
        kind: "bookRide",
        destination: "Temple",
      },
    );
  });
});
