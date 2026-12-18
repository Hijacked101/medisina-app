import { Hono } from 'hono';
import { supabase } from '../lib/supabase';

/**
 * Liveness/readiness. Distinguishes "process is up" from "backend is wired"
 * so a fresh agent (or uptime check) can tell provisioning state at a glance.
 */
export const healthRouter = new Hono()
  .get('/', (c) =>
    c.json({
      status: 'ok',
      service: 'medisina-api',
      supabase: supabase ? 'configured' : 'not_configured',
      time: new Date().toISOString(),
    })
  );
