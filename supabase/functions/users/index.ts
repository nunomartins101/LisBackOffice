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
    // Create Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const supabase = createClient(supabaseUrl, supabaseServiceKey);
    
    const url = new URL(req.url);
    const pathSegments = url.pathname.split('/').filter(Boolean);
    const lastSegment = pathSegments[pathSegments.length - 1] || '';
    const method = req.method;
    
    // Handle different endpoints
    if (method === 'GET') {
      // GET /users/stats → { total, roles, verified, unverified }
      if (lastSegment === 'stats') {
        const { count: total, error: totalErr } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true });
        if (totalErr) throw totalErr;

        const { count: verified, error: verifiedErr } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true })
          .eq('is_verified', true);
        if (verifiedErr) throw verifiedErr;

        const { count: unverified, error: unverifiedErr } = await supabase
          .from('users')
          .select('*', { count: 'exact', head: true })
          .eq('is_verified', false);
        if (unverifiedErr) throw unverifiedErr;

        // Get role counts via join to user_roles
        const { data: roleData, error: roleErr } = await supabase
          .from('users')
          .select('role:user_roles(name)');
        if (roleErr) throw roleErr;

        const roles: Record<string, number> = {};
        roleData?.forEach((row: { role: { name: string } | null }) => {
          const roleName = row?.role?.name || 'user';
          roles[roleName] = (roles[roleName] || 0) + 1;
        });

        return new Response(JSON.stringify({
          total: total || 0,
          roles,
          verified: verified || 0,
          unverified: unverified || 0
        }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      // GET /users (list all) - This is the main endpoint
      if (lastSegment === 'users' || pathSegments.length === 1) {
        const searchParams = url.searchParams;
        const page = parseInt(searchParams.get('page') || '1');
        const limit = parseInt(searchParams.get('limit') || '20');
        const search = searchParams.get('search') || '';
        const role = searchParams.get('role') || '';
        const is_verified = searchParams.get('is_verified');
        const created_after = searchParams.get('created_after') || '';
        const created_before = searchParams.get('created_before') || '';
        const offset = (page - 1) * limit;
        
        // Select users plus role name
        let query = supabase.from('users').select(`
          id, email, username, avatar_url, is_verified, updated_at,
          role:user_roles(name)
        `, { count: 'exact' });
        
        // Apply filters
        if (search) {
          query = query.or(`email.ilike.%${search}%,username.ilike.%${search}%`);
        }
        if (role) {
          // Filter by role name via related table
          query = query.eq('user_roles.name', role);
        }
        if (is_verified !== null && is_verified !== '') {
          query = query.eq('is_verified', is_verified === 'true');
        }
        if (created_after) {
          query = query.gte('updated_at', created_after);
        }
        if (created_before) {
          query = query.lte('updated_at', created_before);
        }
        
        query = query.range(offset, offset + limit - 1);
        query = query.order('updated_at', { ascending: false });
        
        const { data, error, count } = await query;
        if (error) throw error;

        // Map embedded role to a flat role name for the client
        const mapped = (data || []).map((u: any) => ({
          id: u.id,
          email: u.email,
          username: u.username,
          avatar_url: u.avatar_url,
          is_verified: u.is_verified,
          updated_at: u.updated_at,
          role: u.role?.name || 'user'
        }));
        
        const response = {
          data: mapped,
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

      if (lastSegment && lastSegment !== 'users') {
        // GET /users/:id
        const id = lastSegment;
        const { data, error } = await supabase
          .from('users')
          .select('id, email, username, avatar_url, is_verified, updated_at, role:user_roles(name)')
          .eq('id', id)
          .single();
        if (error) throw error;
        const mapped = data ? {
          id: data.id,
          email: data.email,
          username: data.username,
          avatar_url: data.avatar_url,
          is_verified: data.is_verified,
          updated_at: data.updated_at,
          role: data.role?.name || 'user'
        } : null;
        return new Response(JSON.stringify(mapped), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }
    } else if (method === 'POST') {
      // POST /users (create)
      const body = await req.json();
      console.log('🚀 EdgeUsers: Received POST body:', body);
      
      const { data, error } = await supabase.from('users').insert([
        body
      ]).select().single();
      if (error) throw error;
      return new Response(JSON.stringify(data), {
        status: 201,
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'PUT') {
      // PUT /users/:id/role (update role by name)
      if (lastSegment === 'role' && pathSegments.length >= 3) {
        const userId = pathSegments[pathSegments.length - 2];
        const body = await req.json();
        const roleName = body?.role as string | undefined;
        if (!roleName) {
          return new Response(JSON.stringify({ error: 'Missing role' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
        }
        // Find role_id by name
        const { data: roleRow, error: roleFindErr } = await supabase
          .from('user_roles')
          .select('id, name')
          .eq('name', roleName)
          .single();
        if (roleFindErr || !roleRow) throw roleFindErr || new Error('Role not found');

        // Update user
        const { error: upErr } = await supabase
          .from('users')
          .update({ role_id: roleRow.id, updated_at: new Date().toISOString() })
          .eq('id', userId);
        if (upErr) throw upErr;

        return new Response(JSON.stringify({ success: true }), {
          headers: {
            ...corsHeaders,
            'Content-Type': 'application/json'
          }
        });
      }

      // PUT /users/:id (generic update)
      const id = lastSegment;
      const body = await req.json();
      console.log('🚀 EdgeUsers: Received PUT body:', body);
      
      const { data, error } = await supabase.from('users').update({ ...body, updated_at: new Date().toISOString() }).eq('id', id).select().single();
      if (error) throw error;
      return new Response(JSON.stringify(data), {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/json'
        }
      });
    } else if (method === 'DELETE') {
      // DELETE /users/:id
      const id = path;
      const { error } = await supabase.from('users').delete().eq('id', id);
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
    console.error('Error in users function:', error);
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
