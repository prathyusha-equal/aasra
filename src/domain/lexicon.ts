/**
 * Multilingual keyword patterns (English, Hindi, Telugu, and common transliterations).
 * Kept in one place so that adding a language is a data change, not a logic change.
 */
export const LEXICON = {
  yes: /\b(yes|yeah|yep|ok|okay|haan|han|ha|haa|theek|sure|avunu|sare|sari)\b|हाँ|हां|ठीक|అవును|సరే/i,
  no: /\b(no|nope|nahi|nahin|cancel|stop|ruko|vaddu|venda)\b|नहीं|रुको|వద్దు|ఆపు/i,
  taken: /\b(taken|took|done|le li|liya|vesukunna|vesukunnanu)\b|ले ली|ली है|వేసుకున్నా/i,
  ride: /rapido|auto|cab|taxi|ride|ola|uber|ऑटो|कैब|రాపిడో|ఆటో|క్యాబ్|టాక్సీ|रैपिडो/i,
  media: /play|bhajan|song|music|youtube|chalisa|भजन|गाना|गीत|चालीसा|పాట|భజన|పెట్టు|చాలీసా/i,
  health: /tablet|tablets|medicine|dose|pill|गोली|दवा|మాత్ర|మందు/i,
  call: /\bcall\b|phone|कॉल|फ़ोन|फोन|కాల్|ఫోన్/i,
  message: /\btell\b|message|whatsapp|बता|मैसेज|చెప్పు|మెసేజ్|వాట్సాప్/i,
  removeAccess: /remove.*access|access.*(hata|remove|teese)|యాక్సెస్|एक्सेस/i,
  scam: /\botp\b|\bkyc\b|lottery|prize|\bwon\b|blocked|urgent|bit\.ly|https?:\/\/|\blink\b|ओटीपी|ఓటీపీ/i,
  /** Explicit "is this a scam?" questions, checked before messaging so they aren't sent to Raghu. */
  scamQuestion: /\b(scam|fraud|spam|fake)\b|धोखा|फ्रॉड|మోసం|ఫ్రాడ్/i,
  doctor: /doctor|sharma|డాక్టర్|डॉक्टर/i,
} as const;
