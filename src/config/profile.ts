import type { Lang, MedicineId, PlaceName } from "../domain/types";

export interface Fares {
  auto: number;
  bike: number;
}

export interface Driver {
  name: string;
  plate: string;
}

const places: Record<PlaceName, Fares> = {
  "Apollo Hospital": { auto: 112, bike: 68 },
  Temple: { auto: 90, bike: 55 },
  Home: { auto: 80, bike: 50 },
};

const medicines: Record<MedicineId, Record<Lang, string>> = {
  bp: { en: "BP tablet", hi: "BP की गोली", te: "BP మాత్ర" },
  sugar: { en: "sugar tablet", hi: "शुगर की गोली", te: "షుగర్ మాత్ర" },
};

const drivers: readonly Driver[] = [
  { name: "Suresh", plate: "TS 09 EA 4321" },
  { name: "Ramesh", plate: "TS 07 UB 1188" },
  { name: "Venkat", plate: "TS 10 FK 5530" },
];

/** Demo user profile. In production this comes from onboarding and is stored on the device. */
export const PROFILE = {
  name: "Lakshmi",
  son: "Raghu",
  doctor: "Dr. Sharma",
  places,
  medicines,
  drivers,
} as const;
