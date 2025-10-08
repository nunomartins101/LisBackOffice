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
    const path = url.pathname.split('/').pop(); // last path segment
    const method = req.method;
    
    if (method === 'GET') {
      // GET /dashboard/stats → comprehensive dashboard statistics
      if (path === 'stats') {
        console.log('🚀 Dashboard: Fetching comprehensive statistics');
        
        // Stories statistics
        const { count: storiesTotal, error: storiesTotalErr } = await supabase
          .from('stories')
          .select('*', { count: 'exact', head: true });
        if (storiesTotalErr) throw storiesTotalErr;

        const { count: storiesActive, error: storiesActiveErr } = await supabase
          .from('stories')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);
        if (storiesActiveErr) throw storiesActiveErr;

        const { count: storiesFree, error: storiesFreeErr } = await supabase
          .from('stories')
          .select('*', { count: 'exact', head: true })
          .eq('is_free', true);
        if (storiesFreeErr) throw storiesFreeErr;

        // Categories statistics
        const { count: categoriesTotal, error: categoriesTotalErr } = await supabase
          .from('categories')
          .select('*', { count: 'exact', head: true });
        if (categoriesTotalErr) throw categoriesTotalErr;

        const { count: categoriesActive, error: categoriesActiveErr } = await supabase
          .from('categories')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);
        if (categoriesActiveErr) throw categoriesActiveErr;

        // Locations statistics
        const { count: locationsTotal, error: locationsTotalErr } = await supabase
          .from('locations')
          .select('*', { count: 'exact', head: true });
        if (locationsTotalErr) throw locationsTotalErr;

        const { count: locationsActive, error: locationsActiveErr } = await supabase
          .from('locations')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);
        if (locationsActiveErr) throw locationsActiveErr;

        const { count: locationsFree, error: locationsFreeErr } = await supabase
          .from('locations')
          .select('*', { count: 'exact', head: true })
          .eq('is_free', true);
        if (locationsFreeErr) throw locationsFreeErr;

        // Users statistics
        const { count: usersTotal, error: usersTotalErr } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true });
        if (usersTotalErr) throw usersTotalErr;

        const { count: usersVerified, error: usersVerifiedErr } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true })
          .eq('is_verified', true);
        if (usersVerifiedErr) throw usersVerifiedErr;

        // User roles statistics
        const { data: userRoles, error: userRolesErr } = await supabase
          .from('users')
          .select('role_id, user_roles(name)')
          .not('role_id', 'is', null);
        if (userRolesErr) throw userRolesErr;

        const rolesCount: Record<string, number> = {};
        (userRoles || []).forEach((user: any) => {
          const roleName = user.user_roles?.name || 'Unknown';
          rolesCount[roleName] = (rolesCount[roleName] || 0) + 1;
        });

        // Routes statistics
        const { count: routesTotal, error: routesTotalErr } = await supabase
          .from('routes')
          .select('*', { count: 'exact', head: true });
        if (routesTotalErr) throw routesTotalErr;

        const { count: routesActive, error: routesActiveErr } = await supabase
          .from('routes')
          .select('*', { count: 'exact', head: true })
          .eq('is_active', true);
        if (routesActiveErr) throw routesActiveErr;

        // Languages statistics
        const { count: languagesTotal, error: languagesTotalErr } = await supabase
          .from('languages')
          .select('*', { count: 'exact', head: true });
        if (languagesTotalErr) throw languagesTotalErr;

        // Tags statistics
        const { count: tagsTotal, error: tagsTotalErr } = await supabase
          .from('tags')
          .select('*', { count: 'exact', head: true });
        if (tagsTotalErr) throw tagsTotalErr;

        // Favorites and History statistics (simplified - may not exist in all environments)
        let favoritesTotal = 0;
        let historyTotal = 0;
        let historyCompleted = 0;
        
        try {
          const { count: favTotal } = await supabase
            .from('favorites')
            .select('*', { count: 'exact', head: true });
          favoritesTotal = favTotal || 0;
        } catch (e) {
          console.log('Favorites table not available or empty');
        }

        try {
          const { count: histTotal } = await supabase
            .from('history')
            .select('*', { count: 'exact', head: true });
          historyTotal = histTotal || 0;
        } catch (e) {
          console.log('History table not available or empty');
        }

        try {
          const { count: histCompleted } = await supabase
            .from('history')
            .select('*', { count: 'exact', head: true })
            .eq('completed', true);
          historyCompleted = histCompleted || 0;
        } catch (e) {
          console.log('History completed query failed');
        }

        const stats = {
          stories: {
            total: storiesTotal || 0,
            active: storiesActive || 0,
            free: storiesFree || 0,
            inactive: (storiesTotal || 0) - (storiesActive || 0)
          },
          categories: {
            total: categoriesTotal || 0,
            active: categoriesActive || 0,
            inactive: (categoriesTotal || 0) - (categoriesActive || 0)
          },
          locations: {
            total: locationsTotal || 0,
            active: locationsActive || 0,
            free: locationsFree || 0,
            inactive: (locationsTotal || 0) - (locationsActive || 0)
          },
          users: {
            total: usersTotal || 0,
            verified: usersVerified || 0,
            unverified: (usersTotal || 0) - (usersVerified || 0),
            roles: rolesCount
          },
          routes: {
            total: routesTotal || 0,
            active: routesActive || 0,
            inactive: (routesTotal || 0) - (routesActive || 0)
          },
          languages: {
            total: languagesTotal || 0
          },
          tags: {
            total: tagsTotal || 0
          },
          engagement: {
            favorites: favoritesTotal || 0,
            history: historyTotal || 0,
            completed: historyCompleted || 0,
            completionRate: historyTotal > 0 ? Math.round((historyCompleted || 0) / historyTotal * 100) : 0
          }
        };

        return new Response(JSON.stringify(stats), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      // GET /dashboard/recent-activity → recent activity across all entities
      if (path === 'recent-activity') {
        console.log('🚀 Dashboard: Fetching recent activity');
        
        const searchParams = url.searchParams;
        const limit = parseInt(searchParams.get('limit') || '10');

        try {
          // Get recent stories (simplified)
          const { data: recentStories, error: storiesErr } = await supabase
            .from('stories')
            .select('id, is_active, is_free, image_url, updated_at, created_at')
            .order('updated_at', { ascending: false })
            .limit(Math.ceil(limit / 3));

          if (storiesErr) {
            console.error('Error fetching stories:', storiesErr);
            throw storiesErr;
          }

          // Get recent categories (simplified)
          const { data: recentCategories, error: categoriesErr } = await supabase
            .from('categories')
            .select('id, is_active, icon, color, updated_at, created_at')
            .order('updated_at', { ascending: false })
            .limit(Math.ceil(limit / 3));

          if (categoriesErr) {
            console.error('Error fetching categories:', categoriesErr);
            throw categoriesErr;
          }

          // Get recent locations (simplified)
          const { data: recentLocations, error: locationsErr } = await supabase
            .from('locations')
            .select('id, is_active, is_free, latitude, longitude, icon, color, updated_at, created_at')
            .order('updated_at', { ascending: false })
            .limit(Math.ceil(limit / 3));

          if (locationsErr) {
            console.error('Error fetching locations:', locationsErr);
            throw locationsErr;
          }

          // Combine and format recent activity
          const activities: Array<{
            id: string;
            type: 'story' | 'category' | 'location';
            title: string;
            action: string;
            timestamp: string;
            metadata?: any;
          }> = [];

          // Process stories
          (recentStories || []).forEach((story: any) => {
            activities.push({
              id: story.id,
              type: 'story',
              title: `Story ${story.id.slice(0, 8)}`,
              action: story.is_active ? 'Published' : 'Draft',
              timestamp: story.updated_at || story.created_at,
              metadata: {
                is_active: story.is_active,
                is_free: story.is_free,
                has_image: !!story.image_url
              }
            });
          });

          // Process categories
          (recentCategories || []).forEach((category: any) => {
            activities.push({
              id: category.id,
              type: 'category',
              title: `Category ${category.id.slice(0, 8)}`,
              action: category.is_active ? 'Activated' : 'Created',
              timestamp: category.updated_at || category.created_at,
              metadata: {
                is_active: category.is_active,
                icon: category.icon,
                color: category.color
              }
            });
          });

          // Process locations
          (recentLocations || []).forEach((location: any) => {
            activities.push({
              id: location.id,
              type: 'location',
              title: `Location ${location.id.slice(0, 8)}`,
              action: location.is_active ? 'Activated' : 'Created',
              timestamp: location.updated_at || location.created_at,
              metadata: {
                is_active: location.is_active,
                is_free: location.is_free,
                latitude: location.latitude,
                longitude: location.longitude
              }
            });
          });

          // Sort by timestamp and limit
          activities.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
          const limitedActivities = activities.slice(0, limit);

          console.log('🚀 Dashboard: Returning activities:', limitedActivities.length);

          return new Response(JSON.stringify(limitedActivities), {
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json'
            }
          });
        } catch (error) {
          console.error('Error in recent-activity endpoint:', error);
          // Return empty array instead of crashing
          return new Response(JSON.stringify([]), {
            headers: {
              ...corsHeaders,
              'Content-Type': 'application/json'
            }
          });
        }
      }

      // GET /dashboard/overview → quick overview for dashboard cards
      if (path === 'overview') {
        console.log('🚀 Dashboard: Fetching overview data');
        
        // Get basic counts for dashboard cards
        const [
          { count: storiesCount },
          { count: categoriesCount },
          { count: locationsCount },
          { count: usersCount },
          { count: routesCount }
        ] = await Promise.all([
          supabase.from('stories').select('*', { count: 'exact', head: true }),
          supabase.from('categories').select('*', { count: 'exact', head: true }),
          supabase.from('locations').select('*', { count: 'exact', head: true }),
          supabase.from('users').select('*', { count: 'exact', head: true }),
          supabase.from('routes').select('*', { count: 'exact', head: true })
        ]);

        const overview = {
          stories: storiesCount || 0,
          categories: categoriesCount || 0,
          locations: locationsCount || 0,
          users: usersCount || 0,
          routes: routesCount || 0
        };

        return new Response(JSON.stringify(overview), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      // Default response for unknown paths
      return new Response(JSON.stringify({
        error: 'Endpoint not found',
        availableEndpoints: ['stats', 'recent-activity', 'overview']
      }), {
        status: 404,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    }

    return new Response(JSON.stringify({
      error: 'Method not allowed'
    }), {
      status: 405,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      }
    });

  } catch (error) {
    console.error('Error in dashboard function:', error);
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
