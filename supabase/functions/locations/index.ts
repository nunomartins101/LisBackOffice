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
    // Create Supabase client (service role) and derive URL if needed
    let supabaseUrl = Deno.env.get('SUPABASE_URL');
    if (!supabaseUrl) {
      const reqUrl = new URL(req.url);
      const host = reqUrl.host.replace('.functions.', '.');
      supabaseUrl = `${reqUrl.protocol}//${host}`;
    }
    const serviceKey = Deno.env.get('SERVICE_ROLE_KEY') || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(supabaseUrl, serviceKey);
    
    const url = new URL(req.url);
    const path = url.pathname.split('/').pop(); // last path segment
    const method = req.method;
    
    // Handle different endpoints
    if (method === 'GET') {
      // GET /locations/stats → { total, active }
      if (path === 'stats') {
        const { count: total, error: totalErr } = await supabase
          .from('locations')
          .select('*', { count: 'exact', head: true });
        if (totalErr) throw totalErr;

        const { count: active, error: activeErr } = await supabase
          .from('locations')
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

      // GET /locations (list all) - multilingual with fallback
      if (path === 'locations' || path === undefined) {
        const searchParams = url.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = (searchParams.get('search') || '').toLowerCase();
        const is_active = searchParams.get('is_active');
        const lang = (searchParams.get('lang') || 'pt').toLowerCase();
        const sortParam = searchParams.get('sort') || '';
        const offset = (page - 1) * limit;

        // Base query for locations
        let baseQuery = supabase
          .from('locations')
          .select('id, latitude, longitude, radius, is_active, is_free, icon, color, type_id', { count: 'exact' });

        if (is_active !== null && is_active !== '') {
          baseQuery = baseQuery.eq('is_active', is_active === 'true');
        }

        // Sorting support on base columns
        let orderCol: string = 'id';
        let ascending = false;
        if (sortParam) {
          const [col, dir] = sortParam.split(':');
          if (col) orderCol = col;
          if (dir) ascending = dir.toLowerCase() !== 'desc';
        }
        baseQuery = baseQuery.order(orderCol as any, { ascending });
        baseQuery = baseQuery.range(offset, offset + limit - 1);

        const { data: baseRows, error: baseErr, count } = await baseQuery;
        if (baseErr) throw baseErr;
        const ids = (baseRows || []).map((r: any) => r.id);

        if (ids.length === 0) {
          const response = { data: [], total: count || 0, page, limit, totalPages: Math.ceil((count || 0) / limit) };
          return new Response(JSON.stringify(response), { headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }

        // Get type names for locations that have type_id
        const typeIds = (baseRows || []).filter((r: any) => r.type_id).map((r: any) => r.type_id);
        let typeNamesMap = new Map<string, string>();
        if (typeIds.length > 0) {
          // Get type names for requested language
          const { data: typeNames, error: typeNamesErr } = await supabase
            .from('location_types_translations')
            .select('location_type_id, name, language_id, languages!inner(code)')
            .in('location_type_id', typeIds)
            .eq('languages.code', lang);
          if (typeNamesErr) throw typeNamesErr;

          // Fallback to pt if missing
          const missingTypeIds = typeIds.filter((id: string) => !(typeNames || []).some((t: any) => t.location_type_id === id));
          let typeNamesFallback: any[] = [];
          if (missingTypeIds.length > 0) {
            const { data: typeNamesPt, error: typeNamesPtErr } = await supabase
              .from('location_types_translations')
              .select('location_type_id, name, language_id, languages!inner(code)')
              .in('location_type_id', missingTypeIds)
              .eq('languages.code', 'pt');
            if (typeNamesPtErr) throw typeNamesPtErr;
            typeNamesFallback = typeNamesPt || [];
          }

          (typeNames || []).forEach((t: any) => typeNamesMap.set(t.location_type_id, t.name));
          typeNamesFallback.forEach((t: any) => { if (!typeNamesMap.has(t.location_type_id)) typeNamesMap.set(t.location_type_id, t.name); });
        }

        // Fetch translations for requested lang
        const { data: trLang, error: trLangErr } = await supabase
          .from('location_translations')
          .select('location_id, name, description, address, city, country, language_id, languages!inner(code)')
          .in('location_id', ids)
          .eq('languages.code', lang);
        if (trLangErr) throw trLangErr;

        // Fallback to pt
        const missingIds = ids.filter((id: string) => !(trLang || []).some((t: any) => t.location_id === id));
        let trFallback: any[] = [];
        if (missingIds.length > 0) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('location_translations')
            .select('location_id, name, description, address, city, country, language_id, languages!inner(code)')
            .in('location_id', missingIds)
            .eq('languages.code', 'pt');
          if (trPtErr) throw trPtErr;
          trFallback = trPt || [];
        }

        const trMap = new Map<string, any>();
        (trLang || []).forEach((t: any) => trMap.set(t.location_id, t));
        trFallback.forEach((t: any) => { if (!trMap.has(t.location_id)) trMap.set(t.location_id, t); });

        // Optional search filter on translations
        const filteredIds = search
          ? ids.filter((id: string) => {
              const t = trMap.get(id);
              const n = (t?.name || '').toLowerCase();
              const d = (t?.description || '').toLowerCase();
              const a = (t?.address || '').toLowerCase();
              const c = (t?.city || '').toLowerCase();
              const co = (t?.country || '').toLowerCase();
              return n.includes(search) || d.includes(search) || a.includes(search) || c.includes(search) || co.includes(search);
            })
          : ids;

        const normalized = (baseRows || [])
          .filter((r: any) => filteredIds.includes(r.id))
          .map((row: any) => {
            const t = trMap.get(row.id);
            const typeName = row.type_id ? typeNamesMap.get(row.type_id) || '' : '';
            return {
              id: row.id,
              latitude: row.latitude,
              longitude: row.longitude,
              radius: row.radius,
              is_active: row.is_active,
              is_free: row.is_free,
              icon: row.icon,
              color: row.color,
              type_id: row.type_id,
              type_name: typeName,
              name: t?.name || '',
              description: t?.description || '',
              address: t?.address || '',
              city: t?.city || '',
              country: t?.country || ''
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
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      if (path && path !== 'locations') {
        // GET /locations/:id (with lang)
        const id = path;
        const lang = (url.searchParams.get('lang') || 'pt').toLowerCase();
        const { data: base, error: baseErr } = await supabase
          .from('locations')
          .select('id, latitude, longitude, radius, is_active, is_free, icon, color, type_id')
          .eq('id', id)
          .single();
        if (baseErr) throw baseErr;

        // First try requested lang
        let { data: tr, error: trErr } = await supabase
          .from('location_translations')
          .select('location_id, name, description, address, city, country, languages!inner(code)')
          .eq('location_id', id)
          .eq('languages.code', lang)
          .single();
        if (trErr && trErr.code !== 'PGRST116') throw trErr;
        if (!tr) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('location_translations')
            .select('location_id, name, description, address, city, country, languages!inner(code)')
            .eq('location_id', id)
            .eq('languages.code', 'pt')
            .single();
          if (trPtErr && trPtErr.code !== 'PGRST116') throw trPtErr;
          tr = trPt || null;
        }

        // Get type name if type_id exists
        let typeName = '';
        if (base.type_id) {
          const { data: typeTr, error: typeTrErr } = await supabase
            .from('location_types_translations')
            .select('name, language_id, languages!inner(code)')
            .eq('location_type_id', base.type_id)
            .eq('languages.code', lang)
            .single();
          if (typeTrErr && typeTrErr.code !== 'PGRST116') throw typeTrErr;
          if (!typeTr) {
            const { data: typeTrPt, error: typeTrPtErr } = await supabase
              .from('location_types_translations')
              .select('name, language_id, languages!inner(code)')
              .eq('location_type_id', base.type_id)
              .eq('languages.code', 'pt')
              .single();
            if (typeTrPtErr && typeTrPtErr.code !== 'PGRST116') throw typeTrPtErr;
            typeName = typeTrPt?.name || '';
          } else {
            typeName = typeTr.name || '';
          }
        }

        const normalized = {
          id: base.id,
          latitude: base.latitude,
          longitude: base.longitude,
          radius: base.radius,
          is_active: base.is_active,
          is_free: base.is_free,
          icon: base.icon,
          color: base.color,
          type_id: base.type_id,
          type_name: typeName,
          name: tr?.name || '',
          description: tr?.description || '',
          address: tr?.address || '',
          city: tr?.city || '',
          country: tr?.country || ''
        };
        return new Response(JSON.stringify(normalized), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } else if (method === 'POST') {
      // POST /locations (create base + translation)
      const body = await req.json();
      console.log('🚀 EdgeLocations: Received POST body:', body);

      const lang = (body.lang || 'pt').toLowerCase();

      // Insert base location
      const baseInsert: Record<string, any> = {};
      ['latitude','longitude','radius','is_active','is_free','icon','color','type_id'].forEach((k) => {
        if (body[k] !== undefined) baseInsert[k] = body[k];
      });
      const { data: base, error: baseErr } = await supabase
        .from('locations')
        .insert([baseInsert])
        .select('id, latitude, longitude, radius, is_active, is_free, icon, color, type_id')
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
      const trInsert: Record<string, any> = {
        location_id: base.id,
        language_id: langRow.id,
        name: body.name,
      };
      ['description','address','city','country'].forEach((k) => {
        if (body[k] !== undefined) trInsert[k] = body[k];
      });
      const { error: trErr } = await supabase
        .from('location_translations')
        .insert([trInsert]);
      if (trErr) throw trErr;

      const response = {
        id: base.id,
        latitude: base.latitude,
        longitude: base.longitude,
        radius: base.radius,
        is_active: base.is_active,
        is_free: base.is_free,
        icon: base.icon,
        color: base.color,
        type_id: base.type_id,
        name: body.name,
        description: body.description || '',
        address: body.address || '',
        city: body.city || '',
        country: body.country || ''
      };

      return new Response(JSON.stringify(response), {
        status: 201,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'PUT') {
      // PUT /locations/:id (update base and/or translation for lang)
      const id = path;
      const body = await req.json();
      console.log('🚀 EdgeLocations: Received PUT body:', body);

      const lang = (body.lang || 'pt').toLowerCase();

      // Update base fields if provided
      const baseUpdate: Record<string, any> = {};
      ['latitude','longitude','radius','is_active','is_free','icon','color','type_id'].forEach((k) => {
        if (body[k] !== undefined) baseUpdate[k] = body[k];
      });
      if (Object.keys(baseUpdate).length > 0) {
        const { error: upErr } = await supabase
          .from('locations')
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
      ['name','description','address','city','country'].forEach((k) => {
        if (body[k] !== undefined) trUpdate[k] = body[k];
      });
      if (Object.keys(trUpdate).length > 0) {
        const { data: existingTr, error: getTrErr } = await supabase
          .from('location_translations')
          .select('location_id, language_id')
          .eq('location_id', id)
          .eq('language_id', langRow.id)
          .single();
        if (getTrErr && getTrErr.code !== 'PGRST116') throw getTrErr;

        if (existingTr) {
          const { error: upTrErr } = await supabase
            .from('location_translations')
            .update(trUpdate)
            .eq('location_id', id)
            .eq('language_id', langRow.id);
          if (upTrErr) throw upTrErr;
        } else {
          const { error: insTrErr } = await supabase
            .from('location_translations')
            .insert([{ location_id: id, language_id: langRow.id, ...trUpdate }]);
          if (insTrErr) throw insTrErr;
        }
      }

      // Return normalized row filtered by lang
      const { data: base, error: baseErr } = await supabase
        .from('locations')
        .select('id, latitude, longitude, radius, is_active, is_free, icon, color, type_id')
        .eq('id', id)
        .single();
      if (baseErr) throw baseErr;
      const { data: tr, error: trErr } = await supabase
        .from('location_translations')
        .select('name, description, address, city, country, language_id')
        .eq('location_id', id)
        .eq('language_id', langRow.id)
        .single();
      if (trErr && trErr.code !== 'PGRST116') throw trErr;

      const normalized = {
        id: base.id,
        latitude: base.latitude,
        longitude: base.longitude,
        radius: base.radius,
        is_active: base.is_active,
        is_free: base.is_free,
        icon: base.icon,
        color: base.color,
        type_id: base.type_id,
        name: tr?.name || '',
        description: tr?.description || '',
        address: tr?.address || '',
        city: tr?.city || '',
        country: tr?.country || ''
      };

      return new Response(JSON.stringify(normalized), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'DELETE') {
      // DELETE /locations/:id
      const id = path;
      const { error } = await supabase.from('locations').delete().eq('id', id);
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
    console.error('Error in locations function:', error);
    return new Response(JSON.stringify({
      error: 'Internal server error',
      details: error.message
    }), {
      status: 500,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });
  }
});
