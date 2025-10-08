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
    // Prefer env SUPABASE_URL, otherwise derive from request URL host
    let supabaseUrl = Deno.env.get('SUPABASE_URL');
    if (!supabaseUrl) {
      const reqUrl = new URL(req.url);
      // req.url is something like https://<ref>.functions.supabase.co/categories
      // Project base URL is https://<ref>.supabase.co
      const host = reqUrl.host.replace('.functions.', '.');
      supabaseUrl = `${reqUrl.protocol}//${host}`;
    }
    const serviceKey = Deno.env.get('SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(supabaseUrl, serviceKey);
    
    const url = new URL(req.url);
    const path = url.pathname.split('/').pop(); // last path segment
    const method = req.method;
    
    // Handle different endpoints (now multi-language aware via categories_translations)
    if (method === 'GET') {
      // GET /categories/stats → { total, active }
      if (path === 'stats') {
        const { count: total, error: totalErr } = await supabase
          .from('categories')
          .select('*', { count: 'exact', head: true });
        if (totalErr) throw totalErr;

        const { count: active, error: activeErr } = await supabase
          .from('categories')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);
        if (activeErr) throw activeErr;

        return new Response(JSON.stringify({
          total: total || 0,
          active: active || 0
        }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      // GET /categories/popular → popular categories
      if (path === 'popular') {
        const searchParams = url.searchParams;
        const limit = parseInt(searchParams.get('limit') || '5');
        
        const { data, error } = await supabase
          .from('categories')
          .select('*')
          .eq('is_active', true)
          .order('created_at', { ascending: false })
          .limit(limit);
        
        if (error) throw error;
        
        return new Response(JSON.stringify(data || []), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      // GET /categories (list all) - supports lang param, robust to missing translations
      if (path === 'categories' || path === undefined) {
        const searchParams = url.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';
        const is_active = searchParams.get('is_active');
        const lang = (searchParams.get('lang') || 'pt').toLowerCase();
        const sortParam = searchParams.get('sort') || '';
        const offset = (page - 1) * limit;
        
        // Base query for categories (no inner join to avoid filtering out rows)
        let baseQuery = supabase
          .from('categories')
          .select('id, icon, color, is_active', { count: 'exact' });

        if (is_active !== null && is_active !== '') {
          baseQuery = baseQuery.eq('is_active', is_active === 'true');
        }

        // Sorting support on base columns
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

        // If nothing to translate, return empty payload quickly
        if (ids.length === 0) {
          const response = { data: [], total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) };
          return new Response(JSON.stringify(response), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        // Fetch translations for requested lang
        const { data: trLang, error: trLangErr } = await supabase
          .from('categories_translations')
          .select('category_id, name, description, language_id, languages!inner(code)')
          .in('category_id', ids)
          .eq('languages.code', lang);
        if (trLangErr) throw trLangErr;

        // Fallback to 'pt' when missing
        const fallbackLang = 'pt';
        let trFallback: any[] = [];
        const missingIds = ids.filter((id: string) => !(trLang || []).some((t: any) => t.category_id === id));
        if (missingIds.length > 0) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('categories_translations')
            .select('category_id, name, description, language_id, languages!inner(code)')
            .in('category_id', missingIds)
            .eq('languages.code', fallbackLang);
          if (trPtErr) throw trPtErr;
          trFallback = trPt || [];
        }

        const trMap = new Map<string, any>();
        (trLang || []).forEach((t: any) => trMap.set(t.category_id, t));
        trFallback.forEach((t: any) => { if (!trMap.has(t.category_id)) trMap.set(t.category_id, t); });

        // Optional search filter applied on translations map
        const filteredIds = search
          ? ids.filter((id: string) => {
              const t = trMap.get(id);
              const n = (t?.name || '').toLowerCase();
              const d = (t?.description || '').toLowerCase();
              const s = search.toLowerCase();
              return n.includes(s) || d.includes(s);
            })
          : ids;

        const normalized = baseRows
          .filter((r: any) => filteredIds.includes(r.id))
          .map((row: any) => {
            const t = trMap.get(row.id);
            return {
              id: row.id,
              name: t?.name || '',
              description: t?.description || '',
              icon: row.icon,
              color: row.color,
              is_active: row.is_active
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

      if (path && path !== 'categories') {
        // GET /categories/:id (with lang)
        const id = path;
        const lang = (url.searchParams.get('lang') || 'pt').toLowerCase();
        const { data: base, error: baseErr } = await supabase
          .from('categories')
          .select('id, icon, color, is_active')
          .eq('id', id)
          .single();
        if (baseErr) throw baseErr;

        // First try requested lang
        let { data: tr, error: trErr } = await supabase
          .from('categories_translations')
          .select('category_id, name, description, languages!inner(code)')
          .eq('category_id', id)
          .eq('languages.code', lang)
          .single();
        if (trErr && trErr.code !== 'PGRST116') throw trErr;
        if (!tr) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('categories_translations')
            .select('category_id, name, description, languages!inner(code)')
            .eq('category_id', id)
            .eq('languages.code', 'pt')
            .single();
          if (trPtErr && trPtErr.code !== 'PGRST116') throw trPtErr;
          tr = trPt || null;
        }

        const normalized = {
          id: base.id,
          name: tr?.name || '',
          description: tr?.description || '',
          icon: base.icon,
          color: base.color,
          is_active: base.is_active
        };
        return new Response(JSON.stringify(normalized), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } else if (method === 'POST') {
      // POST /categories (create base + translation)
      const body = await req.json();
      console.log('🚀 EdgeCategories: Received POST body:', body);
      const lang = (body.lang || 'pt').toLowerCase();

      // Insert base category
      const baseInsert = {
        icon: body.icon,
        color: body.color,
        is_active: body.is_active !== undefined ? body.is_active : true
      };
      const { data: base, error: baseErr } = await supabase
        .from('categories')
        .insert([baseInsert])
        .select('id, icon, color, is_active')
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
        category_id: base.id,
        language_id: langRow.id,
        name: body.name,
        description: body.description || null
      };
      const { error: trErr } = await supabase
        .from('categories_translations')
        .insert([trInsert]);
      if (trErr) throw trErr;

      const response = {
        id: base.id,
        name: body.name,
        description: body.description || '',
        icon: base.icon,
        color: base.color,
        is_active: base.is_active
      };

      return new Response(JSON.stringify(response), {
        status: 201,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'PUT') {
      // PUT /categories/:id (update base and/or translation for lang)
      const id = path;
      const body = await req.json();
      console.log('🚀 EdgeCategories: Received PUT body:', body);
      const lang = (body.lang || 'pt').toLowerCase();

      // Update base fields if provided
      const baseUpdate: Record<string, any> = {};
      ['icon', 'color', 'is_active'].forEach((k) => {
        if (body[k] !== undefined) baseUpdate[k] = body[k];
      });
      if (Object.keys(baseUpdate).length > 0) {
        const { error: upErr } = await supabase
          .from('categories')
          .update(baseUpdate)
          .eq('id', id);
        if (upErr) throw upErr;
      }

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
      if (body.description !== undefined) trUpdate.description = body.description;

      if (Object.keys(trUpdate).length > 0) {
        // Try update; if not exists, insert
        const { data: existingTr, error: getTrErr } = await supabase
          .from('categories_translations')
          .select('category_id, language_id')
          .eq('category_id', id)
          .eq('language_id', langRow.id)
          .single();
        if (getTrErr && getTrErr.code !== 'PGRST116') throw getTrErr; // not found is fine

        if (existingTr) {
          const { error: upTrErr } = await supabase
            .from('categories_translations')
            .update(trUpdate)
            .eq('category_id', id)
            .eq('language_id', langRow.id);
          if (upTrErr) throw upTrErr;
        } else {
          const { error: insTrErr } = await supabase
            .from('categories_translations')
            .insert([{ category_id: id, language_id: langRow.id, ...trUpdate }]);
          if (insTrErr) throw insTrErr;
        }
      }

      // Return normalized row (filter by language_id to avoid alias path issues)
      const { data: joined, error: joinErr } = await supabase
        .from('categories')
        .select(`
          id, icon, color, is_active,
          tr:categories_translations!inner(category_id, language_id, name, description)
        `)
        .eq('id', id)
        .eq('tr.language_id', langRow.id)
        .single();
      if (joinErr) throw joinErr;
      const normalized = {
        id: joined.id,
        name: joined.tr?.name || '',
        description: joined.tr?.description || '',
        icon: joined.icon,
        color: joined.color,
        is_active: joined.is_active
      };

      return new Response(JSON.stringify(normalized), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'DELETE') {
      // DELETE /categories/:id
      const id = path;
      // Delete base cascades to translations via FK ON DELETE CASCADE
      const { error } = await supabase.from('categories').delete().eq('id', id);
      if (error) throw error;
      return new Response(JSON.stringify({
        success: true
      }), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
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
    console.error('Error in categories function:', error);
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
