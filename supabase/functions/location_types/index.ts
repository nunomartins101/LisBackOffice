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
      // GET /location-types (list all) - supports lang param for translations
      if (path === 'location_types' || path === undefined) {
        const searchParams = url.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';
        const lang = (searchParams.get('lang') || 'pt').toLowerCase();
        const sortParam = searchParams.get('sort') || '';
        const offset = (page - 1) * limit;
        
        // Base query for location_types
        let baseQuery = supabase
          .from('location_types')
          .select('id', { count: 'exact' });

        // Sorting support
        let orderCol = 'id';
        let ascending = false;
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

        // Fetch translations for requested lang
        const { data: trLang, error: trLangErr } = await supabase
          .from('location_types_translations')
          .select('location_type_id, name, language_id, languages!inner(code)')
          .in('location_type_id', ids)
          .eq('languages.code', lang);
        if (trLangErr) throw trLangErr;

        // Fallback to 'pt' when missing
        const fallbackLang = 'pt';
        let trFallback: any[] = [];
        const missingIds = ids.filter((id: string) => !(trLang || []).some((t: any) => t.location_type_id === id));
        if (missingIds.length > 0) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('location_types_translations')
            .select('location_type_id, name, language_id, languages!inner(code)')
            .in('location_type_id', missingIds)
            .eq('languages.code', fallbackLang);
          if (trPtErr) throw trPtErr;
          trFallback = trPt || [];
        }

        const trMap = new Map<string, any>();
        (trLang || []).forEach((t: any) => trMap.set(t.location_type_id, t));
        trFallback.forEach((t: any) => { if (!trMap.has(t.location_type_id)) trMap.set(t.location_type_id, t); });

        // Optional search filter applied on translations map
        const filteredIds = search
          ? ids.filter((id: string) => {
              const t = trMap.get(id);
              const n = (t?.name || '').toLowerCase();
              const s = search.toLowerCase();
              return n.includes(s);
            })
          : ids;

        const normalized = baseRows
          .filter((r: any) => filteredIds.includes(r.id))
          .map((row: any) => {
            const t = trMap.get(row.id);
            return {
              id: row.id,
              name: t?.name || ''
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

      if (path && path !== 'location_types') {
        // GET /location-types/:id (with lang)
        const id = path;
        const lang = (url.searchParams.get('lang') || 'pt').toLowerCase();
        const { data: base, error: baseErr } = await supabase
          .from('location_types')
          .select('id')
          .eq('id', id)
          .single();
        if (baseErr) throw baseErr;

        // First try requested lang
        let { data: tr, error: trErr } = await supabase
          .from('location_types_translations')
          .select('location_type_id, name, languages!inner(code)')
          .eq('location_type_id', id)
          .eq('languages.code', lang)
          .single();
        if (trErr && trErr.code !== 'PGRST116') throw trErr;
        if (!tr) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('location_types_translations')
            .select('location_type_id, name, languages!inner(code)')
            .eq('location_type_id', id)
            .eq('languages.code', 'pt')
            .single();
          if (trPtErr && trPtErr.code !== 'PGRST116') throw trPtErr;
          tr = trPt || null;
        }

        const normalized = {
          id: base.id,
          name: tr?.name || ''
        };
        return new Response(JSON.stringify(normalized), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } else if (method === 'POST') {
      // POST /location-types (create base + translation)
      const body = await req.json();
      console.log('🚀 EdgeLocationTypes: Received POST body:', body);
      const lang = (body.lang || 'pt').toLowerCase();

      // Insert base location_type
      const baseInsert = {};
      const { data: base, error: baseErr } = await supabase
        .from('location_types')
        .insert([baseInsert])
        .select('id')
        .single();
      if (baseErr) throw baseErr;

      // Resolve language_id from languages table by code
      const { data: langRow, error: langErr } = await supabase
        .from('languages')
        .select('id, code')
        .eq('code', lang)
        .single();
      if (langErr) throw langErr;

      // Insert translation row
      const trInsert = {
        location_type_id: base.id,
        language_id: langRow.id,
        name: body.name
      };
      const { error: trErr } = await supabase
        .from('location_types_translations')
        .insert([trInsert]);
      if (trErr) throw trErr;

      const response = {
        id: base.id,
        name: body.name
      };

      return new Response(JSON.stringify(response), {
        status: 201,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'PUT') {
      // PUT /location-types/:id (update base and/or translation for lang)
      const id = path;
      const body = await req.json();
      console.log('🚀 EdgeLocationTypes: Received PUT body:', body);
      const lang = (body.lang || 'pt').toLowerCase();

      // Resolve language_id
      const { data: langRow, error: langErr } = await supabase
        .from('languages')
        .select('id, code')
        .eq('code', lang)
        .single();
      if (langErr) throw langErr;

      // Upsert translation row
      const trUpdate: Record<string, any> = {};
      if (body.name !== undefined) trUpdate.name = body.name;

      if (Object.keys(trUpdate).length > 0) {
        // Try update; if not exists, insert
        const { data: existingTr, error: getTrErr } = await supabase
          .from('location_types_translations')
          .select('location_type_id, language_id')
          .eq('location_type_id', id)
          .eq('language_id', langRow.id)
          .single();
        if (getTrErr && getTrErr.code !== 'PGRST116') throw getTrErr;

        if (existingTr) {
          const { error: upTrErr } = await supabase
            .from('location_types_translations')
            .update(trUpdate)
            .eq('location_type_id', id)
            .eq('language_id', langRow.id);
          if (upTrErr) throw upTrErr;
        } else {
          const { error: insTrErr } = await supabase
            .from('location_types_translations')
            .insert([{ location_type_id: id, language_id: langRow.id, ...trUpdate }]);
          if (insTrErr) throw insTrErr;
        }
      }

      // Return normalized row
      const { data: joined, error: joinErr } = await supabase
        .from('location_types')
        .select(`
          id,
          tr:location_types_translations!inner(location_type_id, language_id, name)
        `)
        .eq('id', id)
        .eq('tr.language_id', langRow.id)
        .single();
      if (joinErr) throw joinErr;
      const normalized = {
        id: joined.id,
        name: joined.tr?.name || ''
      };

      return new Response(JSON.stringify(normalized), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'DELETE') {
      // DELETE /location-types/:id
      const id = path;

      // Guard: allow delete if only referenced in translations; block if used by other entities
      const { count: locCount, error: locErr } = await supabase
        .from('locations')
        .select('*', { count: 'exact', head: true })
        .eq('type_id', id);
      if (locErr) throw locErr;

      if ((locCount || 0) > 0) {
        return new Response(JSON.stringify({
          success: false,
          code: 'LOCATION_TYPE_IN_USE',
          message: 'Cannot delete location type: it is referenced by other records.'
        }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      // Proceed with delete; translations will cascade
      const { error } = await supabase.from('location_types').delete().eq('id', id);
      if (error) throw error;
      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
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
    console.error('Error in location-types function:', error);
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
