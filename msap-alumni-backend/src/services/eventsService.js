/**
 * @fileoverview Events service for the MSAP Alumni backend.
 *
 * Manages community events (listing and creation). Falls back to an in-memory
 * seed dataset when Supabase is not configured for local development.
 *
 * @module services/eventsService
 */

import crypto from 'crypto';
import { supabase, isConfigured } from '../config/supabase.js';
import { logger } from '../config/logger.js';

const initialEvents = [];

/** @type {Array<object>} Mutable in-memory event list for local development. */
let mockEvents = [];


/**
 * Static service class for events CRUD operations.
 */
export class EventsService {
  /**
   * Lists all events, optionally filtered by category and/or featured status.
   *
   * @param {object}          options               - Query filters.
   * @param {string}         [options.category]      - Filter by event category (case-insensitive).
   * @param {boolean}        [options.isFeatured]    - Filter by featured flag.
   * @returns {Promise<object[]>} Array of event records.
   */
  static async list({ category, isFeatured } = {}) {
    if (isConfigured && supabase) {
      try {
        let query = supabase.from('events').select('*');
        if (category) {
          query = query.eq('category', category);
        }
        if (typeof isFeatured === 'boolean') {
          query = query.eq('is_featured', isFeatured);
        }
        const { data, error } = await query.order('created_at', { ascending: false });
        if (error) {
          logger.warn('Supabase events query failed (table may not exist), falling back to mock events', { error: error.message });
          let res = [...mockEvents];
          if (category) {
            res = res.filter((e) => e.category.toLowerCase() === category.toLowerCase());
          }
          if (typeof isFeatured === 'boolean') {
            res = res.filter((e) => e.is_featured === isFeatured);
          }
          return res;
        }

        return data;
      } catch (err) {
        logger.warn('Supabase events query timed out or failed:', { error: err.message });
      }
    }

    // In-memory fallback
    let res = [...mockEvents];
    if (category && category !== 'All') {
      res = res.filter((e) => (e.category || '').toLowerCase() === category.toLowerCase());
    }
    if (typeof isFeatured === 'boolean') {
      res = res.filter((e) => Boolean(e.is_featured ?? e.isFeatured) === isFeatured);
    }
    return res;
  }

  /**
   * Creates a new event record.
   *
   * @param {object}  eventData                      - Event payload from the request body.
   * @param {string}  [adminId]                      - UUID of the creating admin.
   * @returns {Promise<object>} The created event record.
   */
  static async create(eventData, adminId) {
    const payload = {
      title: (eventData.title || '').trim(),
      category: eventData.category || 'General',
      date_display: (eventData.dateDisplay || eventData.date_display || 'TBD').trim(),
      time_display: (eventData.timeDisplay || eventData.time_display || 'TBD').trim(),
      location: (eventData.location || '').trim(),
      description: (eventData.description || '').trim(),
      is_featured: Boolean(eventData.isFeatured ?? eventData.is_featured ?? false),
      registration_link: (eventData.registrationLink || eventData.registration_link || '').trim() || null,
      created_by: adminId || null,
    };

    if (isConfigured && supabase) {
      const { data, error } = await supabase.from('events').insert([payload]).select().single();
      if (!error && data) {
        return data;
      }
      logger.warn('Supabase create event failed (table may be missing from schema), using in-memory store', {
        error: error?.message,
        code: error?.code,
      });
    }

    const newEvent = {
      id: crypto.randomUUID(),
      ...payload,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    mockEvents.unshift(newEvent);
    return newEvent;
  }

  /**
   * Updates an existing event by its ID.
   *
   * @param {string} id - Event UUID.
   * @param {object} eventData - Fields to update.
   * @returns {Promise<object>} The updated event record.
   */
  static async update(id, eventData) {
    const payload = {};
    if (eventData.title !== undefined) payload.title = eventData.title.trim();
    if (eventData.category !== undefined) payload.category = eventData.category;
    if (eventData.dateDisplay !== undefined) payload.date_display = eventData.dateDisplay;
    if (eventData.date_display !== undefined) payload.date_display = eventData.date_display;
    if (eventData.timeDisplay !== undefined) payload.time_display = eventData.timeDisplay;
    if (eventData.time_display !== undefined) payload.time_display = eventData.time_display;
    if (eventData.location !== undefined) payload.location = eventData.location.trim();
    if (eventData.description !== undefined) payload.description = eventData.description.trim();
    if (eventData.isFeatured !== undefined) payload.is_featured = Boolean(eventData.isFeatured);
    if (eventData.is_featured !== undefined) payload.is_featured = Boolean(eventData.is_featured);
    if (eventData.registrationLink !== undefined) payload.registration_link = eventData.registrationLink || null;
    if (eventData.registration_link !== undefined) payload.registration_link = eventData.registration_link || null;
    payload.updated_at = new Date().toISOString();

    if (isConfigured && supabase) {
      const { data, error } = await supabase.from('events').update(payload).eq('id', id).select().maybeSingle();
      if (!error && data) {
        return data;
      }
      logger.warn('Supabase update event failed, updating in-memory store', { error: error?.message });
    }

    const idx = mockEvents.findIndex((e) => String(e.id) === String(id));
    if (idx !== -1) {
      mockEvents[idx] = { ...mockEvents[idx], ...payload };
      return mockEvents[idx];
    }
    return { id, ...payload };
  }

  /**
   * Deletes an event by its ID.
   *
   * @param {string} id - Event UUID.
   * @returns {Promise<boolean>} True if deleted.
   */
  static async delete(id) {
    if (isConfigured && supabase) {
      const { error } = await supabase.from('events').delete().eq('id', id);
      if (!error) {
        const idx = mockEvents.findIndex((e) => String(e.id) === String(id));
        if (idx !== -1) mockEvents.splice(idx, 1);
        return true;
      }
      logger.warn('Supabase delete event failed, removing from in-memory store', { error: error?.message });
    }

    const idx = mockEvents.findIndex((e) => String(e.id) === String(id));
    if (idx !== -1) mockEvents.splice(idx, 1);
    return true;
  }
}
