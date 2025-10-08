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
      // GET /stories/stats → { total, published, draft, archived }
      if (path === 'stats') {
        const { count: total, error: totalErr } = await supabase
          .from('stories')
          .select('*', { count: 'exact', head: true });
        if (totalErr) throw totalErr;

        const { count: published, error: pubErr } = await supabase
          .from('stories')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'published');
        if (pubErr) throw pubErr;

        const { count: draft, error: draftErr } = await supabase
          .from('stories')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'draft');
        if (draftErr) throw draftErr;

        const { count: archived, error: archErr } = await supabase
          .from('stories')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'archived');
        if (archErr) throw archErr;

        return new Response(JSON.stringify({
          total: total || 0,
          published: published || 0,
          draft: draft || 0,
          archived: archived || 0
        }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      // GET /stories (list all) - multilingual with fallback
      if (path === 'stories' || path === undefined) {
        const searchParams = url.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = (searchParams.get('search') || '').toLowerCase();
        const status = searchParams.get('status') || '';
        const is_published = searchParams.get('is_published');
        const category_id = searchParams.get('category_id') || '';
        const location_id = searchParams.get('location_id') || '';
        const lang = (searchParams.get('lang') || 'pt').toLowerCase();
        const sortParam = searchParams.get('sort') || '';
        const offset = (page - 1) * limit;
        
        // Base query for stories
        let baseQuery = supabase
          .from('stories')
          .select('id, latitude, longitude, radius, is_active, is_free, image_url', { count: 'exact' });

        if (is_published !== null && is_published !== '') {
          baseQuery = baseQuery.eq('is_published', is_published === 'true');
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

        // Fetch translations for requested lang
        const { data: trLang, error: trLangErr } = await supabase
          .from('story_translations')
          .select('story_id, title, description, content, audio_url, duration, observation, language_id, languages!inner(code)')
          .in('story_id', ids)
          .eq('languages.code', lang);
        if (trLangErr) throw trLangErr;

        // Fallback to pt
        const missingIds = ids.filter((id: string) => !(trLang || []).some((t: any) => t.story_id === id));
        let trFallback: any[] = [];
        if (missingIds.length > 0) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('story_translations')
            .select('story_id, title, description, content, audio_url, duration, observation, language_id, languages!inner(code)')
            .in('story_id', missingIds)
            .eq('languages.code', 'pt');
          if (trPtErr) throw trPtErr;
          trFallback = trPt || [];
        }

        const trMap = new Map<string, any>();
        (trLang || []).forEach((t: any) => trMap.set(t.story_id, t));
        trFallback.forEach((t: any) => { if (!trMap.has(t.story_id)) trMap.set(t.story_id, t); });

        // Get categories for stories
        const { data: storyCategories, error: storyCategoriesErr } = await supabase
          .from('story_categories')
          .select('story_id, category_id, categories!inner(id)')
          .in('story_id', ids);
        if (storyCategoriesErr) throw storyCategoriesErr;

        // Get category names for requested language
        const categoryIds = [...new Set((storyCategories || []).map((sc: any) => sc.category_id))];
        let categoryNamesMap = new Map<string, string>();
        if (categoryIds.length > 0) {
          const { data: categoryNames, error: categoryNamesErr } = await supabase
            .from('categories_translations')
            .select('category_id, name, language_id, languages!inner(code)')
            .in('category_id', categoryIds)
            .eq('languages.code', lang);
          if (categoryNamesErr) throw categoryNamesErr;

          // Fallback to pt
          const missingCategoryIds = categoryIds.filter((id: string) => !(categoryNames || []).some((c: any) => c.category_id === id));
          let categoryNamesFallback: any[] = [];
          if (missingCategoryIds.length > 0) {
            const { data: categoryNamesPt, error: categoryNamesPtErr } = await supabase
              .from('categories_translations')
              .select('category_id, name, language_id, languages!inner(code)')
              .in('category_id', missingCategoryIds)
              .eq('languages.code', 'pt');
            if (categoryNamesPtErr) throw categoryNamesPtErr;
            categoryNamesFallback = categoryNamesPt || [];
          }

          (categoryNames || []).forEach((c: any) => categoryNamesMap.set(c.category_id, c.name));
          categoryNamesFallback.forEach((c: any) => { if (!categoryNamesMap.has(c.category_id)) categoryNamesMap.set(c.category_id, c.name); });
        }

        // Get locations for stories
        const { data: storyLocations, error: storyLocationsErr } = await supabase
          .from('story_locations')
          .select('story_id, location_id, locations!inner(id)')
          .in('story_id', ids);
        if (storyLocationsErr) throw storyLocationsErr;

        // Get location names for requested language
        const locationIds = [...new Set((storyLocations || []).map((sl: any) => sl.location_id))];
        let locationNamesMap = new Map<string, string>();
        if (locationIds.length > 0) {
          const { data: locationNames, error: locationNamesErr } = await supabase
            .from('location_translations')
            .select('location_id, name, language_id, languages!inner(code)')
            .in('location_id', locationIds)
            .eq('languages.code', lang);
          if (locationNamesErr) throw locationNamesErr;

          // Fallback to pt
          const missingLocationIds = locationIds.filter((id: string) => !(locationNames || []).some((l: any) => l.location_id === id));
          let locationNamesFallback: any[] = [];
          if (missingLocationIds.length > 0) {
            const { data: locationNamesPt, error: locationNamesPtErr } = await supabase
              .from('location_translations')
              .select('location_id, name, language_id, languages!inner(code)')
              .in('location_id', missingLocationIds)
              .eq('languages.code', 'pt');
            if (locationNamesPtErr) throw locationNamesPtErr;
            locationNamesFallback = locationNamesPt || [];
          }

          (locationNames || []).forEach((l: any) => locationNamesMap.set(l.location_id, l.name));
          locationNamesFallback.forEach((l: any) => { if (!locationNamesMap.has(l.location_id)) locationNamesMap.set(l.location_id, l.name); });
        }

        // Get tags for stories
        const { data: storyTags, error: storyTagsErr } = await supabase
          .from('story_tags')
          .select('story_id, tag_id, tags!inner(id)')
          .in('story_id', ids);
        if (storyTagsErr) throw storyTagsErr;

        // Get tag names for requested language
        const tagIds = [...new Set((storyTags || []).map((st: any) => st.tag_id))];
        let tagNamesMap = new Map<string, string>();
        if (tagIds.length > 0) {
          const { data: tagNames, error: tagNamesErr } = await supabase
            .from('tags_translations')
            .select('tag_id, name, language_id, languages!inner(code)')
            .in('tag_id', tagIds)
            .eq('languages.code', lang);
          if (tagNamesErr) throw tagNamesErr;

          // Fallback to pt
          const missingTagIds = tagIds.filter((id: string) => !(tagNames || []).some((t: any) => t.tag_id === id));
          let tagNamesFallback: any[] = [];
          if (missingTagIds.length > 0) {
            const { data: tagNamesPt, error: tagNamesPtErr } = await supabase
              .from('tags_translations')
              .select('tag_id, name, language_id, languages!inner(code)')
              .in('tag_id', missingTagIds)
              .eq('languages.code', 'pt');
            if (tagNamesPtErr) throw tagNamesPtErr;
            tagNamesFallback = tagNamesPt || [];
          }

          (tagNames || []).forEach((t: any) => tagNamesMap.set(t.tag_id, t.name));
          tagNamesFallback.forEach((t: any) => { if (!tagNamesMap.has(t.tag_id)) tagNamesMap.set(t.tag_id, t.name); });
        }

        // Optional search filter on translations
        const filteredIds = search
          ? ids.filter((id: string) => {
              const t = trMap.get(id);
              const title = (t?.title || '').toLowerCase();
              const description = (t?.description || '').toLowerCase();
              const content = (t?.content || '').toLowerCase();
              return title.includes(search) || description.includes(search) || content.includes(search);
            })
          : ids;

        const normalized = (baseRows || [])
          .filter((r: any) => filteredIds.includes(r.id))
          .map((row: any) => {
            const t = trMap.get(row.id);
            const storyCategoriesForStory = (storyCategories || []).filter((sc: any) => sc.story_id === row.id);
            const storyLocationsForStory = (storyLocations || []).filter((sl: any) => sl.story_id === row.id);
            const storyTagsForStory = (storyTags || []).filter((st: any) => st.story_id === row.id);
            
            const categoryNames = storyCategoriesForStory.map((sc: any) => categoryNamesMap.get(sc.category_id) || '').filter(Boolean);
            const locationNames = storyLocationsForStory.map((sl: any) => locationNamesMap.get(sl.location_id) || '').filter(Boolean);
            const tagNames = storyTagsForStory.map((st: any) => tagNamesMap.get(st.tag_id) || '').filter(Boolean);

            return {
              id: row.id,
              latitude: row.latitude,
              longitude: row.longitude,
              radius: row.radius,
              is_active: row.is_active,
              is_free: row.is_free,
              image_url: row.image_url,
              title: t?.title || '',
              description: t?.description || '',
              content: t?.content || '',
              audio_url: t?.audio_url || '',
              duration: t?.duration || 0,
              observation: t?.observation || '',
              categories: categoryNames.length > 0 ? { name: categoryNames.join(', ') } : null,
              locations: locationNames.length > 0 ? { name: locationNames.join(', ') } : null,
              tags: tagNames,
              language: lang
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

      if (path && path !== 'stories') {
        // GET /stories/:id (with lang)
        const id = path;
        const lang = (url.searchParams.get('lang') || 'pt').toLowerCase();
        const { data: base, error: baseErr } = await supabase
          .from('stories')
          .select('id, latitude, longitude, radius, is_active, is_free, image_url')
          .eq('id', id)
          .single();
        if (baseErr) throw baseErr;

        // First try requested lang
        let { data: tr, error: trErr } = await supabase
          .from('story_translations')
          .select('story_id, title, description, content, audio_url, duration, observation, languages!inner(code)')
          .eq('story_id', id)
          .eq('languages.code', lang)
          .single();
        if (trErr && trErr.code !== 'PGRST116') throw trErr;
        if (!tr) {
          const { data: trPt, error: trPtErr } = await supabase
            .from('story_translations')
            .select('story_id, title, description, content, audio_url, duration, observation, languages!inner(code)')
            .eq('story_id', id)
            .eq('languages.code', 'pt')
            .single();
          if (trPtErr && trPtErr.code !== 'PGRST116') throw trPtErr;
          tr = trPt || null;
        }

        // Get categories for this story
        const { data: storyCategories, error: storyCategoriesErr } = await supabase
          .from('story_categories')
          .select('category_id, categories!inner(id)')
          .eq('story_id', id);
        if (storyCategoriesErr) throw storyCategoriesErr;

        // Get category names
        const categoryIds = (storyCategories || []).map((sc: any) => sc.category_id);
        let categoryNames: string[] = [];
        if (categoryIds.length > 0) {
          const { data: categoryNamesData, error: categoryNamesErr } = await supabase
            .from('categories_translations')
            .select('category_id, name, languages!inner(code)')
            .in('category_id', categoryIds)
            .eq('languages.code', lang);
          if (categoryNamesErr) throw categoryNamesErr;

          if (!categoryNamesData || categoryNamesData.length === 0) {
            const { data: categoryNamesPt, error: categoryNamesPtErr } = await supabase
              .from('categories_translations')
              .select('category_id, name, languages!inner(code)')
              .in('category_id', categoryIds)
              .eq('languages.code', 'pt');
            if (categoryNamesPtErr) throw categoryNamesPtErr;
            categoryNames = (categoryNamesPt || []).map((c: any) => c.name);
          } else {
            categoryNames = categoryNamesData.map((c: any) => c.name);
          }
        }

        // Get locations for this story
        const { data: storyLocations, error: storyLocationsErr } = await supabase
          .from('story_locations')
          .select('location_id, locations!inner(id)')
          .eq('story_id', id);
        if (storyLocationsErr) throw storyLocationsErr;

        // Get location names
        const locationIds = (storyLocations || []).map((sl: any) => sl.location_id);
        let locationNames: string[] = [];
        if (locationIds.length > 0) {
          const { data: locationNamesData, error: locationNamesErr } = await supabase
            .from('location_translations')
            .select('location_id, name, languages!inner(code)')
            .in('location_id', locationIds)
            .eq('languages.code', lang);
          if (locationNamesErr) throw locationNamesErr;

          if (!locationNamesData || locationNamesData.length === 0) {
            const { data: locationNamesPt, error: locationNamesPtErr } = await supabase
              .from('location_translations')
              .select('location_id, name, languages!inner(code)')
              .in('location_id', locationIds)
              .eq('languages.code', 'pt');
            if (locationNamesPtErr) throw locationNamesPtErr;
            locationNames = (locationNamesPt || []).map((l: any) => l.name);
          } else {
            locationNames = locationNamesData.map((l: any) => l.name);
          }
        }

        // Get tags for this story
        const { data: storyTags, error: storyTagsErr } = await supabase
          .from('story_tags')
          .select('tag_id, tags!inner(id)')
          .eq('story_id', id);
        if (storyTagsErr) throw storyTagsErr;

        // Get tag names
        const tagIds = (storyTags || []).map((st: any) => st.tag_id);
        let tagNames: string[] = [];
        if (tagIds.length > 0) {
          const { data: tagNamesData, error: tagNamesErr } = await supabase
            .from('tags_translations')
            .select('tag_id, name, languages!inner(code)')
            .in('tag_id', tagIds)
            .eq('languages.code', lang);
          if (tagNamesErr) throw tagNamesErr;

          if (!tagNamesData || tagNamesData.length === 0) {
            const { data: tagNamesPt, error: tagNamesPtErr } = await supabase
              .from('tags_translations')
              .select('tag_id, name, languages!inner(code)')
              .in('tag_id', tagIds)
              .eq('languages.code', 'pt');
            if (tagNamesPtErr) throw tagNamesPtErr;
            tagNames = (tagNamesPt || []).map((t: any) => t.name);
          } else {
            tagNames = tagNamesData.map((t: any) => t.name);
          }
        }

        const normalized = {
          id: base.id,
          latitude: base.latitude,
          longitude: base.longitude,
          radius: base.radius,
          is_active: base.is_active,
          is_free: base.is_free,
          image_url: base.image_url,
          title: tr?.title || '',
          description: tr?.description || '',
          content: tr?.content || '',
          audio_url: tr?.audio_url || '',
          duration: tr?.duration || 0,
          observation: tr?.observation || '',
          categories: categoryNames.length > 0 ? { name: categoryNames.join(', ') } : null,
          locations: locationNames.length > 0 ? { name: locationNames.join(', ') } : null,
          tags: tagNames,
          language: lang,
          // Include IDs for editing
          category_ids: categoryIds,
          location_ids: locationIds,
          tag_ids: tagIds
        };
        return new Response(JSON.stringify(normalized), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } else if (method === 'POST') {
      // POST /stories (create base + translation + relationships)
      const body = await req.json();
      console.log('🚀 EdgeStories: Received POST body:', body);

      const lang = (body.lang || 'pt').toLowerCase();

      // Insert base story
      const baseInsert: Record<string, any> = {};
      ['latitude','longitude','radius','is_active','is_free','image_url'].forEach((k) => {
        if (body[k] !== undefined) baseInsert[k] = body[k];
      });
      const { data: base, error: baseErr } = await supabase
        .from('stories')
        .insert([baseInsert])
        .select('id, latitude, longitude, radius, is_active, is_free, image_url')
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
        story_id: base.id,
        language_id: langRow.id,
        title: body.title,
      };
      ['description','content','audio_url','duration','observation'].forEach((k) => {
        if (body[k] !== undefined) trInsert[k] = body[k];
      });
      const { error: trErr } = await supabase
        .from('story_translations')
        .insert([trInsert]);
      if (trErr) throw trErr;

      // Insert category relationships
      console.log('🚀 EdgeStories: Processing category_ids:', body.category_ids);
      if (body.category_ids && Array.isArray(body.category_ids) && body.category_ids.length > 0) {
        const categoryInserts = body.category_ids.map((categoryId: string) => ({
          story_id: base.id,
          category_id: categoryId
        }));
        console.log('🚀 EdgeStories: Inserting categories:', categoryInserts);
        const { error: catErr } = await supabase
          .from('story_categories')
          .insert(categoryInserts);
        if (catErr) {
          console.error('🚀 EdgeStories: Error inserting categories:', catErr);
          throw catErr;
        }
        console.log('🚀 EdgeStories: Categories inserted successfully');
      }

      // Insert location relationships
      console.log('🚀 EdgeStories: Processing location_ids:', body.location_ids);
      if (body.location_ids && Array.isArray(body.location_ids) && body.location_ids.length > 0) {
        const locationInserts = body.location_ids.map((locationId: string) => ({
          story_id: base.id,
          location_id: locationId
        }));
        console.log('🚀 EdgeStories: Inserting locations:', locationInserts);
        const { error: locErr } = await supabase
          .from('story_locations')
          .insert(locationInserts);
        if (locErr) {
          console.error('🚀 EdgeStories: Error inserting locations:', locErr);
          throw locErr;
        }
        console.log('🚀 EdgeStories: Locations inserted successfully');
      }

      // Insert tag relationships
      console.log('🚀 EdgeStories: Processing tag_ids:', body.tag_ids);
      if (body.tag_ids && Array.isArray(body.tag_ids) && body.tag_ids.length > 0) {
        const tagInserts = body.tag_ids.map((tagId: string) => ({
          story_id: base.id,
          tag_id: tagId
        }));
        console.log('🚀 EdgeStories: Inserting tags:', tagInserts);
        const { error: tagErr } = await supabase
          .from('story_tags')
          .insert(tagInserts);
        if (tagErr) {
          console.error('🚀 EdgeStories: Error inserting tags:', tagErr);
          throw tagErr;
        }
        console.log('🚀 EdgeStories: Tags inserted successfully');
      }

      const response = {
        id: base.id,
        latitude: base.latitude,
        longitude: base.longitude,
        radius: base.radius,
        is_active: base.is_active,
        is_free: base.is_free,
        image_url: base.image_url,
        title: body.title,
        description: body.description || '',
        content: body.content || '',
        audio_url: body.audio_url || '',
        duration: body.duration || 0,
        observation: body.observation || '',
        language: lang
      };

      return new Response(JSON.stringify(response), {
        status: 201,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'PUT') {
      // PUT /stories/:id (update base and/or translation for lang)
      const id = path;
      const body = await req.json();
      console.log('🚀 EdgeStories: Received PUT body:', body);

      const lang = (body.lang || 'pt').toLowerCase();

      // Update base fields if provided
      const baseUpdate: Record<string, any> = {};
      ['latitude','longitude','radius','is_active','is_free','image_url'].forEach((k) => {
        if (body[k] !== undefined) baseUpdate[k] = body[k];
      });
      if (Object.keys(baseUpdate).length > 0) {
        const { error: upErr } = await supabase
          .from('stories')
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
      ['title','description','content','audio_url','duration','observation'].forEach((k) => {
        if (body[k] !== undefined) trUpdate[k] = body[k];
      });
      if (Object.keys(trUpdate).length > 0) {
        const { data: existingTr, error: getTrErr } = await supabase
          .from('story_translations')
          .select('story_id, language_id')
          .eq('story_id', id)
          .eq('language_id', langRow.id)
          .single();
        if (getTrErr && getTrErr.code !== 'PGRST116') throw getTrErr;

        if (existingTr) {
          const { error: upTrErr } = await supabase
            .from('story_translations')
            .update(trUpdate)
            .eq('story_id', id)
            .eq('language_id', langRow.id);
          if (upTrErr) throw upTrErr;
        } else {
          const { error: insTrErr } = await supabase
            .from('story_translations')
            .insert([{ story_id: id, language_id: langRow.id, ...trUpdate }]);
          if (insTrErr) throw insTrErr;
        }
      }

      // Update category relationships if provided
      if (body.category_ids !== undefined) {
        // Delete existing relationships
        const { error: delCatErr } = await supabase
          .from('story_categories')
          .delete()
          .eq('story_id', id);
        if (delCatErr) throw delCatErr;

        // Insert new relationships
        if (Array.isArray(body.category_ids) && body.category_ids.length > 0) {
          const categoryInserts = body.category_ids.map((categoryId: string) => ({
            story_id: id,
            category_id: categoryId
          }));
          const { error: catErr } = await supabase
            .from('story_categories')
            .insert(categoryInserts);
          if (catErr) throw catErr;
        }
      }

      // Update location relationships if provided
      if (body.location_ids !== undefined) {
        // Delete existing relationships
        const { error: delLocErr } = await supabase
          .from('story_locations')
          .delete()
          .eq('story_id', id);
        if (delLocErr) throw delLocErr;

        // Insert new relationships
        if (Array.isArray(body.location_ids) && body.location_ids.length > 0) {
          const locationInserts = body.location_ids.map((locationId: string) => ({
            story_id: id,
            location_id: locationId
          }));
          const { error: locErr } = await supabase
            .from('story_locations')
            .insert(locationInserts);
          if (locErr) throw locErr;
        }
      }

      // Update tag relationships if provided
      if (body.tag_ids !== undefined) {
        // Delete existing relationships
        const { error: delTagErr } = await supabase
          .from('story_tags')
          .delete()
          .eq('story_id', id);
        if (delTagErr) throw delTagErr;

        // Insert new relationships
        if (Array.isArray(body.tag_ids) && body.tag_ids.length > 0) {
          const tagInserts = body.tag_ids.map((tagId: string) => ({
            story_id: id,
            tag_id: tagId
          }));
          const { error: tagErr } = await supabase
            .from('story_tags')
            .insert(tagInserts);
          if (tagErr) throw tagErr;
        }
      }

      // Return normalized row filtered by lang
      const { data: base, error: baseErr } = await supabase
        .from('stories')
        .select('id, latitude, longitude, radius, is_active, is_free, image_url')
        .eq('id', id)
        .single();
      if (baseErr) throw baseErr;
      const { data: tr, error: trErr } = await supabase
        .from('story_translations')
        .select('title, description, content, audio_url, duration, observation, language_id')
        .eq('story_id', id)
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
        image_url: base.image_url,
        title: tr?.title || '',
        description: tr?.description || '',
        content: tr?.content || '',
        audio_url: tr?.audio_url || '',
        duration: tr?.duration || 0,
        observation: tr?.observation || '',
        language: lang
      };

      return new Response(JSON.stringify(normalized), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'DELETE') {
      // DELETE /stories/:id
      const id = path;
      const { error } = await supabase.from('stories').delete().eq('id', id);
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
    console.error('Error in stories function:', error);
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
