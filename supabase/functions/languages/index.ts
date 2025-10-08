import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400'
};

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      headers: corsHeaders
    });
  }

  try {
    // Create Supabase client with service role key to bypass RLS for server-side operations
    let supabaseUrl = Deno.env.get('SUPABASE_URL');
    if (!supabaseUrl) {
      const reqUrl = new URL(req.url);
      const host = reqUrl.host.replace('.functions.', '.');
      supabaseUrl = `${reqUrl.protocol}//${host}`;
    }
    const serviceKey = Deno.env.get('SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(supabaseUrl, serviceKey);
    
    const url = new URL(req.url);
    const path = url.pathname.split('/').pop();
    const method = req.method;
    
    if (method === 'GET') {
      // GET /languages (list all) - supports lang param for translations
      if (path === 'languages' || path === undefined) {
        const searchParams = url.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';
        const lang = (searchParams.get('lang') || 'pt').toLowerCase();
        const sortParam = searchParams.get('sort') || '';
        const offset = (page - 1) * limit;
        
        // Base query for languages
        let baseQuery = supabase
          .from('languages')
          .select('id, code, icon', { count: 'exact' });

        // Sorting support
        let orderCol = 'code';
        let ascending = true;
        if (sortParam) {
          const [col, dir] = sortParam.split(':');
          if (col) orderCol = col;
          if (dir) ascending = dir.toLowerCase() !== 'desc';
        }
        baseQuery = baseQuery.order(orderCol as any, { ascending });

        // Pagination
        baseQuery = baseQuery.range(offset, offset + limit - 1);

        const { data: baseRows, error: baseErr, count } = await baseQuery;
        if (baseErr) throw baseErr;

        const ids = (baseRows || []).map((r: any) => r.id);

        if (ids.length === 0) {
          const response = { data: [], total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) };
          return new Response(JSON.stringify(response), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        // First, get the target language ID for the requested language
        const { data: targetLang, error: targetLangErr } = await supabase
          .from('languages')
          .select('id')
          .eq('code', lang)
          .single();
        if (targetLangErr && targetLangErr.code !== 'PGRST116') throw targetLangErr;
        
        // If no target language found, return empty result
        if (!targetLang) {
          const response = { data: [], total: 0, page, limit, totalPages: 0 };
          return new Response(JSON.stringify(response), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        // Fetch translations for requested lang
        const { data: trLang, error: trLangErr } = await supabase
          .from('languages_translations')
          .select('language_id, name, target_language_id')
          .in('language_id', ids)
          .eq('target_language_id', targetLang.id);
        if (trLangErr) throw trLangErr;

        // Fallback to 'pt' when missing
        const fallbackLang = 'pt';
        let trFallback: any[] = [];
        const missingIds = ids.filter((id: string) => !(trLang || []).some((t: any) => t.language_id === id));
        if (missingIds.length > 0) {
          const { data: ptLang, error: ptLangErr } = await supabase
            .from('languages')
            .select('id')
            .eq('code', fallbackLang)
            .single();
          if (ptLangErr && ptLangErr.code !== 'PGRST116') throw ptLangErr;
          
          // If no Portuguese language found, skip fallback
          if (!ptLang) {
            // Continue without fallback translations
          } else {

            const { data: trPt, error: trPtErr } = await supabase
              .from('languages_translations')
              .select('language_id, name, target_language_id')
              .in('language_id', missingIds)
              .eq('target_language_id', ptLang.id);
            if (trPtErr) throw trPtErr;
            trFallback = trPt || [];
          }
        }

        const trMap = new Map<string, any>();
        (trLang || []).forEach((t: any) => trMap.set(t.language_id, t));
        trFallback.forEach((t: any) => { if (!trMap.has(t.language_id)) trMap.set(t.language_id, t); });

        // Optional search filter applied on translations map
        const filteredIds = search
          ? ids.filter((id: string) => {
              const t = trMap.get(id);
              const n = (t?.name || '').toLowerCase();
              const c = (baseRows.find(r => r.id === id)?.code || '').toLowerCase();
              const s = search.toLowerCase();
              return n.includes(s) || c.includes(s);
            })
          : ids;

        const normalized = baseRows
          .filter((r: any) => filteredIds.includes(r.id))
          .map((row: any) => {
            const t = trMap.get(row.id);
            return {
              id: row.id,
              code: row.code,
              name: t?.name || row.code,
              icon: row.icon
            };
          });

        const response = {
          data: normalized,
          total: count || 0,
          page,
          limit,
          totalPages: Math.ceil((count || 0) / limit)
        };

        return new Response(JSON.stringify(response), {
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      if (path && path !== 'languages') {
        // GET /languages/:id (with lang)
        const id = path;
        const lang = (url.searchParams.get('lang') || 'pt').toLowerCase();
        const { data: base, error: baseErr } = await supabase
          .from('languages')
          .select('id, code, icon')
          .eq('id', id)
          .single();
        if (baseErr) throw baseErr;

        // First, get the target language ID for the requested language
        const { data: targetLang, error: targetLangErr } = await supabase
          .from('languages')
          .select('id')
          .eq('code', lang)
          .single();
        if (targetLangErr) throw targetLangErr;

        // First try requested lang
        let { data: tr, error: trErr } = await supabase
          .from('languages_translations')
          .select('language_id, name, target_language_id')
          .eq('language_id', id)
          .eq('target_language_id', targetLang.id)
          .single();
        if (trErr && trErr.code !== 'PGRST116') throw trErr;
        if (!tr) {
          const { data: ptLang, error: ptLangErr } = await supabase
            .from('languages')
            .select('id')
            .eq('code', 'pt')
            .single();
          if (ptLangErr) throw ptLangErr;

          const { data: trPt, error: trPtErr } = await supabase
            .from('languages_translations')
            .select('language_id, name, target_language_id')
            .eq('language_id', id)
            .eq('target_language_id', ptLang.id)
            .single();
          if (trPtErr && trPtErr.code !== 'PGRST116') throw trPtErr;
          tr = trPt || null;
        }

        const normalized = {
          id: base.id,
          code: base.code,
          name: tr?.name || base.code,
          icon: base.icon
        };
        return new Response(JSON.stringify(normalized), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } else if (method === 'POST') {
      // POST /languages (create base + translation)
      const body = await req.json();
      console.log('🚀 EdgeLanguages: Received POST body:', body);
      const lang = (body.lang || 'pt').toLowerCase();

      // Insert base language
      const baseInsert = {
        code: body.code,
        icon: body.icon || null
      };
      const { data: base, error: baseErr } = await supabase
        .from('languages')
        .insert([baseInsert])
        .select('id, code, icon')
        .single();
      if (baseErr) throw baseErr;

      // Resolve target_language_id from languages table by code
      const { data: targetLangRow, error: targetLangErr } = await supabase
        .from('languages')
        .select('id, code')
        .eq('code', lang)
        .single();
      if (targetLangErr) throw targetLangErr;

      // Insert translation row
      const trInsert = {
        language_id: base.id,
        target_language_id: targetLangRow.id,
        name: body.name || body.code
      };
      const { error: trErr } = await supabase
        .from('languages_translations')
        .insert([trInsert]);
      if (trErr) throw trErr;

      const response = {
        id: base.id,
        code: base.code,
        name: body.name || body.code,
        icon: base.icon
      };

      return new Response(JSON.stringify(response), {
        status: 201,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'PUT') {
      // PUT /languages/:id (update base and/or translation for lang)
      const id = path;
      const body = await req.json();
      console.log('🚀 EdgeLanguages: Received PUT body:', body);
      const lang = (body.lang || 'pt').toLowerCase();

      // Update base fields if provided
      const baseUpdate: Record<string, any> = {};
      ['code', 'icon'].forEach((k) => {
        if (body[k] !== undefined) baseUpdate[k] = body[k];
      });
      if (Object.keys(baseUpdate).length > 0) {
        const { error: upErr } = await supabase
          .from('languages')
          .update(baseUpdate)
          .eq('id', id);
        if (upErr) throw upErr;
      }

      // Resolve target_language_id
      const { data: targetLangRow, error: targetLangErr } = await supabase
        .from('languages')
        .select('id, code')
        .eq('code', lang)
        .single();
      if (targetLangErr) throw targetLangErr;

      // Upsert translation row
      const trUpdate: Record<string, any> = {};
      if (body.name !== undefined) trUpdate.name = body.name;

      if (Object.keys(trUpdate).length > 0) {
        // Try update; if not exists, insert
        const { data: existingTr, error: getTrErr } = await supabase
          .from('languages_translations')
          .select('language_id, target_language_id')
          .eq('language_id', id)
          .eq('target_language_id', targetLangRow.id)
          .single();
        if (getTrErr && getTrErr.code !== 'PGRST116') throw getTrErr;

        if (existingTr) {
          const { error: upTrErr } = await supabase
            .from('languages_translations')
            .update(trUpdate)
            .eq('language_id', id)
            .eq('target_language_id', targetLangRow.id);
          if (upTrErr) throw upTrErr;
        } else {
          const { error: insTrErr } = await supabase
            .from('languages_translations')
            .insert([{ language_id: id, target_language_id: targetLangRow.id, ...trUpdate }]);
          if (insTrErr) throw insTrErr;
        }
      }

      // Return normalized row
      const { data: joined, error: joinErr } = await supabase
        .from('languages')
        .select(`
          id, code, icon,
          tr:languages_translations!inner(language_id, target_language_id, name)
        `)
        .eq('id', id)
        .eq('tr.target_language_id', targetLangRow.id)
        .single();
      if (joinErr) throw joinErr;
      const normalized = {
        id: joined.id,
        code: joined.code,
        name: joined.tr?.name || joined.code,
        icon: joined.icon
      };

      return new Response(JSON.stringify(normalized), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'DELETE') {
      // DELETE /languages/:id
      const id = path;

      // Guard: do not allow deletion if language is referenced by other entities
      // Note: references in languages_translations are allowed (they cascade)
      const checks = [
        supabase.from('story_languages').select('language_id', { count: 'exact', head: true }).eq('language_id', id),
        supabase.from('location_types_translations').select('language_id', { count: 'exact', head: true }).eq('language_id', id),
        supabase.from('tags_translations').select('language_id', { count: 'exact', head: true }).eq('language_id', id),
        supabase.from('categories_translations').select('language_id', { count: 'exact', head: true }).eq('language_id', id),
        supabase.from('location_translations').select('language_id', { count: 'exact', head: true }).eq('language_id', id),
        supabase.from('story_translations').select('language_id', { count: 'exact', head: true }).eq('language_id', id),
        supabase.from('routes_translations').select('language_id', { count: 'exact', head: true }).eq('language_id', id)
      ];

      let inUseTotal = 0;
      for (const p of checks) {
        const { count, error: countErr } = await p;
        if (countErr) throw countErr;
        inUseTotal += count || 0;
        if (inUseTotal > 0) break;
      }

      if (inUseTotal > 0) {
        return new Response(JSON.stringify({
          success: false,
          code: 'LANGUAGE_IN_USE',
          message: 'Cannot delete language: it is referenced by other records.'
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Proceed with delete when not referenced
      const { error } = await supabase.from('languages').delete().eq('id', id);
      if (error) throw error;
      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    } else {
      return new Response(JSON.stringify({
        error: 'Method not allowed'
      }), {
        status: 405,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }
  } catch (error) {
    console.error('Error in languages function:', error);
    const err: any = error || {};
    const body = {
      error: 'Internal server error',
      code: err.code || null,
      message: err.message || null,
      details: err.details || null,
      hint: err.hint || null
    };
    return new Response(JSON.stringify(body), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
});
