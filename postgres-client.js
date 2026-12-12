/* Same-origin PostgreSQL API client. No database credentials are sent to browsers. */
(() => {
  const listeners = new Set();
  let currentSession = null;
  let recoveryToken = new URLSearchParams(location.search).get('recovery') || '';
  const emit = (event, session = currentSession) => listeners.forEach(fn => fn(event, session));
  async function request(path, body) {
    const response = await fetch(path, { method: body ? 'POST' : 'GET', credentials: 'same-origin', headers: body ? { 'content-type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw Object.assign(new Error(result.error || 'Request failed.'), { code: result.code });
    return result;
  }
  class Query {
    constructor(schema, table) { this.schema = schema; this.table = table; this.action = 'select'; this.filters = []; this.orders = []; this.offset = 0; this.limit = 1000; this.values = null; this.columns = ['*']; this.returning = false; this.single = false; }
    select(columns='*') { this.returning = true; if(this.action==='select')this.columns=String(columns).split(',').map(x=>x.trim()); return this; }
    eq(column, value) { this.filters.push([column, value]); return this; }
    order(column, options = {}) { this.orders.push([column, options.ascending !== false]); return this; }
    range(from, to) { this.offset = from; this.limit = to - from + 1; return this; }
    maybeSingle() { this.single = true; return this.run(); }
    insert(values) { this.action = 'insert'; this.values = values; return this; }
    update(values) { this.action = 'update'; this.values = values; return this; }
    upsert(values, options = {}) { this.action = 'upsert'; this.values = values; this.options = options; return this; }
    async run() { try { const data = await request('/api/db', { schema: this.schema, table: this.table, action: this.action, columns:this.columns, filters: this.filters, orders: this.orders, offset: this.offset, limit: this.limit, values: this.values, options: this.options, returning: this.returning }); return { data: this.single ? (data[0] || null) : data, error: null }; } catch (error) { return { data: null, error }; } }
    then(resolve, reject) { return this.run().then(resolve, reject); }
  }
  const client = {
    auth: {
      async signUp({ email, password, options }) { try { const data = await request('/api/auth/signup', { email, password, metadata: options?.data || {} }); currentSession = data.session ? { user: data.user } : null; if(currentSession)emit('SIGNED_IN'); return { data: { user: data.user, session: currentSession }, error: null }; } catch (error) { return { data: {}, error }; } },
      async signInWithPassword({ email, password }) { try { const data = await request('/api/auth/login', { email, password }); currentSession = { user: data.user }; emit('SIGNED_IN'); return { data: { user: data.user, session: currentSession }, error: null }; } catch (error) { return { data: {}, error }; } },
      async signInWithOAuth({ provider }) { if (provider !== 'google') return { error: new Error('Unsupported login provider.') }; location.assign('/auth/google'); return { error: null }; },
      async signOut() { try { await request('/api/auth/logout', {}); currentSession = null; emit('SIGNED_OUT', null); return { error: null }; } catch (error) { return { error }; } },
      async resetPasswordForEmail(email) { try { await request('/api/auth/recovery', { email }); return { error: null }; } catch (error) { return { error }; } },
      async updateUser({ password }) { try { const data = await request(recoveryToken ? '/api/auth/recovery/complete' : '/api/auth/password', recoveryToken ? { password, token: recoveryToken } : { password }); recoveryToken = ''; currentSession = { user: data.user }; history.replaceState(null,'',location.pathname); return { data: { user: data.user }, error: null }; } catch (error) { return { data: {}, error }; } },
      onAuthStateChange(fn) { listeners.add(fn); if(recoveryToken){request('/api/auth/recovery/user',{token:recoveryToken}).then(data=>fn('PASSWORD_RECOVERY',{user:data.user})).catch(()=>{history.replaceState(null,'',location.pathname);fn('INITIAL_SESSION',null)});}else request('/api/auth/session').then(data => { currentSession = data.user ? { user: data.user } : null; fn('INITIAL_SESSION', currentSession); }).catch(() => fn('INITIAL_SESSION', null)); return { data: { subscription: { unsubscribe: () => listeners.delete(fn) } } }; },
      async getSession() { try { const data = await request('/api/auth/session'); currentSession = data.user ? { user: data.user } : null; return { data: { session: currentSession }, error: null }; } catch (error) { return { data: { session: null }, error }; } }
    },
    from(table) { return new Query('public', table); },
    schema(schema) { return { from: table => new Query(schema, table) }; },
    channel() { const handlers = []; let stream; return { on(_type, filter, callback) { handlers.push({ filter, callback }); return this; }, subscribe(callback) { stream = new EventSource('/api/events', { withCredentials: true }); stream.onopen = () => callback?.('SUBSCRIBED'); stream.onerror = () => callback?.('CHANNEL_ERROR'); stream.onmessage = event => { let payload; try { payload = JSON.parse(event.data); } catch { return; } for (const h of handlers) if ((!h.filter.schema || h.filter.schema === payload.schema) && (!h.filter.table || h.filter.table === payload.table) && (!h.filter.filter || payload.owner_id === h.filter.filter.split('eq.')[1])) h.callback({ new: payload.record || {} }); }; this.stream = stream; return this; }, close() { stream?.close(); } }; },
    removeChannel(channel) { channel.close?.(); }
  };
  window.softbooksDb = { createClient: () => client };
})();
