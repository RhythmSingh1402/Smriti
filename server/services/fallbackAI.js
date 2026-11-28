/**
 * Fallback rule-based AI engine
 * Works without any external API keys
 * Supports Hindi, English, and Hinglish intent classification
 */

const INTENT_PATTERNS = {
  STORE_MEMORY: {
    patterns: [
      /(?:maine|mene|i)\s+(?:.*?)(?:rakha|rakh\s*diya|rakh\s*di|put|placed|kept)/i,
      /(?:maine|mene|i)\s+(?:.*?)(?:mein|me|mai|par|pe|on|in)\s+(?:rakha|rakh)/i,
      /(?:yaad\s*rakh|remember\s*that|note\s*down|save\s*this)/i,
      /(?:maine|i)\s+(?:.*?)(?:hai|hain|is|are)\s*$/i,
    ],
    excludePatterns: [/kahan|where|kidhar|kab|when/i]
  },
  RETRIEVE_MEMORY: {
    patterns: [
      /(?:mera|meri|mere|my)\s+(?:.*?)(?:kahan|kaha|kidhar|where)/i,
      /(?:kahan|where|kidhar)\s+(?:hai|hain|is|are|rakha|rakhi)/i,
      /(?:kya\s+aap|do\s+you)\s+(?:.*?)(?:yaad|remember)/i,
      /(?:bata(?:o|iye|ye)?|tell\s*me)\s+(?:.*?)(?:kahan|where)/i,
    ]
  },
  UPDATE_MEMORY: {
    patterns: [
      /(?:actually|darasal|asal\s*mein|correction)/i,
      /(?:nahi|no|not)\s*,?\s*(?:.*?)(?:mein|in|on|par|pe)/i,
      /(?:change|badal|update)\s+(?:.*?)(?:to|ko|se)/i,
    ]
  },
  DELETE_MEMORY: {
    patterns: [
      /(?:delete|hata|mita|remove|bhool\s*ja|forget)\s+(?:.*?)(?:yaad|memory|record)/i,
      /(?:woh|that|ye|this)\s+(?:.*?)(?:delete|hata|remove|mita)/i,
    ]
  },
  CREATE_EVENT: {
    patterns: [
      /(?:kal|aaj|parso|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next\s*week|somvar|mangalvar|budhvar|guruvar|shukravar|shanivar|ravivar)\s+(?:.*?)(?:jaana|jana|hai|appointment|meeting|doctor|dentist)/i,
      /(?:appointment|meeting|doctor|dentist)\s+(?:.*?)(?:kal|aaj|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
      /(?:schedule|set|create|bana|book)\s+(?:.*?)(?:appointment|meeting|event)/i,
      /(?:\d{1,2}\s*baje|\d{1,2}\s*:\s*\d{2}|\d{1,2}\s*(?:am|pm))\s+(?:.*?)(?:jaana|jana|hai|appointment|meeting)/i,
    ]
  },
  UPDATE_EVENT: {
    patterns: [
      /(?:appointment|meeting|event)\s+(?:.*?)(?:ko\s+kar\s*do|badal|change|shift|move|postpone|reschedule)/i,
      /(?:badal|change|shift|move|postpone|reschedule)\s+(?:.*?)(?:appointment|meeting|event)/i,
      /(?:usko|usse|that|wo|woh)\s+(?:.*?)(?:kar\s*do|change|badal|shift)/i,
    ]
  },
  CANCEL_EVENT: {
    patterns: [
      /(?:cancel|radd|band|delete)\s+(?:.*?)(?:appointment|meeting|event)/i,
      /(?:appointment|meeting|event)\s+(?:.*?)(?:cancel|radd|band)/i,
      /(?:woh|wo|that|usko)\s+(?:.*?)(?:cancel|radd|band|hata)/i,
    ]
  },
  GET_DAILY_SCHEDULE: {
    patterns: [
      /(?:aaj|today|kal|tomorrow)\s+(?:.*?)(?:kya|what|schedule|plan|karna)/i,
      /(?:kya|what)\s+(?:.*?)(?:karna\s*hai|schedule|plan)/i,
      /(?:mera|my|aaj\s*ka|today'?s?)\s+(?:schedule|plan|agenda|din|day)/i,
      /(?:aaj|today)\s+(?:mujhe|i)\s+(?:.*?)(?:karna|do)/i,
      /(?:agli|next|upcoming)\s+(?:appointment|meeting)/i,
    ]
  },
  CREATE_REMINDER: {
    patterns: [
      /(?:yaad\s*dila|remind|reminder)/i,
      /(?:\d+)\s+(?:minute|mint|min|ghante|hour)\s+(?:baad|after|mein|bad)/i,
      /(?:baad\s*mein|later)\s+(?:yaad|remind)/i,
    ]
  },
  SNOOZE_REMINDER: {
    patterns: [
      /(?:snooze|baad\s*mein|later|thodi\s*der)/i,
      /(?:abhi\s*nahi|not\s*now)/i,
    ]
  },
  COMPLETE_TASK: {
    patterns: [
      /(?:ho\s*gaya|done|complete|khatam|finish|kar\s*liya|kar\s*diya)/i,
    ]
  },
  LOG_MEDICATION: {
    patterns: [
      /(?:dawai|dawa|medicine|tablet|goli|pill|bp\s*ki|sugar\s*ki).*?(?:le\s*li|kha\s*li|li\s*hai|le\s*liya|taken|took)/i,
      /(?:maine|mene|i)\s+.*?(?:dawai|dawa|medicine|tablet|goli).*?(?:le\s*li|kha\s*li|li|taken|took)/i,
      /(?:subah|morning|shaam|evening|dopahar|afternoon|raat|night)\s+(?:ki|ka)?\s*(?:dawai|medicine|tablet|goli)/i,
    ]
  },
  LOG_EXPENSE: {
    patterns: [
      /(?:\d+)\s*(?:rupaye|rupee|rs|₹|rupaiye)/i,
      /(?:maine|i)\s+(?:.*?)(?:diye|diya|paid|pay|given|bhara|bhar\s*diya)/i,
      /(?:bill|bijli|electricity|doodh|milk|sabzi|grocery|kirana|rent|kiraya)\s+(?:.*?)(?:diye|diya|paid|pay|bhara)/i,
      /(?:kharcha|expense|spent|kharch)/i,
    ]
  },
  QUERY_RECORD: {
    patterns: [
      /(?:kya\s+maine|have\s+i|did\s+i)\s+(?:.*?)(?:li|liya|kiya|taken|done|paid)/i,
      /(?:kab|when)\s+(?:.*?)(?:kiya|liya|taken|done|paid|bhara)/i,
      /(?:kitna|how\s*much|kitne)\s+(?:.*?)(?:diya|paid|spent|kharch)/i,
    ]
  },
  CHANGE_VOICE_SETTINGS: {
    patterns: [
      /(?:dheere|slowly|slow|fast|tez|aahista)\s+(?:bolo|bol|speak|batao)/i,
      /(?:volume|awaaz|aawaz)\s+(?:.*?)(?:badha|kam|increase|decrease|up|down)/i,
      /(?:zyada|louder|softer|quiet)/i,
    ]
  },
  REPEAT_RESPONSE: {
    patterns: [
      /(?:dobara|phir\s*se|repeat|again|fir\s*se)\s+(?:batao|bolo|bol|tell|say|bata)/i,
      /(?:kya\s+bola|what\s+did\s+you\s+say|samjha\s*nahi|didn'?t\s+understand)/i,
    ]
  }
};

/**
 * Extract entities from text using regex patterns
 */
function extractEntities(text, intent) {
  const entities = {};

  // Extract time (X baje, X:XX, X am/pm) - but not standalone numbers like amounts
  const timeMatch = text.match(/(\d{1,2})\s*(?::(\d{2}))?\s*(baje|am|pm)/i)
    || text.match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1]);
    const minutes = timeMatch[2] ? parseInt(timeMatch[2]) : 0;
    const period = timeMatch[3]?.toLowerCase();

    if (period === 'pm' && hours < 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;

    // Handle "shaam" context for baje
    if (period === 'baje') {
      const hasEvening = /shaam|evening|dopahar|afternoon/i.test(text);
      if (hasEvening && hours < 12) hours += 12;
      // If hours <= 6 and no morning context, assume PM for typical appointments
      if (hours <= 6 && hours > 0 && !(/subah|morning|savere/i.test(text))) {
        hours += 12;
      }
    }

    entities.time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  // Extract date references
  const today = new Date();
  const indianToday = new Date(today.toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }));

  if (/\baaj\b|today/i.test(text)) {
    entities.date = formatDate(indianToday);
  } else if (/\bkal\b|tomorrow/i.test(text)) {
    const tomorrow = new Date(indianToday);
    tomorrow.setDate(tomorrow.getDate() + 1);
    entities.date = formatDate(tomorrow);
  } else if (/\bparso\b|day\s*after\s*tomorrow/i.test(text)) {
    const dayAfter = new Date(indianToday);
    dayAfter.setDate(dayAfter.getDate() + 2);
    entities.date = formatDate(dayAfter);
  }

  // Day of week
  const dayMap = {
    'monday': 1, 'somvar': 1, 'monday': 1,
    'tuesday': 2, 'mangalvar': 2,
    'wednesday': 3, 'budhvar': 3,
    'thursday': 4, 'guruvar': 4,
    'friday': 5, 'shukravar': 5,
    'saturday': 6, 'shanivar': 6,
    'sunday': 0, 'ravivar': 0, 'itwaar': 0
  };

  for (const [dayName, dayNum] of Object.entries(dayMap)) {
    if (new RegExp(`\\b${dayName}\\b`, 'i').test(text)) {
      const target = new Date(indianToday);
      const currentDay = target.getDay();
      let daysToAdd = dayNum - currentDay;
      if (daysToAdd <= 0) daysToAdd += 7;
      target.setDate(target.getDate() + daysToAdd);
      entities.date = formatDate(target);
      break;
    }
  }

  // Next week
  if (/next\s*week|agle\s*hafte/i.test(text)) {
    const nextWeek = new Date(indianToday);
    nextWeek.setDate(nextWeek.getDate() + 7);
    entities.date = formatDate(nextWeek);
  }

  // Extract amount
  const amountMatch = text.match(/(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:rupaye|rupee|rs\.?|₹|rupaiye)/i);
  if (amountMatch) {
    entities.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  }

  // Extract item and location for memory
  if (intent === 'STORE_MEMORY' || intent === 'RETRIEVE_MEMORY') {
    // "mera X kahan hai" pattern
    const itemMatch = text.match(/(?:mera|meri|mere|my)\s+(\S+(?:\s+\S+)?)\s+(?:kahan|where|kidhar)/i);
    if (itemMatch) entities.item = itemMatch[1];

    // "apna X ... Y mein rakha" pattern
    const storeMatch = text.match(/(?:maine|mene|i)\s+(?:apna|apni|apne|my)\s+(\S+)\s+(?:.*?)\s*(?:mein|me|mai|par|pe|on|in)\s+(?:rakha|rakh|put|kept)/i);
    if (storeMatch) {
      entities.item = storeMatch[1];
      entities.category = 'item_location';
      const afterItem = text.slice(text.toLowerCase().indexOf(storeMatch[1].toLowerCase()) + storeMatch[1].length);
      const locAfter = afterItem.match(/^\s*(.+?)\s+(?:mein|me|mai|par|pe|on|in)\s+(?:rakha|rakh|hai|hain|is)/i);
      if (locAfter) entities.location = locAfter[1].trim();
    }

    // Fallback location extraction if not matched above
    if (!entities.location) {
      const locationMatch = text.match(/(\S+(?:\s+\S+){0,2})\s+(?:mein|me|mai|par|pe|on|in)\s+(?:rakha|rakh|hai|hain|is)/i);
      if (locationMatch) entities.location = locationMatch[1];
    }
  }

  // Extract snooze duration
  const snoozeMatch = text.match(/(\d+)\s*(?:minute|mint|min)/i);
  if (snoozeMatch) {
    entities.snooze_minutes = parseInt(snoozeMatch[1]);
  }
  const hourMatch = text.match(/(\d+)\s*(?:ghante|hour)/i);
  if (hourMatch) {
    entities.snooze_minutes = parseInt(hourMatch[1]) * 60;
  }

  // Extract person/doctor/etc.
  if (/\b(?:doctor|dentist|dr\.?)\b/i.test(text)) {
    entities.person = 'doctor';
    entities.category = 'appointment';
  }

  // Extract medication info
  if (/dawai|medicine|tablet|goli|pill/i.test(text)) {
    entities.category = 'medication';
    const medMatch = text.match(/(?:bp|sugar|thyroid|heart|dil)\s*(?:ki|ka|ke)?\s*(?:dawai|medicine|tablet|goli)/i);
    if (medMatch) entities.medication_type = medMatch[0];

    if (/subah|morning|savere/i.test(text)) entities.time_of_day = 'morning';
    else if (/dopahar|afternoon/i.test(text)) entities.time_of_day = 'afternoon';
    else if (/shaam|evening/i.test(text)) entities.time_of_day = 'evening';
    else if (/raat|night/i.test(text)) entities.time_of_day = 'night';
  }

  // Extract expense category
  if (intent === 'LOG_EXPENSE') {
    if (/doodh|milk/i.test(text)) entities.expense_category = 'milk';
    else if (/bijli|electricity/i.test(text)) entities.expense_category = 'electricity';
    else if (/sabzi|vegetable|grocery|kirana/i.test(text)) entities.expense_category = 'grocery';
    else if (/rent|kiraya/i.test(text)) entities.expense_category = 'rent';
    else if (/bill/i.test(text)) entities.expense_category = 'bill';
    else if (/gas/i.test(text)) entities.expense_category = 'gas';
  }

  return entities;
}

/**
 * Classify intent from text
 */
function classifyIntent(text) {
  if (!text || text.trim().length === 0) {
    return { intent: 'GENERAL_CONVERSATION', confidence: 0.0, entities: {} };
  }

  const normalised = text.trim().toLowerCase();

  // Check specific intents before general ones
  // Priority order: specific actions first, then general STORE/RETRIEVE
  const priorityOrder = [
    'RETRIEVE_MEMORY', 'QUERY_RECORD',
    'LOG_MEDICATION', 'LOG_EXPENSE',
    'CREATE_REMINDER', 'SNOOZE_REMINDER', 'COMPLETE_TASK',
    'GET_DAILY_SCHEDULE',
    'UPDATE_EVENT', 'CANCEL_EVENT', 'CREATE_EVENT',
    'CHANGE_VOICE_SETTINGS', 'REPEAT_RESPONSE',
    'DELETE_MEMORY', 'UPDATE_MEMORY',
    'STORE_MEMORY'
  ];

  for (const intent of priorityOrder) {
    const config = INTENT_PATTERNS[intent];
    if (!config) continue;

    // Check exclude patterns first
    if (config.excludePatterns) {
      const excluded = config.excludePatterns.some(p => p.test(normalised));
      if (excluded) continue;
    }

    for (const pattern of config.patterns) {
      if (pattern.test(normalised)) {
        const entities = extractEntities(text, intent);
        return {
          intent,
          confidence: 0.7,
          entities,
          requires_clarification: false,
          response_language: detectLanguage(text)
        };
      }
    }
  }

  return {
    intent: 'GENERAL_CONVERSATION',
    confidence: 0.3,
    entities: {},
    response_language: detectLanguage(text)
  };
}

/**
 * Detect language of text
 */
function detectLanguage(text) {
  const hindiChars = (text.match(/[\u0900-\u097F]/g) || []).length;
  const englishWords = (text.match(/\b[a-zA-Z]+\b/g) || []).length;
  const hindiWords = (text.match(/\b(?:maine|mera|meri|kahan|hai|hain|aaj|kal|baje|kya|mujhe|nahi|aur|ko|ka|ki|ke|se|mein|par|pe|aap|woh|yeh|karna|banana|dena|lena|jaana|aana)\b/gi) || []).length;

  if (hindiChars > 0) return 'hi';
  if (hindiWords > englishWords * 0.3) return 'hi';
  if (hindiWords > 0 && englishWords > 0) return 'hi'; // Hinglish → respond in Hindi
  return 'en';
}

/**
 * Generate a response based on intent and result
 */
function generateResponse(intent, entities, result, language = 'hi') {
  const isHindi = language === 'hi';

  switch (intent) {
    case 'STORE_MEMORY':
      if (entities.item && entities.location) {
        return isHindi
          ? `Theek hai, maine yaad rakh liya hai ki aapka ${entities.item} ${entities.location} mein hai.`
          : `Got it, I've remembered that your ${entities.item} is in ${entities.location}.`;
      }
      return isHindi
        ? 'Theek hai, maine yeh yaad rakh liya hai.'
        : 'Got it, I\'ve saved this information.';

    case 'RETRIEVE_MEMORY':
      if (result && result.length > 0) {
        const memory = result[0];
        if (memory.item_name && memory.location) {
          return isHindi
            ? `Aapne aakhri baar apna ${memory.item_name} ${memory.location} mein rakha tha.`
            : `You last placed your ${memory.item_name} in ${memory.location}.`;
        }
        return isHindi
          ? `Mujhe yeh mila: ${memory.content}`
          : `I found this: ${memory.content}`;
      }
      return isHindi
        ? 'Maaf kijiye, mujhe iske baare mein koi yaad nahi mili.'
        : 'Sorry, I don\'t have any record of that.';

    case 'UPDATE_MEMORY':
      return isHindi
        ? 'Theek hai, maine yeh jaankari update kar di hai.'
        : 'Got it, I\'ve updated this information.';

    case 'DELETE_MEMORY':
      return isHindi
        ? 'Kya aap sure hain ki aap yeh yaad delete karna chahte hain?'
        : 'Are you sure you want to delete this memory?';

    case 'CREATE_EVENT':
      if (entities.date && entities.time) {
        return isHindi
          ? `Theek hai, maine ${entities.date} ko ${entities.time} baje ka event save kar diya hai. Kya main aapko pehle yaad dila doon?`
          : `Done, I've saved the event for ${entities.date} at ${entities.time}. Should I remind you beforehand?`;
      }
      return isHindi
        ? 'Event save kar diya hai.'
        : 'Event has been saved.';

    case 'GET_DAILY_SCHEDULE':
      if (result && result.events && result.events.length > 0) {
        const eventList = result.events.map(e =>
          `${e.event_time || 'Samay nirdharit nahi'} - ${e.title}`
        ).join('. ');
        return isHindi
          ? `Aaj aapke ${result.events.length} kaam hain: ${eventList}`
          : `You have ${result.events.length} events today: ${eventList}`;
      }
      return isHindi
        ? 'Aaj aapka koi event nahi hai.'
        : 'You have no events scheduled for today.';

    case 'CREATE_REMINDER':
      return isHindi
        ? 'Theek hai, main aapko yaad dila doongi.'
        : 'Sure, I\'ll remind you.';

    case 'SNOOZE_REMINDER':
      const mins = entities.snooze_minutes || 15;
      return isHindi
        ? `Theek hai, main ${mins} minute baad dobara yaad dilaungi.`
        : `Okay, I'll remind you again in ${mins} minutes.`;

    case 'COMPLETE_TASK':
      return isHindi
        ? 'Bahut accha! Maine ise complete mark kar diya hai.'
        : 'Great! I\'ve marked this as complete.';

    case 'LOG_MEDICATION':
      return isHindi
        ? 'Theek hai, maine aapki dawai ka record rakh liya hai.'
        : 'Got it, I\'ve recorded your medication intake.';

    case 'LOG_EXPENSE':
      if (entities.amount) {
        return isHindi
          ? `Theek hai, maine ₹${entities.amount} ka kharcha record kar liya hai.`
          : `Got it, I've recorded the expense of ₹${entities.amount}.`;
      }
      return isHindi
        ? 'Theek hai, maine kharcha record kar liya hai.'
        : 'Got it, I\'ve recorded the expense.';

    case 'QUERY_RECORD':
      if (result && result.length > 0) {
        return isHindi
          ? `Haan, aapke record ke mutabiq: ${result[0].content}`
          : `Yes, according to your records: ${result[0].content}`;
      }
      return isHindi
        ? 'Mujhe iska koi record nahi mila hai. Iska matlab yeh nahi ki aapne nahi kiya, sirf yeh ki record nahi hai.'
        : 'I don\'t have a record of this. This doesn\'t mean you didn\'t do it, just that it wasn\'t recorded.';

    case 'CHANGE_VOICE_SETTINGS':
      return isHindi
        ? 'Theek hai, maine settings badal di hain.'
        : 'Done, I\'ve updated the settings.';

    case 'REPEAT_RESPONSE':
      return result || (isHindi
        ? 'Maaf kijiye, mujhe pichli baat yaad nahi aa rahi.'
        : 'Sorry, I don\'t recall what I said last.');

    default:
      return isHindi
        ? 'Main aapki madad ke liye yahan hoon. Aap mujhe kuch yaad rakhne ko bol sakte hain, apna schedule pooch sakte hain, ya reminder set kar sakte hain.'
        : 'I\'m here to help. You can ask me to remember things, check your schedule, or set reminders.';
  }
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

module.exports = { classifyIntent, extractEntities, generateResponse, detectLanguage };
