import { describe, expect, it } from "vitest";
import { classifyReply } from "../src/domain/replyClassifier";
import { isLikelyScam } from "../src/domain/scamDetector";
import { matchPlace } from "../src/domain/places";
import { toTitle } from "../src/domain/text";

describe("classifyReply", () => {
  it.each([
    ["yes", "yes"],
    ["haan", "yes"],
    ["అవును", "yes"],
    ["no", "no"],
    ["వద్దు", "no"],
    ["नहीं", "no"],
    ["taken", "taken"],
    ["వేసుకున్నా", "taken"],
    ["what?", "other"],
  ] as const)("%s -> %s", (text, expected) => {
    expect(classifyReply(text)).toBe(expected);
  });

  it("lets no win when both appear, so nothing happens by accident", () => {
    expect(classifyReply("ok no, cancel")).toBe("no");
  });
});

describe("isLikelyScam", () => {
  it("flags OTP and KYC requests and suspicious links", () => {
    expect(isLikelyScam("Your KYC expired. Share the OTP now")).toBe(true);
    expect(isLikelyScam("You have won a prize! http://bit.ly/x")).toBe(true);
  });

  it("flags urgent payment demands with a web address", () => {
    expect(
      isLikelyScam("URGENT: pay your electricity bill at payfast.in or power will be disconnected"),
    ).toBe(true);
  });

  it("does not flag ordinary messages", () => {
    expect(isLikelyScam("Call me when you reach, Amma")).toBe(false);
  });
});

describe("matchPlace and toTitle", () => {
  it("matches places in three scripts", () => {
    expect(matchPlace("take me to the temple")).toBe("Temple");
    expect(matchPlace("గుడికి వెళ్ళాలి")).toBe("Temple");
    expect(matchPlace("अस्पताल")).toBe("Apollo Hospital");
    expect(matchPlace("the market")).toBeNull();
  });

  it("title-cases and trims punctuation", () => {
    expect(toTitle("hanuman chalisa?")).toBe("Hanuman Chalisa");
  });
});
