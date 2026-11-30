import { PROFILE, type Fares } from "../config/profile";
import type { Contact, PlaceName } from "../domain/types";
import type { Booking, PhoneAutomation, StatusReporter } from "../assistant/ports";
import * as messages from "./apps/messages";
import * as phoneCall from "./apps/phoneCall";
import * as rapido from "./apps/rapido";
import * as whatsapp from "./apps/whatsapp";
import * as youtube from "./apps/youtube";
import type { AutomationRunner } from "./runner";

/**
 * Web-prototype stand-in for the Android accessibility service: renders simulated app
 * screens and drives them step by step so viewers can watch Aasra do the task.
 */
export class SimulatedPhone implements PhoneAutomation {
  constructor(
    private readonly layer: HTMLElement,
    private readonly run: AutomationRunner,
    private readonly random: () => number = Math.random,
  ) {}

  goHome(): void {
    this.layer.classList.remove("open");
    setTimeout(() => {
      if (!this.layer.classList.contains("open")) this.layer.replaceChildren();
    }, 320);
  }

  async quoteRide(destination: PlaceName, signal: AbortSignal, status: StatusReporter): Promise<Fares> {
    const fares = PROFILE.places[destination];
    await rapido.quote(this.layer, this.run, destination, fares, signal, status);
    return fares;
  }

  async bookRide(
    destination: PlaceName,
    fare: number,
    signal: AbortSignal,
    status: StatusReporter,
  ): Promise<Booking> {
    const drivers = PROFILE.drivers;
    const driver = drivers[Math.floor(this.random() * drivers.length)] ?? drivers[0]!;
    const etaMinutes = 3 + Math.floor(this.random() * 4);
    await rapido.book(this.layer, this.run, destination, fare, driver, etaMinutes, signal, status);
    return { driver: driver.name, plate: driver.plate, etaMinutes };
  }

  playMedia(title: string, signal: AbortSignal, status: StatusReporter): Promise<void> {
    return youtube.play(this.layer, this.run, title, signal, status);
  }

  draftMessage(
    contact: Contact,
    message: string,
    signal: AbortSignal,
    status: StatusReporter,
  ): Promise<void> {
    return whatsapp.draft(this.layer, this.run, contact, message, signal, status);
  }

  sendMessage(message: string, signal: AbortSignal, status: StatusReporter): Promise<void> {
    return whatsapp.send(this.layer, this.run, message, signal, status);
  }

  async placeCall(contact: Contact, signal: AbortSignal, status: StatusReporter): Promise<void> {
    status("Opening Phone…");
    await phoneCall.call(this.layer, this.run, contact, signal);
  }

  async showIncomingSms(
    sender: string,
    body: string,
    signal: AbortSignal,
    status: StatusReporter,
  ): Promise<void> {
    status("New SMS. Checking it…");
    await messages.showSms(this.layer, this.run, sender, body, signal);
  }

  flagScam(): void {
    messages.flag(this.layer);
  }
}
