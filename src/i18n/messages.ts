import type { Lang } from "../domain/types";

/** Every phrase Aasra speaks, typed so that a missing translation is a compile error. */
export interface Messages {
  greet: string;
  whereTo: string;
  rideAsk(destination: string, fare: number): string;
  cabRequest(destination: string, fare: number): string;
  booked(driver: string, etaMinutes: number, plate: string): string;
  cancelled: string;
  playing(title: string): string;
  messageAsk(contact: string, message: string): string;
  messageSent(contact: string): string;
  callAsk(contact: string): string;
  calling(contact: string): string;
  health: string;
  scam: string;
  toldFamily: string;
  /** Never "this is safe": a keyword check can't promise that. */
  noScamSigns: string;
  error: string;
  reminder(medicine: string): string;
  takenAck: string;
  familyMessage(text: string): string;
  accessRemoved: string;
  unknown: string;
  yesOrNo: string;
}

const en: Messages = {
  greet: "Namaste Lakshmi garu. What would you like to do?",
  whereTo: "Where would you like to go?",
  rideAsk: (d, f) => `Auto from home to ${d}, ₹${f}. Shall I book?`,
  cabRequest: (d, f) => `Raghu asked me to book an auto to ${d} for ₹${f}. Is that okay?`,
  booked: (n, e, p) => `Booked. ${n} is coming in ${e} minutes, number ${p}.`,
  cancelled: "Okay, I won’t do it.",
  playing: (q) => `Playing ${q} on YouTube.`,
  messageAsk: (c, m) => `Send to ${c} on WhatsApp: “${m}”?`,
  messageSent: (c) => `Sent to ${c}.`,
  callAsk: (c) => `Call ${c}?`,
  calling: (c) => `Calling ${c}.`,
  health: "Don’t take two together. Let’s ask Dr. Sharma. Shall I call him?",
  scam: "Careful. This message looks like a scam. Banks never ask for your OTP or PIN. Don’t reply.",
  toldFamily: "I’ve told Raghu.",
  noScamSigns:
    "I don’t see the usual scam signs. Still, never share an OTP or PIN. If you’re unsure, ask Raghu.",
  error: "Sorry, something went wrong. Please try again.",
  reminder: (m) => `Time for your ${m}. Say “taken” when done.`,
  takenAck: "Great, I’ve let Raghu know.",
  familyMessage: (t) => `Message from Raghu: ${t}`,
  accessRemoved: "Done. Raghu can no longer see or act on your phone.",
  unknown: "Sorry, I didn’t get that. Please say it again.",
  yesOrNo: "Please say yes or no.",
};

const hi: Messages = {
  greet: "नमस्ते लक्ष्मी जी। क्या करना है?",
  whereTo: "कहाँ जाना है?",
  rideAsk: (d, f) => `घर से ${d} तक ऑटो, ₹${f}. बुक कर दूँ?`,
  cabRequest: (d, f) => `रघु ने ${d} के लिए ₹${f} का ऑटो बुक करने को कहा है। ठीक है?`,
  booked: (n, e, p) => `बुक हो गया। ${n} ${e} मिनट में आ रहे हैं, गाड़ी नंबर ${p}.`,
  cancelled: "ठीक है, नहीं करती।",
  playing: (q) => `YouTube पर ${q} चला रही हूँ।`,
  messageAsk: (c, m) => `${c} को WhatsApp पर भेजूँ: “${m}”?`,
  messageSent: (c) => `${c} को भेज दिया।`,
  callAsk: (c) => `${c} को कॉल करूँ?`,
  calling: (c) => `${c} को कॉल कर रही हूँ।`,
  health: "दो गोलियाँ साथ में मत लीजिए। डॉ. शर्मा से पूछ लेते हैं। उन्हें कॉल करूँ?",
  scam: "सावधान। यह संदेश धोखा लगता है। बैंक कभी OTP या PIN नहीं माँगते। जवाब मत दीजिए।",
  toldFamily: "मैंने रघु को बता दिया है।",
  noScamSigns: "इसमें धोखे के आम निशान नहीं दिखे। फिर भी OTP या PIN कभी मत बताइए। शक हो तो रघु से पूछ लीजिए।",
  error: "माफ़ कीजिए, कुछ गड़बड़ हो गई। फिर से कोशिश कीजिए।",
  reminder: (m) => `आपकी ${m} का समय हो गया। लेने के बाद “ले ली” बोलिए।`,
  takenAck: "बढ़िया, मैंने रघु को बता दिया।",
  familyMessage: (t) => `रघु का संदेश: ${t}`,
  accessRemoved: "हो गया। अब रघु आपके फ़ोन पर कुछ नहीं देख या कर सकते।",
  unknown: "माफ़ कीजिए, समझ नहीं आया। फिर से बोलिए।",
  yesOrNo: "हाँ या ना बोलिए।",
};

const te: Messages = {
  greet: "నమస్తే లక్ష్మి గారు. ఏం చేయాలి?",
  whereTo: "ఎక్కడికి వెళ్ళాలి?",
  rideAsk: (d, f) => `ఇంటి నుండి ${d} కి ఆటో, ₹${f}. బుక్ చేయమంటారా?`,
  cabRequest: (d, f) => `రఘు ${d} కి ₹${f} ఆటో బుక్ చేయమన్నారు. సరేనా?`,
  booked: (n, e, p) => `బుక్ అయింది. ${n} ${e} నిమిషాల్లో వస్తున్నారు, నంబర్ ${p}.`,
  cancelled: "సరే, చేయను.",
  playing: (q) => `YouTube లో ${q} ప్లే చేస్తున్నాను.`,
  messageAsk: (c, m) => `${c} కి WhatsApp లో పంపమంటారా: “${m}”?`,
  messageSent: (c) => `${c}కి పంపాను.`,
  callAsk: (c) => `${c} కి కాల్ చేయమంటారా?`,
  calling: (c) => `${c} కి కాల్ చేస్తున్నాను.`,
  health: "రెండు మాత్రలు కలిపి వేసుకోకండి. డాక్టర్ శర్మ గారిని అడుగుదాం. వారికి కాల్ చేయమంటారా?",
  scam: "జాగ్రత్త. ఈ మెసేజ్ మోసంలా ఉంది. బ్యాంకులు OTP లేదా PIN ఎప్పుడూ అడగవు. రిప్లై ఇవ్వకండి.",
  toldFamily: "రఘుకి చెప్పాను.",
  noScamSigns: "ఇందులో మోసం సంకేతాలు కనిపించలేదు. అయినా OTP లేదా PIN ఎవరికీ చెప్పకండి. అనుమానం ఉంటే రఘుని అడగండి.",
  error: "క్షమించండి, ఏదో తప్పు జరిగింది. మళ్ళీ ప్రయత్నించండి.",
  reminder: (m) => `మీ ${m} వేసుకునే సమయం అయింది. వేసుకున్నాక “వేసుకున్నా” అని చెప్పండి.`,
  takenAck: "బాగుంది, రఘుకి తెలియజేశాను.",
  familyMessage: (t) => `రఘు నుండి మెసేజ్: ${t}`,
  accessRemoved: "అయింది. ఇక రఘు మీ ఫోన్‌లో ఏమీ చూడలేరు, చేయలేరు.",
  unknown: "క్షమించండి, అర్థం కాలేదు. మళ్ళీ చెప్పండి.",
  yesOrNo: "అవును లేదా వద్దు అని చెప్పండి.",
};

export const MESSAGES: Record<Lang, Messages> = { en, hi, te };
