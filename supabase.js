// Inicialização do Cliente Supabase
let supabaseClientInstance = null;

function getSupabaseClient() {
  if (!supabaseClientInstance) {
    if (typeof window.supabase === 'undefined') {
      console.error("SDK do Supabase não foi carregado na página.");
      return null;
    }
    
    supabaseClientInstance = window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        storageKey: `sb-${CONFIG.SUPABASE_PROJECT_ID}-auth-token`
      }
    });
  }
  return supabaseClientInstance;
}

// O bridge do portal também cria um cliente, com a mesma sessão. Dois clientes na mesma sessão disputam a
// renovação do login (aviso "Multiple GoTrueClient instances"), então ele recebe o que já existe.
if (window.supabase) {
  const criarCliente = window.supabase.createClient;
  window.supabase = {
    ...window.supabase,
    createClient: (url, chave, opcoes) => {
      const mesmaSessao = supabaseClientInstance && url === CONFIG.SUPABASE_URL
        && opcoes?.auth?.storageKey === `sb-${CONFIG.SUPABASE_PROJECT_ID}-auth-token`;
      return mesmaSessao ? supabaseClientInstance : criarCliente(url, chave, opcoes);
    }
  };
  getSupabaseClient();
}
