/**
 * @fileoverview Health-check controller for the MSAP Alumni API.
 *
 * Exposes `GET /api/v1/health` — used by Render's deployment health checks
 * and monitoring tools to verify the server is up and the database connection
 * status. This endpoint is intentionally unauthenticated.
 *
 * @module controllers/healthController
 */

import { ApiResponse } from '../utils/apiResponse.js';
import { supabase, isConfigured } from '../config/supabase.js';
import { logger } from '../config/logger.js';

export class HealthController {
  static getHealth(_req, res) {
    const healthcheck = {
      uptime: process.uptime(),
      message: 'OK',
      timestamp: new Date().toISOString(),
      service: 'msap-alumni-backend',
      environment: process.env.NODE_ENV || 'development',
      database: isConfigured ? 'connected' : 'local_mock',
    };
    return ApiResponse.success(res, healthcheck, 'Server is healthy');
  }

  /**
   * Keep-alive ping endpoint designed for automated cron jobs and uptime monitors.
   * Actively queries PostgreSQL via Supabase to reset the 7-day inactivity timer.
   */
  static async keepAlive(_req, res) {
    const start = Date.now();

    try {
      if (isConfigured && supabase) {
        const { data, error } = await supabase
          .from('stories')
          .select('id')
          .limit(1);

        const latencyMs = Date.now() - start;

        if (error) {
          logger.warn(`Keep-alive database query warning: ${error.message}`);
          return res.status(503).json({
            success: false,
            status: 'degraded',
            service: 'msap-alumni-backend',
            database: 'error',
            error: error.message,
            timestamp: new Date().toISOString(),
          });
        }

        return ApiResponse.success(
          res,
          {
            status: 'ok',
            service: 'msap-alumni-backend',
            database: 'active',
            latencyMs,
            inactivityTimerReset: true,
            recordsFound: data ? data.length : 0,
            timestamp: new Date().toISOString(),
          },
          'Supabase PostgreSQL query succeeded. Inactivity timer refreshed.'
        );
      }

      return ApiResponse.success(
        res,
        {
          status: 'ok',
          service: 'msap-alumni-backend',
          database: 'local_mock',
          latencyMs: Date.now() - start,
          inactivityTimerReset: false,
          timestamp: new Date().toISOString(),
        },
        'Server healthy. Running in local mock mode.'
      );
    } catch (err) {
      logger.error(`Keep-alive endpoint error: ${err.message}`);
      return res.status(500).json({
        success: false,
        status: 'error',
        error: err.message,
        timestamp: new Date().toISOString(),
      });
    }
  }
}

