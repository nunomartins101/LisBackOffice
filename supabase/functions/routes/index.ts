import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400'
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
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
      // GET /routes (list with translations)
      if (path === 'routes' || path === undefined) {
        const page = parseInt(url.searchParams.get('page') || '1');
        const limit = parseInt(url.searchParams.get('limit') || '20');
        const search = (url.searchParams.get('search') || '').toLowerCase();
        const lang = (url.searchParams.get('lang') || 'pt').toLowerCase();
        const is_active = url.searchParams.get('is_active');
        const sortParam = url.searchParams.get('sort') || '';
        const offset = (page - 1) * limit;

        let baseQuery = supabase
          .from('routes')
          .select('id, is_active, is_free, image_url', { count: 'exact' });

        if (is_active !== null && is_active !== '') {
          baseQuery = baseQuery.eq('is_active', is_active === 'true');
        }

        let orderCol: string = 'id';
        let ascending = false;
        if (sortParam) {
          const [col, dir] = sortParam.split(':');
          if (col) orderCol = col;
          if (dir) ascending = dir.toLowerCase() !== 'desc';
        }
        baseQuery = baseQuery.order(orderCol as any, { ascending }).range(offset, offset + limit - 1);

        const { data: baseRows, error: baseErr, count } = await baseQuery;
        if (baseErr) throw baseErr;
        const ids = (baseRows || []).map((r: any) => r.id);

        if (ids.length === 0) {
          return new Response(JSON.stringify({ data: [], total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        // Resolve language ids first to avoid join errors
        const { data: langRow } = await supabase
          .from('languages')
          .select('id, code')
          .eq('code', lang)
          .single();
        const { data: ptRow } = await supabase
          .from('languages')
          .select('id, code')
          .eq('code', 'pt')
          .single();

        const langId = langRow?.id;
        const ptId = ptRow?.id;

        // translations
        let trLang: any[] = []
        if (langId) {
          const { data: tr1, error: tr1Err } = await supabase
            .from('routes_translations')
            .select('route_id, name, description, content_url, language_id')
            .in('route_id', ids)
            .eq('language_id', langId);
          trLang = tr1Err ? [] : (tr1 || [])
        }

        const missingIds = ids.filter((id: string) => !(trLang || []).some((t: any) => t.route_id === id));
        let trFallback: any[] = [];
        if (missingIds.length > 0 && ptId) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('routes_translations')
            .select('route_id, name, description, content_url, language_id')
            .in('route_id', missingIds)
            .eq('language_id', ptId);
          trFallback = trPtErr ? [] : (trPt || []);
        }

        const trMap = new Map<string, any>();
        (trLang || []).forEach((t: any) => trMap.set(t.route_id, t));
        trFallback.forEach((t: any) => { if (!trMap.has(t.route_id)) trMap.set(t.route_id, t); });

        // Points + names with safety guards
        const pointsCountMap = new Map<string, number>();
        const routeToStoryIds: Record<string, string[]> = {}
        let storyNamesMap = new Map<string, string>()
        try {
          const { data: points } = await supabase
            .from('route_points')
            .select('route_id, sequence_order, story_id')
            .in('route_id', ids)
            .order('sequence_order', { ascending: true });
          (points || []).forEach((p: any) => {
            pointsCountMap.set(p.route_id, (pointsCountMap.get(p.route_id) || 0) + 1)
            if (!routeToStoryIds[p.route_id]) routeToStoryIds[p.route_id] = []
            routeToStoryIds[p.route_id].push(p.story_id)
          });

          const allStoryIds = Array.from(new Set((points || []).map((p: any) => p.story_id)))
          if (allStoryIds.length > 0) {
            if (langId) {
              const { data: storyNames } = await supabase
                .from('story_translations')
                .select('story_id, title, language_id')
                .in('story_id', allStoryIds)
                .eq('language_id', langId)
              ;(storyNames || []).forEach((s: any) => storyNamesMap.set(s.story_id, s.title))
            }
            const missingStoryIds = allStoryIds.filter((id: any) => !storyNamesMap.has(id))
            if (missingStoryIds.length > 0 && ptId) {
              const { data: storyPt } = await supabase
                .from('story_translations')
                .select('story_id, title, language_id')
                .in('story_id', missingStoryIds)
                .eq('language_id', ptId)
              ;(storyPt || []).forEach((s: any) => { if (!storyNamesMap.has(s.story_id)) storyNamesMap.set(s.story_id, s.title) })
            }
          }
        } catch (e) {
          console.error('routes: failed building stop names', e)
        }

        const filteredIds = search
          ? ids.filter((id: string) => {
              const t = trMap.get(id);
              const name = (t?.name || '').toLowerCase();
              const description = (t?.description || '').toLowerCase();
              const content_url = (t?.content_url || '').toLowerCase();
              return name.includes(search) || description.includes(search) || content_url.includes(search);
            })
          : ids;

        const normalized = (baseRows || [])
          .filter((r: any) => filteredIds.includes(r.id))
          .map((row: any) => {
            const t = trMap.get(row.id);
            const stopNames = (routeToStoryIds[row.id] || []).map((sid) => storyNamesMap.get(sid) || '').filter(Boolean)
            return {
              id: row.id,
              is_active: row.is_active,
              is_free: row.is_free,
              image_url: row.image_url,
              name: t?.name || '',
              description: t?.description || '',
              content_url: t?.content_url || '',
              points_count: pointsCountMap.get(row.id) || 0,
              stop_names: stopNames,
              language: lang
            };
          });

        const response = { data: normalized, total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) };
        return new Response(JSON.stringify(response), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }

      // GET /routes/:id
      if (path && path !== 'routes') {
        const id = path;
        const lang = (url.searchParams.get('lang') || 'pt').toLowerCase();

        const { data: base, error: baseErr } = await supabase
          .from('routes')
          .select('id, is_active, is_free, image_url')
          .eq('id', id)
          .single();
        if (baseErr) throw baseErr;

        let { data: tr, error: trErr } = await supabase
          .from('routes_translations')
          .select('route_id, name, description, content_url, languages!inner(code)')
          .eq('route_id', id)
          .eq('languages.code', lang)
          .single();
        if (trErr && trErr.code !== 'PGRST116') throw trErr;
        if (!tr) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('routes_translations')
            .select('route_id, name, description, content_url, languages!inner(code)')
            .eq('route_id', id)
            .eq('languages.code', 'pt')
            .single();
          if (trPtErr && trPtErr.code !== 'PGRST116') throw trPtErr;
          tr = trPt || null;
        }

        const { data: pts, error: ptsErr } = await supabase
          .from('route_points')
          .select('story_id, sequence_order')
          .eq('route_id', id)
          .order('sequence_order', { ascending: true });
        if (ptsErr) throw ptsErr;

        const normalized = {
          id: base.id,
          is_active: base.is_active,
          is_free: base.is_free,
          image_url: base.image_url,
          name: tr?.name || '',
          description: tr?.description || '',
          content_url: tr?.content_url || '',
          points: pts || [],
          language: lang
        };
        return new Response(JSON.stringify(normalized), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
      }
    } else if (method === 'POST') {
      // POST /routes (create base + translation + points)
      const body = await req.json();
      const lang = (body.lang || 'pt').toLowerCase();

      // Insert base route
      const baseInsert: Record<string, any> = {};
      ['is_active','is_free','image_url'].forEach((k) => { if (body[k] !== undefined) baseInsert[k] = body[k]; });
      const { data: base, error: baseErr } = await supabase
        .from('routes')
        .insert([baseInsert])
        .select('id, is_active, is_free, image_url')
        .single();
      if (baseErr) throw baseErr;

      // Resolve language
      const { data: langRow, error: langErr } = await supabase
        .from('languages')
        .select('id, code')
        .eq('code', lang)
        .single();
      if (langErr) throw langErr;

      // Insert translation
      const trInsert: Record<string, any> = {
        route_id: base.id,
        language_id: langRow.id,
        name: body.name,
      };
      if (body.description !== undefined) trInsert.description = body.description;
      if (body.content_url !== undefined) trInsert.content_url = body.content_url;
      const { error: trInsErr } = await supabase
        .from('routes_translations')
        .insert([trInsert]);
      if (trInsErr) throw trInsErr;

      // Insert points if provided
      if (Array.isArray(body.location_ids) && body.location_ids.length > 0) {
        const pointInserts = body.location_ids.map((storyId: string, idx: number) => ({
          route_id: base.id,
          story_id: storyId,
          sequence_order: idx + 1
        }));
        const { error: ptsInsErr } = await supabase
          .from('route_points')
          .insert(pointInserts);
        if (ptsInsErr) throw ptsInsErr;
      }

      const response = {
        id: base.id,
        is_active: base.is_active,
        is_free: base.is_free,
        image_url: base.image_url,
        name: body.name,
        description: body.description || '',
        content_url: body.content_url || '',
        language: lang
      };
      return new Response(JSON.stringify(response), { status: 201, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    } else if (method === 'PUT') {
      // PUT /routes/:id (update base, translation for lang, and optionally points)
      const id = path;
      const body = await req.json();
      const lang = (body.lang || 'pt').toLowerCase();

      // Update base fields if provided
      const baseUpdate: Record<string, any> = {};
      ['is_active','is_free','image_url'].forEach((k) => { if (body[k] !== undefined) baseUpdate[k] = body[k]; });
      if (Object.keys(baseUpdate).length > 0) {
        const { error: upErr } = await supabase
          .from('routes')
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
      ['name','description','content_url'].forEach((k) => { if (body[k] !== undefined) trUpdate[k] = body[k]; });
      if (Object.keys(trUpdate).length > 0) {
        const { data: existingTr, error: getTrErr } = await supabase
          .from('routes_translations')
          .select('route_id, language_id')
          .eq('route_id', id)
          .eq('language_id', langRow.id)
          .single();
        if (getTrErr && getTrErr.code !== 'PGRST116') throw getTrErr;

        if (existingTr) {
          const { error: upTrErr } = await supabase
            .from('routes_translations')
            .update(trUpdate)
            .eq('route_id', id)
            .eq('language_id', langRow.id);
          if (upTrErr) throw upTrErr;
        } else {
          const { error: insTrErr } = await supabase
            .from('routes_translations')
            .insert([{ route_id: id, language_id: langRow.id, ...trUpdate }]);
          if (insTrErr) throw insTrErr;
        }
      }

      // Update points if provided
      if (body.location_ids !== undefined) {
        const { error: delPtsErr } = await supabase
          .from('route_points')
          .delete()
          .eq('route_id', id);
        if (delPtsErr) throw delPtsErr;

        if (Array.isArray(body.location_ids) && body.location_ids.length > 0) {
          const pointInserts = body.location_ids.map((storyId: string, idx: number) => ({
            route_id: id,
            story_id: storyId,
            sequence_order: idx + 1
          }));
          const { error: ptsInsErr } = await supabase
            .from('route_points')
            .insert(pointInserts);
          if (ptsInsErr) throw ptsInsErr;
        }
      }

      // Return normalized row filtered by lang
      const { data: base, error: baseErr } = await supabase
        .from('routes')
        .select('id, is_active, is_free, image_url')
        .eq('id', id)
        .single();
      if (baseErr) throw baseErr;
      const { data: tr, error: trErr } = await supabase
        .from('routes_translations')
        .select('name, description, content_url, language_id')
        .eq('route_id', id)
        .eq('language_id', langRow.id)
        .single();
      if (trErr && trErr.code !== 'PGRST116') throw trErr;

      const normalized = {
        id: base.id,
        is_active: base.is_active,
        is_free: base.is_free,
        image_url: base.image_url,
        name: tr?.name || '',
        description: tr?.description || '',
        content_url: tr?.content_url || '',
        language: lang
      };

      return new Response(JSON.stringify(normalized), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    } else if (method === 'DELETE') {
      // DELETE /routes/:id
      const id = path;
      const { error } = await supabase.from('routes').delete().eq('id', id);
      if (error) throw error;
      return new Response(JSON.stringify({ success: true }), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    } else {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    }
  } catch (error) {
    console.error('Error in routes function:', error);
    return new Response(JSON.stringify({ error: 'Internal server error', details: (error as any)?.message }), { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
  }
});


