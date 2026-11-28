const express = require('express');
const router = express.Router();
const aiService = require('../services/aiService');
const memoryService = require('../services/memoryService');
const calendarService = require('../services/calendarService');
const reminderService = require('../services/reminderService');
const contextService = require('../services/contextService');
const { generateResponse } = require('../services/fallbackAI');
const { getDb } = require('../database/db');

// Get AI status
router.get('/status', (req, res) => {
  res.json({ success: true, data: aiService.getStatus() });
});

// Process user input
router.post('/process', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || text.trim().length === 0) {
      const lang = req.body.language || 'hi';
      return res.json({
        success: true,
        data: {
          intent: 'GENERAL_CONVERSATION',
          response: lang === 'hi'
            ? 'Maaf kijiye, mujhe aapki baat theek se samajh nahi aayi. Kya aap dobara bata sakte hain?'
            : 'Sorry, I couldn\'t understand that. Could you please repeat?',
          mode: 'fallback'
        }
      });
    }

    // Get conversation context
    const context = contextService.getRecentContext();
    const lastAssistant = context.slice().reverse().find(c => c.role === 'assistant');
    const lastEntities = lastAssistant?.entities ? JSON.parse(lastAssistant.entities) : null;

    // Handle pending clarification or confirmation in fallback mode
    const trimmedLower = text.trim().toLowerCase();
    const isAffirmative = /^(?:haan|ha|yes|ji|ji haan|theek hai|ok|okay|kar do|confirm)$/i.test(trimmedLower);

    if (lastAssistant?.intent === 'DELETE_MEMORY' && lastEntities?.pending_delete_id && isAffirmative) {
      const deleted = memoryService.delete(lastEntities.pending_delete_id);
      const reply = 'Theek hai, maine woh yaad delete kar di hai.';
      contextService.addMessage('user', text, 'DELETE_MEMORY', lastEntities);
      contextService.addMessage('assistant', reply, 'DELETE_MEMORY', { deleted });
      return res.json({
        success: true,
        data: { intent: 'DELETE_MEMORY', response: reply, mode: 'fallback', db_result: deleted }
      });
    }

    if (lastAssistant?.intent === 'CREATE_EVENT_NEED_TIME' && lastEntities) {
      const { extractEntities } = require('../services/fallbackAI');
      const timeEntities = extractEntities(text, 'CREATE_EVENT');
      if (timeEntities.time) {
        const merged = { ...lastEntities, time: timeEntities.time };
        const dbResult = executeIntent('CREATE_EVENT', merged, lastEntities.originalText || text);
        const reply = generateResponse('CREATE_EVENT', merged, dbResult, 'hi');
        contextService.addMessage('user', text, 'CREATE_EVENT', merged);
        contextService.addMessage('assistant', reply, 'CREATE_EVENT', merged);
        return res.json({
          success: true,
          data: { intent: 'CREATE_EVENT', entities: merged, response: reply, mode: 'fallback', db_result: dbResult }
        });
      }
    }

    // Process through AI
    const aiResult = await aiService.processInput(text, context);

    // Ask for missing time on CREATE_EVENT before saving
    if (aiResult.intent === 'CREATE_EVENT' && !aiResult.entities?.time && !aiResult.requires_clarification) {
      const reply = aiResult.response_language === 'en'
        ? 'What time should I schedule this for?'
        : 'Kitne baje jaana hai?';
      const pendingEntities = { ...aiResult.entities, originalText: text };
      contextService.addMessage('assistant', reply, 'CREATE_EVENT_NEED_TIME', pendingEntities);
      return res.json({
        success: true,
        data: {
          intent: 'CREATE_EVENT',
          entities: aiResult.entities,
          response: reply,
          mode: aiResult.mode,
          requires_clarification: true
        }
      });
    }

    // Execute the intent
    let dbResult = null;
    let response = aiResult.response;

    if (aiResult.mode === 'fallback' || !response) {
      dbResult = executeIntent(aiResult.intent, aiResult.entities, text);
      if (!response) {
        response = generateResponse(aiResult.intent, aiResult.entities, dbResult, aiResult.response_language);
      }
      const ctxEntities = aiResult.intent === 'DELETE_MEMORY' && dbResult?.memory
        ? { ...aiResult.entities, pending_delete_id: dbResult.memory.id }
        : aiResult.entities;
      contextService.addMessage('assistant', response, aiResult.intent, ctxEntities);
    } else {
      dbResult = executeIntent(aiResult.intent, aiResult.entities, text);
    }

    res.json({
      success: true,
      data: {
        intent: aiResult.intent,
        confidence: aiResult.confidence,
        entities: aiResult.entities,
        response,
        mode: aiResult.mode,
        requires_clarification: aiResult.requires_clarification,
        requires_confirmation: aiResult.requires_confirmation,
        db_result: dbResult,
        response_language: aiResult.response_language
      }
    });
  } catch (error) {
    console.error('AI processing error:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * Execute the classified intent against the database
 */
function executeIntent(intent, entities, originalText) {
  try {
    switch (intent) {
      case 'STORE_MEMORY': {
        const { normalizeText } = require('../services/fallbackAI');
        const normalized = normalizeText(originalText);
        return memoryService.store({
          content: originalText,
          original_input: originalText,
          category: entities.category || 'general',
          item_name: entities.item,
          location: entities.location,
          amount: entities.amount,
          person_name: entities.person,
          tags: normalized !== originalText ? [normalized] : undefined,
          language: entities.response_language || 'hi'
        });
      }

      case 'RETRIEVE_MEMORY': {
        const { extractSearchKeywords } = require('../services/fallbackAI');
        const candidates = [
          entities.item,
          ...(entities.search_query ? entities.search_query.split(/\s+/) : []),
          ...extractSearchKeywords(originalText)
        ].filter(Boolean);

        for (const term of candidates) {
          const hits = memoryService.search(term);
          if (hits.length > 0) return hits;
        }
        return [];
      }

      case 'UPDATE_MEMORY': {
        const { extractSearchKeywords } = require('../services/fallbackAI');
        const candidates = [
          entities.item,
          ...(entities.search_query ? entities.search_query.split(/\s+/) : []),
          ...extractSearchKeywords(originalText)
        ].filter(Boolean);

        let memories = [];
        for (const term of candidates) {
          memories = memoryService.search(term);
          if (memories.length > 0) break;
        }
        if (memories.length > 0) {
          const updateData = {};
          if (entities.location) updateData.location = entities.location;
          if (entities.item) updateData.item_name = entities.item;
          updateData.content = originalText;
          return memoryService.update(memories[0].id, updateData);
        }
        return null;
      }

      case 'DELETE_MEMORY': {
        const searchQuery = entities.item || entities.search_query || '';
        const memories = memoryService.search(searchQuery);
        if (memories.length > 0) {
          return { memory: memories[0], requires_confirmation: true };
        }
        return null;
      }

      case 'CREATE_EVENT': {
        const title = entities.title || entities.person
          ? `${entities.person || ''} ${entities.category || 'appointment'}`.trim()
          : originalText.substring(0, 100);

        const event = calendarService.createEvent({
          title,
          description: entities.description || originalText,
          event_date: entities.date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }),
          event_time: entities.time,
          category: entities.category || 'appointment'
        });

        // Auto-create reminder 1 hour before if time is set
        if (entities.time && event) {
          const eventDateTime = new Date(`${event.event_date}T${entities.time}:00`);
          const reminderTime = new Date(eventDateTime.getTime() - 60 * 60 * 1000);
          const remindAt = reminderTime.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T');

          reminderService.create({
            event_id: event.id,
            message: `${event.title} ${entities.time} baje hai`,
            remind_at: remindAt
          });
        }

        return event;
      }

      case 'UPDATE_EVENT': {
        const searchQuery = entities.title || entities.person || '';
        const events = calendarService.searchEvents(searchQuery);
        if (events.length > 0) {
          const updateData = {};
          if (entities.date) updateData.event_date = entities.date;
          if (entities.time) updateData.event_time = entities.time;
          if (entities.title) updateData.title = entities.title;
          return calendarService.updateEvent(events[0].id, updateData);
        }
        return null;
      }

      case 'CANCEL_EVENT': {
        const searchQuery = entities.title || entities.person || '';
        const events = calendarService.searchEvents(searchQuery);
        if (events.length > 0) {
          return calendarService.cancelEvent(events[0].id);
        }
        return null;
      }

      case 'GET_DAILY_SCHEDULE': {
        if (entities.next_only) {
          return calendarService.getNextEvent();
        }
        if (entities.date) {
          return { date: entities.date, events: calendarService.getEventsForDate(entities.date) };
        }
        return calendarService.getDailyBriefing();
      }

      case 'CREATE_REMINDER': {
        const minutes = entities.snooze_minutes || 15;
        const remindAt = new Date();
        remindAt.setMinutes(remindAt.getMinutes() + minutes);
        const remindAtStr = remindAt.toLocaleString('sv-SE', { timeZone: 'Asia/Kolkata' }).replace(' ', 'T');

        return reminderService.create({
          message: entities.title || originalText,
          remind_at: remindAtStr
        });
      }

      case 'SNOOZE_REMINDER': {
        const pending = reminderService.getPending();
        if (pending.length > 0) {
          const minutes = entities.snooze_minutes || 15;
          return reminderService.snooze(pending[0].id, minutes);
        }
        return null;
      }

      case 'COMPLETE_TASK': {
        const pending = reminderService.getPending();
        if (pending.length > 0) {
          return reminderService.complete(pending[0].id);
        }
        return null;
      }

      case 'LOG_MEDICATION': {
        return memoryService.store({
          content: originalText,
          original_input: originalText,
          category: 'medication',
          subcategory: entities.medication_type || 'general',
          item_name: entities.medication_type,
          language: entities.response_language || 'hi'
        });
      }

      case 'LOG_EXPENSE': {
        return memoryService.store({
          content: originalText,
          original_input: originalText,
          category: 'expense',
          subcategory: entities.expense_category,
          amount: entities.amount,
          language: entities.response_language || 'hi'
        });
      }

      case 'QUERY_RECORD': {
        const { extractSearchKeywords, normalizeText } = require('../services/fallbackAI');
        const norm = normalizeText(originalText).toLowerCase();
        const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

        if (/dawai|dawa|medicine|tablet|goli|pill/i.test(norm)) {
          return memoryService.getMedication({ date: today });
        }

        const keywords = extractSearchKeywords(originalText);
        for (const kw of keywords) {
          const hits = memoryService.search(kw);
          if (hits.length > 0) return hits;
        }
        return [];
      }

      case 'REPEAT_RESPONSE': {
        const lastResponse = contextService.getLastResponse();
        return lastResponse ? lastResponse.content : null;
      }

      case 'CHANGE_VOICE_SETTINGS': {
        // Settings changes are handled on the frontend
        return { type: 'settings_change', entities };
      }

      default:
        return null;
    }
  } catch (error) {
    console.error(`Error executing intent ${intent}:`, error);
    return null;
  }
}

module.exports = router;
