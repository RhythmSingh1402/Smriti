const config = require('../config');
const contextService = require('./contextService');
const { classifyIntent, generateResponse, detectLanguage } = require('./fallbackAI');

class AIService {
  constructor() {
    this.geminiEndpoint = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    this.groqChatEndpoint = 'https://api.groq.com/openai/v1/chat/completions';
    this.groqModel = null; // resolved dynamically from Groq's models API
  }

  /**
   * Resolve the best available Groq chat model at runtime
   */
  async _resolveGroqModel() {
    if (this.groqModel) return this.groqModel;
    try {
      const res = await fetch('https://api.groq.com/openai/v1/models', {
        headers: { 'Authorization': `Bearer ${config.groqApiKey}` }
      });
      if (!res.ok) throw new Error('Could not list Groq models');
      const data = await res.json();
      // Prefer larger/versatile chat models, skip whisper/guard/embedding models
      const preferred = [
        'llama-3.3-70b', 'llama-3.1-70b', 'llama3-70b',
        'llama-3.1-8b', 'llama3-8b', 'llama-3',
        'mixtral', 'gemma2', 'gemma'
      ];
      const models = (data.data || [])
        .map(m => m.id)
        .filter(id => !id.includes('whisper') && !id.includes('guard') && !id.includes('embed'));
      for (const pref of preferred) {
        const match = models.find(id => id.toLowerCase().includes(pref.toLowerCase()));
        if (match) { this.groqModel = match; break; }
      }
      if (!this.groqModel && models.length > 0) this.groqModel = models[0];
      console.log('Resolved Groq chat model:', this.groqModel);
    } catch (e) {
      console.error('Model resolution failed:', e.message);
      this.groqModel = 'llama-3.1-8b-instant'; // last-resort default
    }
    return this.groqModel;
  }

  /**
   * Process user input through the AI pipeline
   */
  async processInput(text, conversationContext = []) {
    if (!text || text.trim().length === 0) {
      return {
        intent: 'GENERAL_CONVERSATION',
        entities: {},
        response: detectLanguage('') === 'hi'
          ? 'Maaf kijiye, mujhe aapki baat theek se samajh nahi aayi. Kya aap dobara bata sakte hain?'
          : 'Sorry, I couldn\'t understand that. Could you please repeat?',
        mode: 'fallback',
        requires_confirmation: false
      };
    }

    // Store user message in context
    contextService.addMessage('user', text);

    let result;

    if (config.hasGemini) {
      try {
        result = await this._processWithGemini(text, conversationContext);
        result.mode = 'gemini';
      } catch (error) {
        console.error('Gemini API error:', error.message);
        // Fall through to Groq or fallback
        if (config.hasGroq) {
          try {
            result = await this._processWithGroq(text, conversationContext);
            result.mode = 'groq';
          } catch (groqError) {
            console.error('Groq LLM error:', groqError.message);
            result = this._processWithFallback(text);
            result.mode = 'fallback';
          }
        } else {
          result = this._processWithFallback(text);
          result.mode = 'fallback';
          result.gemini_error = error.message;
        }
      }
    } else if (config.hasGroq) {
      try {
        result = await this._processWithGroq(text, conversationContext);
        result.mode = 'groq';
      } catch (error) {
        console.error('Groq LLM error:', error.message);
        result = this._processWithFallback(text);
        result.mode = 'fallback';
      }
    } else {
      result = this._processWithFallback(text);
      result.mode = 'fallback';
    }

    // Store assistant response in context only if already generated
    if (result.response) {
      contextService.addMessage('assistant', result.response, result.intent, result.entities);
    }

    return result;
  }

  /**
   * Process with Google Gemini API
   */
  async _processWithGemini(text, conversationContext = []) {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const now = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour12: false });
    const dayName = new Date().toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' });

    const systemPrompt = `You are Smriti, a kind and patient voice assistant for elderly Indian users. You help them remember things, manage their schedule, and track daily activities.

Current date: ${today} (${dayName})
Current time: ${now}
Timezone: Asia/Kolkata

IMPORTANT RULES:
1. Classify the user's intent into exactly ONE of these categories:
   STORE_MEMORY, RETRIEVE_MEMORY, UPDATE_MEMORY, DELETE_MEMORY,
   CREATE_EVENT, UPDATE_EVENT, CANCEL_EVENT, GET_DAILY_SCHEDULE,
   CREATE_REMINDER, SNOOZE_REMINDER, COMPLETE_TASK,
   LOG_MEDICATION, LOG_EXPENSE, QUERY_RECORD,
   CHANGE_VOICE_SETTINGS, REPEAT_RESPONSE, GENERAL_CONVERSATION, CLARIFICATION

2. Extract structured entities from the text.
3. Resolve relative dates (kal=tomorrow, aaj=today, parso=day after tomorrow) to actual dates.
4. Resolve relative times (shaam=evening ~17:00-19:00, subah=morning ~6:00-9:00, dopahar=afternoon ~12:00-15:00, raat=night ~20:00-22:00).
5. For "X baje" without AM/PM context, use the most logical time (e.g., "5 baje doctor" with "shaam" = 17:00).
6. Respond in the SAME language the user is speaking (Hindi/Hinglish → Hindi response, English → English response).
7. Keep responses SHORT, CLEAR, and RESPECTFUL. Use simple language suitable for elderly users.
8. NEVER fabricate information. If you don't have data, say so clearly.
9. For medication queries, distinguish between "recorded" and "verified". If no record, say "no record found" not "you didn't take it".
10. NEVER provide medical advice, dosage changes, or diagnoses.

Respond in this exact JSON format:
{
  "intent": "INTENT_NAME",
  "confidence": 0.0-1.0,
  "entities": {
    "item": "item name if relevant",
    "location": "location if relevant",
    "date": "YYYY-MM-DD if relevant",
    "time": "HH:MM if relevant",
    "amount": null or number,
    "currency": "INR",
    "person": "person name if relevant",
    "category": "memory category",
    "title": "event title if relevant",
    "description": "event description if relevant",
    "medication_type": "medication name if relevant",
    "expense_category": "expense category if relevant",
    "snooze_minutes": null or number,
    "time_of_day": "morning/afternoon/evening/night if relevant",
    "search_query": "what to search for if relevant"
  },
  "requires_clarification": false,
  "clarification_question": null,
  "requires_confirmation": false,
  "response": "Natural language response to speak to the user",
  "response_language": "hi or en"
}`;

    const messages = [
      { role: 'user', parts: [{ text: systemPrompt }] }
    ];

    // Add conversation context
    for (const ctx of conversationContext) {
      messages.push({
        role: ctx.role === 'user' ? 'user' : 'model',
        parts: [{ text: ctx.content }]
      });
    }

    messages.push({
      role: 'user',
      parts: [{ text: `User said: "${text}"\n\nClassify the intent and extract entities. Respond ONLY with the JSON object.` }]
    });

    const response = await fetch(`${this.geminiEndpoint}?key=${config.geminiApiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: messages,
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 1024,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!responseText) {
      throw new Error('Empty response from Gemini');
    }

    try {
      const parsed = JSON.parse(responseText);
      return {
        intent: parsed.intent || 'GENERAL_CONVERSATION',
        confidence: parsed.confidence || 0.8,
        entities: parsed.entities || {},
        requires_clarification: parsed.requires_clarification || false,
        clarification_question: parsed.clarification_question,
        requires_confirmation: parsed.requires_confirmation || false,
        response: parsed.response || 'Main samajh nahi payi.',
        response_language: parsed.response_language || 'hi'
      };
    } catch (parseError) {
      // If Gemini returns non-JSON, use the text as response
      return {
        intent: 'GENERAL_CONVERSATION',
        confidence: 0.5,
        entities: {},
        response: responseText,
        response_language: detectLanguage(text)
      };
    }
  }

  /**
   * Process with Groq LLaMA (OpenAI-compatible API)
   */
  async _processWithGroq(text, conversationContext = []) {
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const now = new Date().toLocaleTimeString('en-US', { timeZone: 'Asia/Kolkata', hour12: false });
    const dayName = new Date().toLocaleDateString('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' });

    const systemPrompt = `You are Smriti, a kind and patient voice assistant for elderly Indian users. You help them remember things, manage their schedule, and track daily activities.

Current date: ${today} (${dayName})
Current time: ${now}
Timezone: Asia/Kolkata

IMPORTANT RULES:
1. Classify the user's intent into exactly ONE of these categories:
   STORE_MEMORY, RETRIEVE_MEMORY, UPDATE_MEMORY, DELETE_MEMORY,
   CREATE_EVENT, UPDATE_EVENT, CANCEL_EVENT, GET_DAILY_SCHEDULE,
   CREATE_REMINDER, SNOOZE_REMINDER, COMPLETE_TASK,
   LOG_MEDICATION, LOG_EXPENSE, QUERY_RECORD,
   CHANGE_VOICE_SETTINGS, REPEAT_RESPONSE, GENERAL_CONVERSATION, CLARIFICATION

2. Extract structured entities from the text.
3. Resolve relative dates (kal=tomorrow, aaj=today, parso=day after tomorrow) to actual dates.
4. Resolve relative times (shaam=evening ~17:00-19:00, subah=morning ~6:00-9:00, dopahar=afternoon ~12:00-15:00, raat=night ~20:00-22:00).
5. For "X baje" without AM/PM context, use the most logical time (e.g., "5 baje doctor" with "shaam" = 17:00).
6. Respond in the SAME language the user is speaking (Hindi/Hinglish → Hindi response, English → English response).
7. Keep responses SHORT, CLEAR, and RESPECTFUL. Use simple language suitable for elderly users.
8. NEVER fabricate information. If you don't have data, say so clearly.
9. For medication queries, distinguish between "recorded" and "verified". If no record, say "no record found" not "you didn't take it".
10. NEVER provide medical advice, dosage changes, or diagnoses.

Respond in this exact JSON format:
{
  "intent": "INTENT_NAME",
  "confidence": 0.0-1.0,
  "entities": {
    "item": "item name if relevant",
    "location": "location if relevant",
    "date": "YYYY-MM-DD if relevant",
    "time": "HH:MM if relevant",
    "amount": null or number,
    "currency": "INR",
    "person": "person name if relevant",
    "category": "memory category",
    "title": "event title if relevant",
    "description": "event description if relevant",
    "medication_type": "medication name if relevant",
    "expense_category": "expense category if relevant",
    "snooze_minutes": null or number,
    "time_of_day": "morning/afternoon/evening/night if relevant",
    "search_query": "what to search for if relevant"
  },
  "requires_clarification": false,
  "clarification_question": null,
  "requires_confirmation": false,
  "response": "Natural language response to speak to the user",
  "response_language": "hi or en"
}`;

    const messages = [
      { role: 'system', content: systemPrompt }
    ];

    for (const ctx of conversationContext) {
      messages.push({ role: ctx.role === 'user' ? 'user' : 'assistant', content: ctx.content });
    }

    messages.push({
      role: 'user',
      content: `User said: "${text}"\n\nClassify the intent and extract entities. Respond ONLY with the JSON object.`
    });

    const model = await this._resolveGroqModel();
    const response = await fetch(this.groqChatEndpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${config.groqApiKey}`
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.3,
        max_tokens: 1024,
        response_format: { type: 'json_object' }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Groq LLM error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const responseText = data.choices?.[0]?.message?.content;

    if (!responseText) throw new Error('Empty response from Groq LLM');

    try {
      const parsed = JSON.parse(responseText);
      return {
        intent: parsed.intent || 'GENERAL_CONVERSATION',
        confidence: parsed.confidence || 0.8,
        entities: parsed.entities || {},
        requires_clarification: parsed.requires_clarification || false,
        clarification_question: parsed.clarification_question,
        requires_confirmation: parsed.requires_confirmation || false,
        response: parsed.response || 'Main samajh nahi payi.',
        response_language: parsed.response_language || 'hi'
      };
    } catch (parseError) {
      return {
        intent: 'GENERAL_CONVERSATION',
        confidence: 0.5,
        entities: {},
        response: responseText,
        response_language: detectLanguage(text)
      };
    }
  }

  /**
   * Process with rule-based fallback
   */
  _processWithFallback(text) {
    const classified = classifyIntent(text);
    return {
      intent: classified.intent,
      confidence: classified.confidence,
      entities: classified.entities,
      requires_clarification: classified.requires_clarification || false,
      response: null, // Will be generated after DB operation
      response_language: classified.response_language || detectLanguage(text)
    };
  }

  /**
   * Check AI service availability
   */
  getStatus() {
    return {
      gemini: {
        available: config.hasGemini,
        model: 'gemini-2.0-flash'
      },
      groq: {
        available: config.hasGroq,
        model: 'whisper-large-v3-turbo + llama-3.3-70b-versatile'
      },
      mode: config.hasGemini ? 'gemini' : config.hasGroq ? 'groq' : 'fallback',
      stt_mode: config.sttMode
    };
  }
}

module.exports = new AIService();
