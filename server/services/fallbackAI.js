/**
 * Fallback rule-based AI engine
 * Works without any external API keys
 * Supports Hindi (Devanagari & Romanized), English, and Hinglish
 */

const DEVANAGARI_WORDS = {
  'मैंने': 'maine', 'मेरा': 'mera', 'मेरी': 'meri', 'मेरे': 'mere',
  'अपना': 'apna', 'अपनी': 'apni', 'अपने': 'apne', 'मुझे': 'mujhe',
  'मुझको': 'mujhe', 'मैं': 'main', 'आप': 'aap', 'हम': 'hum',
  'कहाँ': 'kahan', 'कहां': 'kahan', 'किधर': 'kidhar', 'कब': 'kab',
  'क्या': 'kya', 'कितने': 'kitne', 'कितना': 'kitna', 'कौन': 'kaun',
  'रखा': 'rakha', 'रखी': 'rakhi', 'रख': 'rakh', 'दिया': 'diya',
  'दिए': 'diye', 'लिया': 'liya', 'ली': 'li', 'किया': 'kiya',
  'है': 'hai', 'हैं': 'hain', 'था': 'tha', 'थी': 'thi', 'थे': 'the',
  'में': 'mein', 'पर': 'par', 'पे': 'pe', 'को': 'ko', 'का': 'ka',
  'की': 'ki', 'के': 'ke', 'से': 'se', 'और': 'aur', 'या': 'ya',
  'नहीं': 'nahi', 'हाँ': 'haan', 'हां': 'haan', 'जी': 'ji',
  'आज': 'aaj', 'कल': 'kal', 'परसों': 'parso', 'सुबह': 'subah',
  'शाम': 'shaam', 'दोपहर': 'dopahar', 'रात': 'raat', 'बजे': 'baje',
  'घंटे': 'ghante', 'मिनट': 'minute', 'बाद': 'baad', 'पहले': 'pehle',
  'याद': 'yaad', 'दिलाना': 'dilana', 'दिला': 'dila', 'भूल': 'bhool',
  'जाना': 'jaana', 'करना': 'karna', 'कर': 'kar', 'दो': 'do',
  'बताओ': 'batao', 'बताइए': 'bataiye', 'बोलो': 'bolo', 'धीरे': 'dheere',
  'तेज': 'tez', 'दोबारा': 'dobara', 'फिर': 'phir', 'हटाओ': 'hatao',
  'चश्मा': 'chashma', 'चाबी': 'chabi', 'दवाई': 'dawai', 'दवा': 'dawa',
  'गोली': 'goli', 'डॉक्टर': 'doctor', 'बिल': 'bill', 'बिजली': 'bijli',
  'दूध': 'doodh', 'रुपये': 'rupaye', 'रुपए': 'rupaye', 'पैसे': 'paise',
  'सोमवार': 'somvar', 'मंगलवार': 'mangalvar', 'बुधवार': 'budhvar',
  'गुरुवार': 'guruvar', 'शुक्रवार': 'shukravar', 'शनिवार': 'shanivar',
  'रविवार': 'ravivar', 'अपॉइंटमेंट': 'appointment', 'मीटिंग': 'meeting',
  'कैंसिल': 'cancel', 'डिलीट': 'delete', 'शेड्यूल': 'schedule',
  'अगली': 'agli', 'खर्चा': 'kharcha', 'बेडरूम': 'bedroom', 'किचन': 'kitchen',
  'अलमारी': 'almari', 'टेबल': 'table', 'दवाइयां': 'dawai'
};

const STOP_WORDS = new Set([
  'maine', 'mene', 'mera', 'meri', 'mere', 'apna', 'apni', 'apne', 'mujhe',
  'main', 'aap', 'kya', 'kahan', 'kaha', 'kidhar', 'kab', 'kitna', 'kitne',
  'hai', 'hain', 'tha', 'thi', 'the', 'mein', 'me', 'mai', 'par', 'pe',
  'ko', 'ka', 'ki', 'ke', 'se', 'aur', 'nahi', 'haan', 'rakha', 'rakhi',
  'rakh', 'diya', 'diye', 'liya', 'li', 'kiya', 'karna', 'batao', 'bataiye',
  'i', 'my', 'me', 'where', 'is', 'are', 'was', 'were', 'did', 'do', 'does',
  'have', 'has', 'had', 'when', 'what', 'how', 'much', 'the', 'a', 'an',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'put', 'kept', 'placed',
  'taken', 'took', 'paid', 'pay', 'yaad', 'remember', 'tell', 'find', 'check',
  'aaj', 'kal', 'today', 'tomorrow', 'please', 'last', 'time'
]);

function normalizeText(text) {
  if (!text) return '';
  if (!/[\u0900-\u097F]/.test(text)) return text;
  return text
    .split(/(\s+|[?,।.!]+)/)
    .map((token) => DEVANAGARI_WORDS[token] || token)
    .join('');
}

function extractSearchKeywords(text) {
  const norm = normalizeText(text).toLowerCase().replace(/[?,।.!]/g, ' ');
  return norm
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}

const INTENT_PATTERNS = {
  RETRIEVE_MEMORY: {
    patterns: [
      /(?:mera|meri|mere|my)\s+.*?(?:kahan|kaha|kidhar|where)/i,
      /(?:kahan|kaha|where|kidhar)\s+(?:hai|hain|is|are|was|were|rakha|rakhi|did)/i,
      /(?:where|kahan|kidhar)\s+(?:did\s+i|is|are|was)\s+.*?(?:put|keep|kept|place|my)/i,
      /(?:find|locate|search|batao|bataiye|tell\s*me)\s+(?:where|my|about|mera|meri)/i,
      /(?:kya\s+aap|do\s+you)\s+.*?(?:yaad|remember|know)/i,
    ]
  },
  QUERY_RECORD: {
    patterns: [
      /(?:kya\s+maine|have\s+i|did\s+i|kya\s+aaj)\s+.*?(?:li|liya|kiya|taken|done|paid|bhara|diya|diye)/i,
      /(?:kab|when)\s+.*?(?:kiya|liya|taken|done|paid|bhara|diya|pay)/i,
      /(?:kitna|kitne|how\s*much)\s+.*?(?:diya|diye|paid|spent|kharch)/i,
    ]
  },
  LOG_MEDICATION: {
    patterns: [
      /(?:dawai|dawa|medicine|tablet|goli|pill).*?(?:le\s*li|kha\s*li|li\s*hai|le\s*liya|taken|took|had)/i,
      /(?:maine|mene|i)\s+.*?(?:dawai|dawa|medicine|tablet|goli|pill)/i,
      /(?:subah|morning|shaam|evening|dopahar|afternoon|raat|night)\s+(?:ki|ka)?\s*(?:dawai|medicine|tablet|goli)/i,
    ],
    excludePatterns: [/\b(?:kya\s+maine|have\s+i|did\s+i|kab|when)\b/i]
  },
  LOG_EXPENSE: {
    patterns: [
      /(?:\d+)\s*(?:rupaye|rupee|rs\.?|₹|rupaiye)/i,
      /(?:maine|mene|i)\s+.*?(?:diye|diya|paid|given|bhara|bhar\s*diya|spent)/i,
      /(?:bill|bijli|electricity|doodh|milk|sabzi|grocery|kirana|rent|kiraya)\s+.*?(?:diye|diya|paid|bhara)/i,
      /(?:kharcha|expense|spent)/i,
    ],
    excludePatterns: [/\b(?:kab|when|kitna|kitne|how\s*much|have\s+i|did\s+i)\b|rakh\s*diya|rakh\s*di|rakha/i]
  },
  CREATE_REMINDER: {
    patterns: [
      /(?:yaad\s*dila|remind\s*me|set\s*(?:a\s*)?reminder)/i,
      /(?:\d+)\s+(?:minute|mint|min|ghante|hour)\s+(?:baad|after|mein|bad)/i,
    ]
  },
  SNOOZE_REMINDER: {
    patterns: [
      /(?:snooze|thodi\s*der\s*baad|baad\s*mein\s*yaad)/i,
      /(?:abhi\s*nahi|not\s*now)/i,
    ]
  },
  COMPLETE_TASK: {
    patterns: [
      /^(?:ho\s*gaya|done|complete|completed|khatam|finish|kar\s*liya|kar\s*diya)$/i,
    ]
  },
  GET_DAILY_SCHEDULE: {
    patterns: [
      /(?:aaj|today|kal|tomorrow)\s+.*?(?:kya|what|schedule|plan|karna|events?)/i,
      /(?:kya|what)\s+.*?(?:karna\s*hai|schedule|plan|to\s*do)/i,
      /(?:mera|my|aaj\s*ka|today'?s?|kal\s*ka|tomorrow'?s?)\s+(?:schedule|plan|agenda|briefing)/i,
      /(?:agli|next|upcoming)\s+(?:appointment|meeting|event)/i,
    ]
  },
  UPDATE_EVENT: {
    patterns: [
      /(?:appointment|meeting|event)\s+.*?(?:ko\s+kar\s*do|badal|change|shift|move|postpone|reschedule)/i,
      /(?:badal|change|shift|move|postpone|reschedule)\s+.*?(?:appointment|meeting|event)/i,
      /(?:usko|usse|that|wo|woh)\s+.*?(?:kar\s*do|change|badal|shift)/i,
    ]
  },
  CANCEL_EVENT: {
    patterns: [
      /(?:cancel|radd|band|delete)\s+.*?(?:appointment|meeting|event)/i,
      /(?:appointment|meeting|event)\s+.*?(?:cancel|radd|band)/i,
      /(?:woh|wo|that|usko)\s+.*?(?:cancel|radd)/i,
    ]
  },
  CREATE_EVENT: {
    patterns: [
      /(?:kal|aaj|parso|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday|next\s*week|somvar|mangalvar|budhvar|guruvar|shukravar|shanivar|ravivar)\s+.*?(?:jaana|jana|hai|appointment|meeting|doctor|dentist)/i,
      /(?:appointment|meeting|doctor|dentist)\s+.*?(?:kal|aaj|tomorrow|today|monday|tuesday|wednesday|thursday|friday|saturday|sunday)/i,
      /(?:schedule|set|create|book)\s+.*?(?:appointment|meeting|event)/i,
      /(?:\d{1,2}\s*baje|\d{1,2}\s*:\s*\d{2}|\d{1,2}\s*(?:am|pm))\s+.*?(?:jaana|jana|hai|appointment|meeting)/i,
    ]
  },
  CHANGE_VOICE_SETTINGS: {
    patterns: [
      /(?:dheere|slowly|slow|fast|tez|aahista)\s+(?:bolo|bol|speak|batao)/i,
      /(?:volume|awaaz|aawaz)\s+.*?(?:badha|kam|increase|decrease|up|down)/i,
    ]
  },
  REPEAT_RESPONSE: {
    patterns: [
      /(?:dobara|phir\s*se|repeat|again|fir\s*se)\s+(?:batao|bolo|bol|tell|say|bata)/i,
      /(?:kya\s+bola|what\s+did\s+you\s+say|samjha\s*nahi|didn'?t\s+understand)/i,
    ]
  },
  DELETE_MEMORY: {
    patterns: [
      /(?:delete|hata|mita|remove|bhool\s*ja|forget)\s+.*?(?:yaad|memory|record)/i,
      /(?:woh|that|ye|this)\s+.*?(?:delete|hata|remove|mita)/i,
    ]
  },
  UPDATE_MEMORY: {
    patterns: [
      /(?:actually|darasal|asal\s*mein|correction)/i,
      /(?:i\s+moved|shift\s+kar|badal\s*diya|change\s+that)/i,
    ]
  },
  STORE_MEMORY: {
    patterns: [
      /(?:maine|mene|i)\s+.*?(?:rakha|rakh\s*diya|rakh\s*di|put|placed|kept)/i,
      /(?:yaad\s*rakh|remember\s+that|remember\s+my|note\s+that|note\s+down|save\s+this)/i,
      /(?:mera|meri|mere|my)\s+\S+.*?(?:is\s+on|is\s+in|is\s+at|mein\s+rehta|mein\s+hai|par\s+hai)/i,
    ],
    excludePatterns: [/\b(?:kahan|kaha|where|kidhar|kab|when|what)\b/i]
  }
};

function extractEntities(rawText, intent) {
  const text = normalizeText(rawText);
  const entities = {};

  const timeMatch = text.match(/(\d{1,2})\s*(?::(\d{2}))?\s*(baje|am|pm)/i)
    || text.match(/(\d{1,2}):(\d{2})/);
  if (timeMatch) {
    let hours = parseInt(timeMatch[1], 10);
    const minutes = timeMatch[2] ? parseInt(timeMatch[2], 10) : 0;
    const period = timeMatch[3]?.toLowerCase();

    if (period === 'pm' && hours < 12) hours += 12;
    if (period === 'am' && hours === 12) hours = 0;
    if (period === 'baje') {
      const hasEvening = /shaam|evening|dopahar|afternoon/i.test(text);
      if (hasEvening && hours < 12) hours += 12;
      if (hours <= 6 && hours > 0 && !(/subah|morning|savere/i.test(text))) {
        hours += 12;
      }
    }
    entities.time = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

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

  const dayMap = {
    monday: 1, somvar: 1, tuesday: 2, mangalvar: 2,
    wednesday: 3, budhvar: 3, thursday: 4, guruvar: 4,
    friday: 5, shukravar: 5, saturday: 6, shanivar: 6,
    sunday: 0, ravivar: 0, itwaar: 0
  };
  for (const [dayName, dayNum] of Object.entries(dayMap)) {
    if (new RegExp(`\\b${dayName}\\b`, 'i').test(text)) {
      const target = new Date(indianToday);
      let daysToAdd = dayNum - target.getDay();
      if (daysToAdd <= 0) daysToAdd += 7;
      target.setDate(target.getDate() + daysToAdd);
      entities.date = formatDate(target);
      break;
    }
  }

  if (/next\s*week|agle\s*hafte/i.test(text)) {
    const nextWeek = new Date(indianToday);
    nextWeek.setDate(nextWeek.getDate() + 7);
    entities.date = formatDate(nextWeek);
  }

  if (/(?:agli|next|upcoming)\s+(?:appointment|meeting|event)/i.test(text)) {
    entities.next_only = true;
  }

  const amountMatch = text.match(/(\d+(?:,\d+)*(?:\.\d+)?)\s*(?:rupaye|rupee|rs\.?|₹|rupaiye)/i)
    || text.match(/(?:rs\.?|₹)\s*(\d+(?:,\d+)*(?:\.\d+)?)/i);
  if (amountMatch) {
    entities.amount = parseFloat(amountMatch[1].replace(/,/g, ''));
  }

  if (intent === 'STORE_MEMORY' || intent === 'RETRIEVE_MEMORY' || intent === 'UPDATE_MEMORY') {
    const hiRetrieve = text.match(/(?:mera|meri|mere|my)\s+(\S+)\s+(?:kahan|kaha|where|kidhar)/i);
    if (hiRetrieve) entities.item = hiRetrieve[1];

    const enRetrieve = text.match(/where\s+(?:is|are|was|did\s+i\s+(?:put|keep|place))\s+(?:my|the)?\s*([a-zA-Z0-9\u0900-\u097F]+)/i);
    if (!entities.item && enRetrieve) entities.item = enRetrieve[1];

    const hiStore = text.match(/(?:maine|mene)\s+(?:apna|apni|apne|my)?\s*(\S+)\s+(?:.*?)\s*(?:mein|me|mai|par|pe)\s+(?:rakha|rakh)/i);
    if (hiStore) {
      entities.item = hiStore[1];
      entities.category = 'item_location';
      const afterItem = text.slice(text.toLowerCase().indexOf(hiStore[1].toLowerCase()) + hiStore[1].length);
      const locAfter = afterItem.match(/^\s*(.+?)\s+(?:mein|me|mai|par|pe)\s+(?:rakha|rakh|hai|hain)/i);
      if (locAfter) entities.location = locAfter[1].trim();
    }

    const enStore = text.match(/(?:put|kept|placed|moved)\s+(?:my|the)?\s*(\S+)\s+(?:in|on|inside|at|to)\s+(?:the\s+)?(.+?)(?:[.!?]|$)/i);
    if (enStore) {
      entities.item = enStore[1];
      entities.location = enStore[2].trim();
      entities.category = 'item_location';
    }

    if (!entities.location) {
      const locFallback = text.match(/(\S+(?:\s+\S+){0,2})\s+(?:mein|me|mai|par|pe|on|in)\s+(?:rakha|rakh|hai|hain|is)/i);
      if (locFallback) entities.location = locFallback[1];
    }

    const kw = extractSearchKeywords(text);
    if (kw.length > 0) entities.search_query = kw.join(' ');
  }

  if (intent === 'QUERY_RECORD') {
    const kw = extractSearchKeywords(text);
    if (kw.length > 0) entities.search_query = kw.join(' ');
  }

  const snoozeMatch = text.match(/(\d+)\s*(?:minute|mint|min)/i);
  if (snoozeMatch) entities.snooze_minutes = parseInt(snoozeMatch[1], 10);
  const hourMatch = text.match(/(\d+)\s*(?:ghante|hour)/i);
  if (hourMatch) entities.snooze_minutes = parseInt(hourMatch[1], 10) * 60;

  if (/\b(?:doctor|dentist|dr\.?)\b/i.test(text)) {
    entities.person = 'doctor';
    entities.category = 'appointment';
  }

  if (/dawai|dawa|medicine|tablet|goli|pill/i.test(text)) {
    entities.category = 'medication';
    const medMatch = text.match(/(?:bp|sugar|thyroid|heart|dil)\s*(?:ki|ka|ke)?\s*(?:dawai|dawa|medicine|tablet|goli)/i);
    if (medMatch) entities.medication_type = medMatch[0];
    if (/subah|morning|savere/i.test(text)) entities.time_of_day = 'morning';
    else if (/dopahar|afternoon/i.test(text)) entities.time_of_day = 'afternoon';
    else if (/shaam|evening/i.test(text)) entities.time_of_day = 'evening';
    else if (/raat|night/i.test(text)) entities.time_of_day = 'night';
  }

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

function classifyIntent(rawText) {
  if (!rawText || rawText.trim().length === 0) {
    return { intent: 'GENERAL_CONVERSATION', confidence: 0.0, entities: {} };
  }

  const normalised = normalizeText(rawText).trim().toLowerCase();

  const priorityOrder = [
    'RETRIEVE_MEMORY', 'QUERY_RECORD',
    'UPDATE_MEMORY', 'DELETE_MEMORY',
    'LOG_MEDICATION', 'LOG_EXPENSE',
    'CREATE_REMINDER', 'SNOOZE_REMINDER', 'COMPLETE_TASK',
    'GET_DAILY_SCHEDULE',
    'UPDATE_EVENT', 'CANCEL_EVENT', 'CREATE_EVENT',
    'CHANGE_VOICE_SETTINGS', 'REPEAT_RESPONSE',
    'STORE_MEMORY'
  ];

  for (const intent of priorityOrder) {
    const config = INTENT_PATTERNS[intent];
    if (!config) continue;

    if (config.excludePatterns?.some((p) => p.test(normalised))) continue;

    for (const pattern of config.patterns) {
      if (pattern.test(normalised)) {
        const entities = extractEntities(rawText, intent);
        return {
          intent,
          confidence: 0.75,
          entities,
          requires_clarification: false,
          response_language: detectLanguage(rawText)
        };
      }
    }
  }

  return {
    intent: 'GENERAL_CONVERSATION',
    confidence: 0.3,
    entities: {},
    response_language: detectLanguage(rawText)
  };
}

function detectLanguage(text) {
  const hindiChars = (text.match(/[\u0900-\u097F]/g) || []).length;
  const englishWords = (text.match(/\b[a-zA-Z]+\b/g) || []).length;
  const hindiWords = (text.match(/\b(?:maine|mera|meri|kahan|hai|hain|aaj|kal|baje|kya|mujhe|nahi|aur|ko|ka|ki|ke|se|mein|par|pe|aap|woh|yeh|karna|dena|lena|jaana|aana|dawai|rupaye|chashma)\b/gi) || []).length;

  if (hindiChars > 0) return 'hi';
  if (hindiWords > 0) return 'hi';
  if (englishWords > 0) return 'en';
  return 'hi';
}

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
      if (result) {
        return isHindi
          ? `Theek hai, maine update kar diya hai${result.location ? ` ki ab yeh ${result.location} mein hai` : ''}.`
          : `Got it, I've updated this${result.location ? ` to ${result.location}` : ''}.`;
      }
      return isHindi
        ? 'Maaf kijiye, mujhe update karne ke liye pichli yaad nahi mili.'
        : 'Sorry, I couldn\'t find an existing memory to update.';

    case 'DELETE_MEMORY':
      return isHindi
        ? 'Kya aap sure hain ki aap yeh yaad delete karna chahte hain?'
        : 'Are you sure you want to delete this memory?';

    case 'CREATE_EVENT':
      if (entities.date && entities.time) {
        return isHindi
          ? `Theek hai, maine ${entities.date} ko ${entities.time} baje ka event save kar diya hai.`
          : `Done, I've saved the event for ${entities.date} at ${entities.time}.`;
      }
      return isHindi ? 'Event save kar diya hai.' : 'Event has been saved.';

    case 'UPDATE_EVENT':
      if (result) {
        return isHindi
          ? `Theek hai, maine appointment ${result.event_date}${result.event_time ? ` ko ${result.event_time} baje` : ''} ke liye update kar di hai.`
          : `Done, I've updated the appointment to ${result.event_date}${result.event_time ? ` at ${result.event_time}` : ''}.`;
      }
      return isHindi ? 'Mujhe update karne ke liye koi appointment nahi mili.' : 'I couldn\'t find an appointment to update.';

    case 'CANCEL_EVENT':
      if (result) {
        return isHindi ? 'Theek hai, maine woh appointment cancel kar di hai.' : 'Done, I\'ve cancelled that appointment.';
      }
      return isHindi ? 'Mujhe cancel karne ke liye koi appointment nahi mili.' : 'I couldn\'t find an appointment to cancel.';

    case 'GET_DAILY_SCHEDULE': {
      if (entities.next_only) {
        if (result && result.title) {
          return isHindi
            ? `Aapki agli appointment ${result.event_date}${result.event_time ? ` ko ${result.event_time} baje` : ''} hai: ${result.title}.`
            : `Your next appointment is on ${result.event_date}${result.event_time ? ` at ${result.event_time}` : ''}: ${result.title}.`;
        }
        return isHindi ? 'Aage koi appointment scheduled nahi hai.' : 'You have no upcoming appointments.';
      }
      const events = result?.events || (Array.isArray(result) ? result : []);
      if (events.length > 0) {
        const eventList = events.map((e) => `${e.event_time || 'Samay nirdharit nahi'} - ${e.title}`).join('. ');
        return isHindi
          ? `Schedule mein ${events.length} kaam hain: ${eventList}`
          : `You have ${events.length} events: ${eventList}`;
      }
      return isHindi ? 'Is din koi event scheduled nahi hai.' : 'You have no events scheduled for that day.';
    }

    case 'CREATE_REMINDER':
      return isHindi ? 'Theek hai, main aapko yaad dila doongi.' : 'Sure, I\'ll remind you.';

    case 'SNOOZE_REMINDER': {
      const mins = entities.snooze_minutes || 15;
      return isHindi
        ? `Theek hai, main ${mins} minute baad dobara yaad dilaungi.`
        : `Okay, I'll remind you again in ${mins} minutes.`;
    }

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
      return isHindi ? 'Theek hai, maine kharcha record kar liya hai.' : 'Got it, I\'ve recorded the expense.';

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
      return isHindi ? 'Theek hai, maine awaaz ki setting badal di hai.' : 'Done, I\'ve updated the voice settings.';

    case 'REPEAT_RESPONSE':
      return result || (isHindi ? 'Maaf kijiye, mujhe pichli baat yaad nahi aa rahi.' : 'Sorry, I don\'t recall what I said last.');

    default:
      return isHindi
        ? 'Main aapki madad ke liye yahan hoon. Aap mujhe kuch yaad rakhne ko bol sakte hain, apna schedule pooch sakte hain, ya reminder set kar sakte hain.'
        : 'I\'m here to help. You can ask me to remember things, check your schedule, or set reminders.';
  }
}

function formatDate(date) {
  return date.toISOString().split('T')[0];
}

module.exports = {
  classifyIntent,
  extractEntities,
  generateResponse,
  detectLanguage,
  normalizeText,
  extractSearchKeywords
};
